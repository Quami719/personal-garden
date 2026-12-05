import Foundation
import CryptoKit

// Temporary transfer files are separate from the preserved collection. Only
// complete, read-back-verified exports reach the system share controller.
final class NativeBackupFiles {
    static let maxBytes = 512 * 1024 * 1024
    static let chunkBytes = 256 * 1024
    private let root: URL
    private let fm = FileManager.default
    private struct Transfer {
        let id: String, url: URL, handle: FileHandle, bytes: Int
        var offset = 0
        var hash = SHA256()
        var checksum: String? = nil
        var closed = false
    }
    private var output: Transfer?
    private var input: Transfer?
    init(root: URL) throws {
        self.root = root
        try fm.createDirectory(at: root, withIntermediateDirectories: true, attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
    }
    deinit { abortAll(); try? fm.removeItem(at: root) }
    private func failure(_ text: String) -> NSError { NSError(domain: "NativeBackupError", code: 1, userInfo: [NSLocalizedDescriptionKey: text]) }
    private func hex(_ hash: SHA256.Digest) -> String { hash.map { String(format: "%02x", $0) }.joined() }
    private func idle() throws { guard output == nil && input == nil else { throw failure("Another backup transfer is already open.") } }
    private func create(_ name: String) throws -> (String, URL, FileHandle) {
        let id = UUID().uuidString, folder = root.appendingPathComponent(id, isDirectory: true)
        try fm.createDirectory(at: folder, withIntermediateDirectories: false, attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
        let url = folder.appendingPathComponent(name)
        guard fm.createFile(atPath: url.path, contents: nil, attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication]) else { try? fm.removeItem(at: folder); throw failure("Cannot prepare backup transfer.") }
        do { return (id, url, try FileHandle(forWritingTo: url)) }
        catch { try? fm.removeItem(at: folder); throw error }
    }
    func beginExport(bytes: Int, name: String) throws -> [String: Any] {
        try idle()
        guard bytes > 0 && bytes <= Self.maxBytes else { throw failure("Backup exceeds the 512 MB portable limit.") }
        let safe = name.range(of: "^personal-collection-[0-9]{4}-[0-9]{2}-[0-9]{2}\\.json$", options: .regularExpression) != nil ? name : "personal-collection.json"
        let (id, url, handle) = try create(safe)
        output = Transfer(id: id, url: url, handle: handle, bytes: bytes)
        return ["id": id, "bytes": bytes]
    }
    func append(id: String, offset: Int, base64: String, checksum: String) throws -> [String: Any] {
        guard var state = output, state.id == id, !state.closed, offset == state.offset,
              base64.utf8.count <= ((Self.chunkBytes + 2) / 3) * 4,
              let data = Data(base64Encoded: base64), !data.isEmpty, data.count <= Self.chunkBytes,
              data.count == min(Self.chunkBytes, state.bytes - offset), hex(SHA256.hash(data: data)) == checksum else { throw failure("Invalid or incomplete backup chunk.") }
        do { try state.handle.write(contentsOf: data) }
        catch { abort(id: id); throw error }
        state.hash.update(data: data); state.offset += data.count; output = state
        return ["nextOffset": state.offset]
    }
    private func verify(_ url: URL, bytes: Int, checksum: String) throws {
        let handle = try FileHandle(forReadingFrom: url); defer { try? handle.close() }
        var size = 0, hash = SHA256()
        while let data = try handle.read(upToCount: Self.chunkBytes), !data.isEmpty {
            size += data.count; guard size <= Self.maxBytes else { throw failure("Backup exceeds the portable limit.") }
            hash.update(data: data)
        }
        guard size == bytes && hex(hash.finalize()) == checksum else { throw failure("Backup file failed read-back validation.") }
    }
    func finishExport(id: String) throws -> (URL, [String: Any]) {
        guard var state = output, state.id == id, !state.closed, state.offset == state.bytes else { throw failure("Backup transfer is incomplete.") }
        try state.handle.synchronize(); try state.handle.close(); state.closed = true; state.checksum = hex(state.hash.finalize()); output = state
        try verify(state.url, bytes: state.bytes, checksum: state.checksum!)
        return (state.url, ["bytes": state.bytes, "checksum": state.checksum!])
    }
    func beginImport(url: URL) throws -> [String: Any] {
        try idle()
        let scoped = url.startAccessingSecurityScopedResource(); defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        let attributes = try fm.attributesOfItem(atPath: url.path)
        guard attributes[.type] as? FileAttributeType == .typeRegular,
              let size = attributes[.size] as? NSNumber, size.int64Value > 0, size.int64Value <= Int64(Self.maxBytes) else { throw failure("Choose a JSON backup up to 512 MB.") }
        let source = try FileHandle(forReadingFrom: url); defer { try? source.close() }
        let (id, staged, writer) = try create("personal-collection-import.json")
        do {
            var total = 0, hash = SHA256()
            while let data = try source.read(upToCount: Self.chunkBytes), !data.isEmpty {
                total += data.count; guard total <= Self.maxBytes else { throw failure("Backup exceeds the 512 MB portable limit.") }
                hash.update(data: data); try writer.write(contentsOf: data)
            }
            try writer.synchronize(); try writer.close()
            guard total > 0 else { throw failure("Backup is empty.") }
            let checksum = hex(hash.finalize()); try verify(staged, bytes: total, checksum: checksum)
            input = Transfer(id: id, url: staged, handle: try FileHandle(forReadingFrom: staged), bytes: total, checksum: checksum)
            return ["id": id, "bytes": total, "checksum": checksum, "name": url.lastPathComponent]
        } catch { try? writer.close(); try? fm.removeItem(at: staged.deletingLastPathComponent()); throw error }
    }
    func readChunk(id: String, offset: Int) throws -> [String: Any] {
        guard var state = input, state.id == id, offset == state.offset, offset < state.bytes else { throw failure("Invalid backup read offset.") }
        let count = min(Self.chunkBytes, state.bytes - offset)
        guard let data = try state.handle.read(upToCount: count), data.count == count else { throw failure("Backup became incomplete during transfer.") }
        state.hash.update(data: data); state.offset += data.count; input = state
        return ["data": data.base64EncodedString(), "checksum": hex(SHA256.hash(data: data))]
    }
    func finishImport(id: String) throws -> [String: Any] {
        guard var state = input, state.id == id, state.offset == state.bytes, hex(state.hash.finalize()) == state.checksum else { throw failure("Backup transfer failed final validation.") }
        let result: [String: Any] = ["bytes": state.bytes, "checksum": state.checksum!]
        abort(id: id); return result
    }
    func abort(id: String) {
        if let state = output, state.id == id { try? state.handle.close(); try? fm.removeItem(at: state.url.deletingLastPathComponent()); output = nil }
        if let state = input, state.id == id { try? state.handle.close(); try? fm.removeItem(at: state.url.deletingLastPathComponent()); input = nil }
    }
    func abortAll() { if let id = output?.id { abort(id: id) }; if let id = input?.id { abort(id: id) } }
}
