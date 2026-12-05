import Foundation
import CryptoKit
import Darwin

// Shared by the signed containing app and its Safari extension only. The queue
// is separate from browser IndexedDB. A queued spark is not a preserved receipt.
final class ChartInbox {
    static let group = "group.local.personal-collection" // Replace in both entitlements.
    private let fm = FileManager.default
    private let root: URL
    init() throws {
        guard let container = fm.containerURL(forSecurityApplicationGroupIdentifier: Self.group) else { throw NSError(domain: "Plant", code: 1, userInfo: [NSLocalizedDescriptionKey: "App Group entitlement is unavailable."]) }
        root = container.appendingPathComponent("ChartInbox", isDirectory: true)
        try fm.createDirectory(at: root, withIntermediateDirectories: true)
    }
    private func locked<T>(_ operation: () throws -> T) throws -> T {
        let fd = Darwin.open(root.appendingPathComponent("queue.lock").path, O_CREAT | O_RDWR, S_IRUSR | S_IWUSR)
        guard fd >= 0 else { throw NSError(domain: NSPOSIXErrorDomain, code: Int(errno)) }
        defer { Darwin.close(fd) }
        guard flock(fd, LOCK_EX) == 0 else { throw NSError(domain: NSPOSIXErrorDomain, code: Int(errno)) }
        defer { flock(fd, LOCK_UN) }
        return try operation()
    }
    private func valid(_ id: String) throws -> String {
        guard id.range(of: "^[a-zA-Z0-9-]{16,100}$", options: .regularExpression) != nil else { throw NSError(domain: "Plant", code: 2, userInfo: [NSLocalizedDescriptionKey: "Invalid chart identifier."]) }; return id
    }
    private func file(_ id: String, _ suffix: String) throws -> URL { root.appendingPathComponent(try valid(id) + suffix) }
    func handle(_ message: [String: Any]) throws -> Any {
        try locked {
            guard message["version"] as? Int == 2, let action = message["action"] as? String else { throw NSError(domain: "Plant", code: 3) }
            if action == "next" {
                let files = try fm.contentsOfDirectory(at: root, includingPropertiesForKeys: nil).filter { $0.pathExtension == "json" && !$0.lastPathComponent.hasSuffix(".receipt.json") }.sorted { $0.lastPathComponent < $1.lastPathComponent }
                for url in files { guard let object = try JSONSerialization.jsonObject(with: Data(contentsOf: url)) as? [String: Any] else { throw NSError(domain: "Plant", code: 15) }
                    if let id = object["id"] as? String, fm.fileExists(atPath: try file(id, ".ready").path) { return object }
                }; return NSNull()
            }
            guard let id = message["id"] as? String else { throw NSError(domain: "Plant", code: 4) }
            let metadata = try file(id, ".json"), assetURL = try file(id, ".asset"), receiptURL = try file(id, ".receipt.json")
            if action == "status" { return fm.fileExists(atPath: receiptURL.path) ? try JSONSerialization.jsonObject(with: Data(contentsOf: receiptURL)) : ["kind": "pending"] }
            if action == "submit" {
                guard let chart = message["chart"] as? [String: Any], chart["id"] as? String == id, let url = chart["url"] as? String, let scheme = URL(string: url)?.scheme, ["http", "https"].contains(scheme), ["website", "text", "image"].contains(chart["kind"] as? String ?? "") else { throw NSError(domain: "Plant", code: 5) }
                let data = try JSONSerialization.data(withJSONObject: chart, options: [.sortedKeys])
                guard data.count < 100_000 else { throw NSError(domain: "Plant", code: 6) }
                if fm.fileExists(atPath: metadata.path) { guard try Data(contentsOf: metadata) == data else { throw NSError(domain: "Plant", code: 7) } }
                else {
                    guard try fm.contentsOfDirectory(atPath: root.path).filter({ $0.hasSuffix(".json") && !$0.hasSuffix(".receipt.json") }).count < 200 else { throw NSError(domain: "Plant", code: 8) }
                    try data.write(to: metadata, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
                }
                if chart["kind"] as? String != "image" { try Data().write(to: file(id, ".ready"), options: .atomic) }
                return ["kind": "queued"]
            }
            if action == "chunk" {
                guard let chart = try JSONSerialization.jsonObject(with: Data(contentsOf: metadata)) as? [String: Any], let asset = chart["asset"] as? [String: Any], let length = asset["bytes"] as? Int, length > 0, length <= 134_217_728,
                      let offset = message["offset"] as? Int, offset >= 0, let encoded = message["data"] as? String, encoded.count <= 87_384, let data = Data(base64Encoded: encoded), data.count <= 65_536, offset + data.count <= length else { throw NSError(domain: "Plant", code: 9) }
                if !fm.fileExists(atPath: assetURL.path) { guard offset == 0 else { throw NSError(domain: "Plant", code: 10) }; fm.createFile(atPath: assetURL.path, contents: nil, attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication]) }
                let handle = try FileHandle(forWritingTo: assetURL); defer { try? handle.close() }
                // Retrying from offset zero safely replaces an interrupted transfer.
                if offset == 0 { try handle.truncate(atOffset: 0) }
                guard try handle.seekToEnd() == UInt64(offset) else { throw NSError(domain: "Plant", code: 11) }
                try handle.write(contentsOf: data); try handle.synchronize(); return ["kind": "chunk", "offset": offset]
            }
            if action == "finish" {
                guard let chart = try JSONSerialization.jsonObject(with: Data(contentsOf: metadata)) as? [String: Any], let asset = chart["asset"] as? [String: Any] else { throw NSError(domain: "Plant", code: 16) }
                let data = try Data(contentsOf: assetURL, options: .mappedIfSafe)
                let hash = SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
                guard data.count == asset["bytes"] as? Int, hash == asset["checksum"] as? String else { throw NSError(domain: "Plant", code: 12) }
                try Data().write(to: file(id, ".ready"), options: .atomic); return ["kind": "queued"]
            }
            if action == "read-chunk" {
                guard let offset = message["offset"] as? Int, offset >= 0 else { throw NSError(domain: "Plant", code: 13) }
                let handle = try FileHandle(forReadingFrom: assetURL); defer { try? handle.close() }; try handle.seek(toOffset: UInt64(offset))
                return ["data": (try handle.read(upToCount: 65_536) ?? Data()).base64EncodedString()]
            }
            throw NSError(domain: "Plant", code: 14, userInfo: [NSLocalizedDescriptionKey: "Unknown inbox action."])
        }
    }
    // Only the containing app calls this after checking its committed receipt.
    func acknowledge(_ id: String, sparkID: String) throws {
        try locked {
            let response: [String: Any] = ["version": 2, "kind": "preserved", "chartId": id, "sparkId": sparkID]
            try JSONSerialization.data(withJSONObject: response).write(to: file(id, ".receipt.json"), options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            for suffix in [".json", ".asset", ".ready"] { try? fm.removeItem(at: file(id, suffix)) }
        }
    }
}
