import XCTest
import CryptoKit
@testable import Lumari

final class NativeBackupFilesTests: XCTestCase {
    var root: URL!
    override func setUpWithError() throws {
        root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
    }
    override func tearDownWithError() throws { try? FileManager.default.removeItem(at: root) }
    func checksum(_ data: Data) -> String { SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined() }
    func send(_ data: Data, to files: NativeBackupFiles, id: String) throws {
        for offset in stride(from: 0, to: data.count, by: NativeBackupFiles.chunkBytes) {
            let chunk = data.subdata(in: offset..<min(data.count, offset + NativeBackupFiles.chunkBytes))
            let result = try files.append(id: id, offset: offset, base64: chunk.base64EncodedString(), checksum: checksum(chunk))
            XCTAssertEqual(result["nextOffset"] as? Int, offset + chunk.count)
        }
    }
    func testUnicodeExportReadbackAndImportHaveIdenticalBytes() throws {
        let files = try NativeBackupFiles(root: root.appendingPathComponent("transfers"))
        let data = Data(("{\"body\":\"" + String(repeating: "é🌱", count: 100000) + "\"}").utf8)
        let descriptor = try files.beginExport(bytes: data.count, name: "personal-collection-2026-12-04.json"), id = descriptor["id"] as! String
        try send(data, to: files, id: id)
        let (exported, receipt) = try files.finishExport(id: id)
        XCTAssertEqual(try Data(contentsOf: exported), data); XCTAssertEqual(receipt["checksum"] as? String, checksum(data))
        let external = root.appendingPathComponent("chosen.json"); try data.write(to: external)
        files.abort(id: id)
        let incoming = try files.beginImport(url: external), inputID = incoming["id"] as! String
        var received = Data()
        for offset in stride(from: 0, to: data.count, by: NativeBackupFiles.chunkBytes) {
            let chunk = try files.readChunk(id: inputID, offset: offset), bytes = Data(base64Encoded: chunk["data"] as! String)!
            XCTAssertEqual(chunk["checksum"] as? String, checksum(bytes)); received.append(bytes)
        }
        XCTAssertEqual(received, data); XCTAssertEqual(try files.finishImport(id: inputID)["checksum"] as? String, checksum(data))
    }
    func testIncompleteWrongOffsetAndCorruptChunksCannotCompleteExport() throws {
        let files = try NativeBackupFiles(root: root.appendingPathComponent("transfers")), data = Data(repeating: 1, count: NativeBackupFiles.chunkBytes + 1)
        let id = try files.beginExport(bytes: data.count, name: "../../outside.json")["id"] as! String
        let first = data.prefix(NativeBackupFiles.chunkBytes)
        XCTAssertThrowsError(try files.append(id: id, offset: 0, base64: first.base64EncodedString(), checksum: "bad"))
        _ = try files.append(id: id, offset: 0, base64: first.base64EncodedString(), checksum: checksum(Data(first)))
        XCTAssertThrowsError(try files.append(id: id, offset: 0, base64: "AQ==", checksum: checksum(Data([1]))))
        XCTAssertThrowsError(try files.finishExport(id: id))
        XCTAssertTrue(FileManager.default.fileExists(atPath: root.appendingPathComponent("transfers/\(id)/personal-collection.json").path))
        files.abort(id: id)
        XCTAssertThrowsError(try files.beginExport(bytes: NativeBackupFiles.maxBytes + 1, name: "collection.json"))
    }
    func testCorruptOnDiskExportAndChangedImportAreRefused() throws {
        let directory = root.appendingPathComponent("transfers"), files = try NativeBackupFiles(root: directory), data = Data("abc".utf8)
        let id = try files.beginExport(bytes: data.count, name: "collection.json")["id"] as! String; try send(data, to: files, id: id)
        try Data("xyz".utf8).write(to: directory.appendingPathComponent("\(id)/personal-collection.json"))
        XCTAssertThrowsError(try files.finishExport(id: id)); files.abort(id: id)
        let external = root.appendingPathComponent("chosen.json"); try data.write(to: external)
        let inputID = try files.beginImport(url: external)["id"] as! String
        try Data("xyz".utf8).write(to: directory.appendingPathComponent("\(inputID)/personal-collection-import.json"))
        _ = try files.readChunk(id: inputID, offset: 0)
        XCTAssertThrowsError(try files.finishImport(id: inputID)); files.abort(id: inputID)
    }
    func testOversizedPickedFileIsRefusedBeforeCopyAndAbortReleasesTransfer() throws {
        let files = try NativeBackupFiles(root: root.appendingPathComponent("transfers")), external = root.appendingPathComponent("oversized.json")
        XCTAssertTrue(FileManager.default.createFile(atPath: external.path, contents: nil))
        let handle = try FileHandle(forWritingTo: external); try handle.truncate(atOffset: UInt64(NativeBackupFiles.maxBytes + 1)); try handle.close()
        XCTAssertThrowsError(try files.beginImport(url: external))
        let id = try files.beginExport(bytes: 1, name: "collection.json")["id"] as! String
        XCTAssertThrowsError(try files.beginExport(bytes: 1, name: "collection.json")); files.abort(id: id)
        XCTAssertNoThrow(try files.beginExport(bytes: 1, name: "collection.json"))
    }
}
