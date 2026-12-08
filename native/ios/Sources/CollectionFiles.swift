import Foundation
import CoreFoundation
import CryptoKit

// Authoritative calls are serialized by LumariBridge; its independent derived
// file has a separate utility queue. The head replacement is the commit
// point; acknowledgment additionally requires the committed receipt ledger.
// Pre-publication failure leaves the previous head authoritative. No auto-restore.
final class CollectionFiles {
    private let fm = FileManager.default
    let root: URL
    private let assetFields = ["image", "thumbnail", "originalImage"]
    init(root: URL) throws {
        self.root = root
        for directory in [root, root.appendingPathComponent("assets"), root.appendingPathComponent("checkpoints")] {
            try fm.createDirectory(at: directory, withIntermediateDirectories: true)
            try fm.setAttributes([.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication], ofItemAtPath: directory.path)
        }
    }
    private func digest(_ bytes: Data) -> String { SHA256.hash(data: bytes).map { String(format: "%02x", $0) }.joined() }
    private func bytes(_ value: Any) throws -> Data { try JSONSerialization.data(withJSONObject: value, options: [.sortedKeys, .fragmentsAllowed]) }
    private func json(_ url: URL) throws -> Any { try JSONSerialization.jsonObject(with: Data(contentsOf: url), options: [.fragmentsAllowed]) }
    private func save(_ value: Any, _ url: URL) throws { try bytes(value).write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication]) }
    private func head() throws -> [String: Any]? {
        let url = root.appendingPathComponent("head.json")
        return fm.fileExists(atPath: url.path) ? try json(url) as? [String: Any] : nil
    }
    private func load(_ descriptor: [String: Any]) throws -> [String: Any] {
        guard let revision = descriptor["revision"] as? Int, let checksum = descriptor["checksum"] as? String else { throw failure("Invalid collection pointer.") }
        let data = try Data(contentsOf: root.appendingPathComponent("checkpoints/\(revision).json"))
        guard digest(data) == checksum, let snapshot = try JSONSerialization.jsonObject(with: data) as? [String: Any], snapshot["revision"] as? Int == revision else { throw failure("Collection failed its integrity check. Review recovery points explicitly.") }
        return snapshot
    }
    // Only published heads contribute receipts. An uncommitted checkpoint may
    // be recoverable content, but must never acknowledge a chart.
    private func committedReceipts() throws -> [String: Any] {
        let url = root.appendingPathComponent("receipts.json")
        var ledger: [String: Any] = [:]
        if fm.fileExists(atPath: url.path) {
            guard let envelope = try json(url) as? [String: Any],
                  let records = envelope["receipts"] as? [String: Any],
                  let checksum = envelope["checksum"] as? String,
                  digest(try bytes(records)) == checksum else { throw failure("Chart receipt ledger failed its integrity check.") }
            ledger = records
        }
        if let descriptor = try? head(), let snapshot = try? load(descriptor) {
            ledger.merge(snapshot["receipts"] as? [String: Any] ?? [:]) { old, _ in old }
        }
        return ledger
    }
    private func saveReceipts(_ receipts: [String: Any]) throws {
        let url = root.appendingPathComponent("receipts.json")
        let data = try bytes(["receipts": receipts, "checksum": digest(try bytes(receipts))])
        // Ordinary reads must not require a new disk allocation for an unchanged ledger.
        if (try? Data(contentsOf: url)) == data { return }
        try data.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }
    private func privacy(_ value: Any?) -> [String: Any] {
        let fallback: [String: Any] = ["version": 1, "visibility": "private", "content": true, "personalContext": false]
        guard let value = value as? [String: Any], Set(value.keys) == Set(["version", "visibility", "content", "personalContext"]),
              let version = value["version"] as? NSNumber, CFGetTypeID(version) != CFBooleanGetTypeID(), version.intValue == 1, version.doubleValue == 1,
              let visibility = value["visibility"] as? String, ["private", "public"].contains(visibility),
              let content = value["content"] as? NSNumber, CFGetTypeID(content) == CFBooleanGetTypeID(),
              let context = value["personalContext"] as? NSNumber, CFGetTypeID(context) == CFBooleanGetTypeID() else { return fallback }
        return ["version": 1, "visibility": visibility, "content": content.boolValue, "personalContext": context.boolValue]
    }
    private func hydrate(_ snapshot: [String: Any]) throws -> [String: Any] {
        guard var collection = snapshot["document"] as? [String: Any], var sparks = collection["sparks"] as? [[String: Any]] else { throw failure("Invalid preserved collection.") }
        guard let schema = collection["schema"] as? Int, [2, 3].contains(schema) else { throw failure("Unsupported collection.") }
        collection["schema"] = 3
        for i in sparks.indices {
            sparks[i]["privacy"] = privacy(schema == 2 ? nil : sparks[i]["privacy"])
            if let refs = sparks[i]["assetRefs"] as? [String: String] {
                for field in assetFields {
                    guard let hash = refs[field] else { continue }
                    guard hash.range(of: "^[a-f0-9]{64}$", options: .regularExpression) != nil else { throw failure("Invalid asset reference.") }
                    let data = try Data(contentsOf: root.appendingPathComponent("assets/\(hash)"))
                    guard digest(data) == hash, let value = String(data: data, encoding: .utf8) else { throw failure("Preserved image failed its integrity check.") }
                    sparks[i][field] = value
                }
            }
            sparks[i].removeValue(forKey: "assetRefs")
        }
        collection["sparks"] = sparks
        return collection
    }
    func read() throws -> [String: Any] {
        guard let descriptor = try head() else {
            if !(try fm.contentsOfDirectory(atPath: root.appendingPathComponent("checkpoints").path)).isEmpty { throw failure("Collection pointer is missing. Review recovery points explicitly.") }
            return ["revision": 0]
        }
        let snapshot = try load(descriptor)
        let collection = try hydrate(snapshot)
        try saveReceipts(committedReceipts())
        return ["revision": snapshot["revision"]!, "collection": collection]
    }
    func receipt(_ id: String) throws -> Any {
        let ledger = try committedReceipts()
        try saveReceipts(ledger)
        return ledger[id] ?? NSNull()
    }
    func write(_ collection: [String: Any], expected: Int, chart: [String: Any]?, inheritedReceipts: [String: Any]? = nil, recoveryRevision: Int? = nil) throws -> [String: Any] {
        let descriptor: [String: Any]? = recoveryRevision == nil ? try head() : try? head()
        if recoveryRevision == nil && descriptor == nil {
            if !(try fm.contentsOfDirectory(atPath: root.appendingPathComponent("checkpoints").path)).isEmpty {
                throw failure("Collection pointer is missing. Review recovery points explicitly.")
            }
        }
        let oldRevision = max(descriptor?["revision"] as? Int ?? 0, recoveryRevision ?? 0)
        guard oldRevision == expected else { throw failure("Another Lumari view changed this collection. Reload before continuing.", name: "StorageConflict") }
        var receipts: [String: Any]
        if let inherited = inheritedReceipts { receipts = inherited }
        else if let descriptor = descriptor { _ = try load(descriptor); receipts = try committedReceipts() }
        else { receipts = [:] }
        if let id = chart?["id"] as? String, let prior = receipts[id] { return ["error": "Chart already preserved.", "name": "DuplicateChart", "receipt": prior] }
        guard collection["schema"] as? Int == 3, var sparks = collection["sparks"] as? [[String: Any]], sparks.count <= 1000 else { throw failure("Unsupported collection.") }
        var document = collection
        for i in sparks.indices {
            sparks[i]["privacy"] = privacy(sparks[i]["privacy"])
            var refs: [String: String] = [:]
            for field in assetFields {
                guard let value = sparks[i][field] as? String, !value.isEmpty, let data = value.data(using: .utf8) else { continue }
                let hash = digest(data), url = root.appendingPathComponent("assets/\(hash)")
                // Repair an existing corrupt asset only when the supplied content
                // independently matches its content-addressed filename.
                if (try? Data(contentsOf: url)).map({ digest($0) }) != hash { try data.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication]) }
                refs[field] = hash; sparks[i].removeValue(forKey: field)
            }
            if !refs.isEmpty { sparks[i]["assetRefs"] = refs }
        }
        document["sparks"] = sparks
        let revision = oldRevision + 1, created = Date().timeIntervalSince1970 * 1000
        if let id = chart?["id"] as? String, let sparkID = chart?["sparkId"] as? String {
            receipts[id] = ["id": id, "sparkId": sparkID, "revision": revision, "preserved": created]
        }
        let snapshot: [String: Any] = ["format": 1, "revision": revision, "created": created, "document": document, "receipts": receipts]
        let data = try bytes(snapshot), checksum = digest(data)
        try data.write(to: root.appendingPathComponent("checkpoints/\(revision).json"), options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        try checksum.write(to: root.appendingPathComponent("checkpoints/\(revision).json.sha256"), atomically: true, encoding: .utf8)
        _ = try hydrate(snapshot) // Read assets back before publishing the head.
        try save(["revision": revision, "checksum": checksum], root.appendingPathComponent("head.json"))
        // Acknowledgment requires an independently durable committed ledger.
        // If this fails, the head stays committed and a subsequent read repairs
        // the ledger from that validated head before any acknowledgment.
        try saveReceipts(receipts)
        // Cleanup never determines whether a committed write is acknowledged.
        try? rotate(current: revision)
        return ["revision": revision, "created": created]
    }
    private func rotate(current: Int) throws {
        let directory = root.appendingPathComponent("checkpoints")
        let allFiles = try fm.contentsOfDirectory(at: directory, includingPropertiesForKeys: nil)
        let files = allFiles.filter { $0.pathExtension == "json" }
        let retained = files.filter { url in guard let n = Int(url.deletingPathExtension().lastPathComponent) else { return false }; return n <= current }.sorted { Int($0.deletingPathExtension().lastPathComponent)! > Int($1.deletingPathExtension().lastPathComponent)! }.prefix(6)
        var referenced = Set<String>()
        for file in retained {
            let data = try Data(contentsOf: file)
            let checksum = try String(contentsOf: file.appendingPathExtension("sha256"), encoding: .utf8)
            guard digest(data) == checksum else { throw failure("Cannot safely collect assets from a corrupt checkpoint.") }
            guard let snapshot = try json(file) as? [String: Any], let collection = snapshot["document"] as? [String: Any], let sparks = collection["sparks"] as? [[String: Any]] else { throw failure("Cannot safely collect image assets.") }
            for spark in sparks { for hash in (spark["assetRefs"] as? [String: String] ?? [:]).values { referenced.insert(hash) } }
        }
        for file in files where !retained.contains(file) { try fm.removeItem(at: file); try? fm.removeItem(at: file.appendingPathExtension("sha256")) }
        for asset in try fm.contentsOfDirectory(at: root.appendingPathComponent("assets"), includingPropertiesForKeys: nil) where !referenced.contains(asset.lastPathComponent) { try fm.removeItem(at: asset) }
    }
    func list() throws -> [[String: Any]] {
        let current = (try? head())?["revision"] as? Int
        return try fm.contentsOfDirectory(at: root.appendingPathComponent("checkpoints"), includingPropertiesForKeys: nil).compactMap { file -> [String: Any]? in
            guard file.pathExtension == "json", let revision = Int(file.deletingPathExtension().lastPathComponent) else { return nil }
            do { let data = try Data(contentsOf: file)
                guard let snapshot = try json(file) as? [String: Any] else { throw failure("Invalid recovery record.") }
                let collection = try hydrate(snapshot)
                // Non-head checkpoints include a sidecar digest below on write.
                let checksumURL = file.appendingPathExtension("sha256")
                let checksum = try String(contentsOf: checksumURL, encoding: .utf8)
                guard digest(data) == checksum else { throw failure("Recovery checksum mismatch.") }
                return ["id": revision, "created": snapshot["created"] ?? 0, "count": (collection["sparks"] as? [Any])?.count ?? 0, "valid": true, "current": revision == current]
            } catch { return ["id": revision, "created": 0, "valid": false, "current": revision == current, "error": error.localizedDescription] }
        }.sorted { ($0["id"] as! Int) > ($1["id"] as! Int) }
    }
    func restore(id: Int, confirmed: Bool, expected: Int?) throws -> [String: Any] {
        guard confirmed else { throw failure("Explicit restore confirmation is required.") }
        let file = root.appendingPathComponent("checkpoints/\(id).json"), data = try Data(contentsOf: file)
        let checksum = try String(contentsOf: file.appendingPathExtension("sha256"), encoding: .utf8)
        guard digest(data) == checksum else { throw failure("Recovery point failed validation.") }
        guard let snapshot = try json(file) as? [String: Any] else { throw failure("Invalid recovery record.") }
        var collection = try hydrate(snapshot)
        // A recovery operation preserves event history without replaying it.
        if let sparks = collection["sparks"] as? [[String: Any]] {
            collection["sparks"] = sparks.map { spark -> [String: Any] in
                var quiet = spark
                quiet.removeValue(forKey: "discoveryIntents")
                if var activity = spark["stellarActivity"] as? [String: Any] {
                    activity["suppressed"] = true
                    quiet["stellarActivity"] = activity
                }
                return quiet
            }
        }
        // Preserve the latest receipt ledger even while restoring older content.
        let points = try list()
        let currentRevision = max((try? head())?["revision"] as? Int ?? 0, points.compactMap { $0["id"] as? Int }.max() ?? 0)
        let ledger = try committedReceipts()
        let result = try write(collection, expected: expected ?? currentRevision, chart: nil, inheritedReceipts: ledger, recoveryRevision: currentRevision)
        return result.merging(["collection": collection]) { _, new in new }
    }
    // Optional, replaceable data; never included in collection checkpoints or
    // receipts. Atomic publication cannot compromise authoritative preservation.
    func derivedThreads(_ value: Any?) throws -> Any {
        let url = root.appendingPathComponent("derived-threads-v1.json")
        if let value = value {
            if value is NSNull { if fm.fileExists(atPath: url.path) { try fm.removeItem(at: url) }; return NSNull() }
            guard value is [String: Any] else { throw failure("Invalid derived cache.") }
            let data = try bytes(value)
            guard data.count <= 24 * 1024 * 1024 else { throw failure("Derived cache exceeds its budget.") }
            try data.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            return NSNull()
        }
        guard fm.fileExists(atPath: url.path) else { return NSNull() }
        let size = try url.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0
        guard size <= 24 * 1024 * 1024 else { throw failure("Derived cache exceeds its budget.") }
        return try json(url)
    }
    func setting(_ key: String, value: Any?) throws -> Any {
        guard key.count <= 100 else { throw failure("Invalid setting key.") }
        let url = root.appendingPathComponent("settings.json")
        var settings = fm.fileExists(atPath: url.path) ? try json(url) as? [String: Any] ?? [:] : [:]
        if let value = value { settings[key] = value; try save(settings, url) }
        return settings[key] ?? NSNull()
    }
    private func failure(_ text: String, name: String = "RecoveryRequired") -> NSError { NSError(domain: name, code: 1, userInfo: [NSLocalizedDescriptionKey: text]) }
}
