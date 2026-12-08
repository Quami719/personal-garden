import XCTest
@testable import Lumari
final class CollectionFilesTests: XCTestCase {
    var root: URL!
    override func setUpWithError() throws { root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString) }
    override func tearDownWithError() throws { try? FileManager.default.removeItem(at: root) }
    func collection(_ sparks: [[String: Any]] = []) -> [String: Any] { ["schema": 3, "sparks": sparks, "manualThreads": [], "dismissedThreads": [], "settings": [:]] }
    func testCommittedReceiptSurvivesDeletionAndExplicitRestore() throws {
        let files = try CollectionFiles(root: root); _ = try files.read()
        let spark: [String: Any] = ["id": "kept", "type": "note", "created": 1, "title": "Thought"]
        _ = try files.write(collection([spark]), expected: 0, chart: ["id": "chart-native-00001", "sparkId": "kept"])
        _ = try files.write(collection(), expected: 1, chart: nil)
        XCTAssertNotNil(try files.receipt("chart-native-00001") as? [String: Any])
        XCTAssertThrowsError(try files.restore(id: 1, confirmed: false, expected: 2))
        _ = try files.restore(id: 1, confirmed: true, expected: 2)
        XCTAssertNotNil(try files.receipt("chart-native-00001") as? [String: Any])
        let duplicate = try files.write(collection([spark]), expected: 3, chart: ["id": "chart-native-00001", "sparkId": "kept"])
        XCTAssertEqual(duplicate["name"] as? String, "DuplicateChart")
    }
    func testCorruptHeadNeverAutomaticallyRestoresAndOlderCheckpointRequiresConfirmation() throws {
        let files = try CollectionFiles(root: root); _ = try files.write(collection(), expected: 0, chart: nil)
        try Data("{\"revision\":1,\"checksum\":\"corrupt\"}".utf8).write(to: root.appendingPathComponent("head.json"))
        XCTAssertThrowsError(try files.read())
        XCTAssertEqual(try files.list().filter { $0["valid"] as? Bool == true }.count, 1)
        _ = try files.restore(id: 1, confirmed: true, expected: nil)
        XCTAssertEqual(try files.read()["revision"] as? Int, 2)
    }
    func testStaleRevisionIsRejectedAndImagesAreDeduplicatedAcrossSixCheckpoints() throws {
        let files = try CollectionFiles(root: root), spark: [String: Any] = ["id": "image", "type": "image", "created": 1, "image": "data:image/png;base64,AAAA"]
        for revision in 0..<8 { _ = try files.write(collection([spark]), expected: revision, chart: nil) }
        XCTAssertThrowsError(try files.write(collection(), expected: 1, chart: nil))
        XCTAssertEqual(try files.list().count, 6)
        XCTAssertEqual(try FileManager.default.contentsOfDirectory(atPath: root.appendingPathComponent("assets").path).count, 1)
    }
    func testMalformedHeadJSONStillAllowsExplicitValidatedRecovery() throws {
        let files = try CollectionFiles(root: root); _ = try files.write(collection(), expected: 0, chart: nil)
        try Data("incomplete JSON".utf8).write(to: root.appendingPathComponent("head.json"))
        XCTAssertThrowsError(try files.read()); XCTAssertEqual(try files.list().count, 1)
        _ = try files.restore(id: 1, confirmed: true, expected: nil)
        XCTAssertEqual(try files.read()["revision"] as? Int, 2)
    }

    func testUnpublishedCheckpointCannotAcknowledgeCaptureDuringRestore() throws {
        let files = try CollectionFiles(root: root)
        _ = try files.write(collection(), expected: 0, chart: nil)
        _ = try files.write(collection(), expected: 1, chart: ["id": "committed-chart", "sparkId": "kept"])
        let headURL = root.appendingPathComponent("head.json"), ledgerURL = root.appendingPathComponent("receipts.json")
        let committedHead = try Data(contentsOf: headURL), committedLedger = try Data(contentsOf: ledgerURL)
        _ = try files.write(collection(), expected: 2, chart: ["id": "orphan-chart", "sparkId": "orphan"])
        // Simulate interruption after checkpoint creation, before head publication.
        try committedHead.write(to: headURL); try committedLedger.write(to: ledgerURL)
        _ = try files.restore(id: 1, confirmed: true, expected: nil)
        XCTAssertNotNil(try files.receipt("committed-chart") as? [String: Any])
        XCTAssertTrue(try files.receipt("orphan-chart") is NSNull)
        XCTAssertEqual(try files.read()["revision"] as? Int, 4)
    }
    func testIndependentCommittedReceiptsSurviveCorruptHeadAndOlderRestore() throws {
        let files = try CollectionFiles(root: root)
        _ = try files.write(collection(), expected: 0, chart: nil)
        _ = try files.write(collection(), expected: 1, chart: ["id": "committed-later", "sparkId": "kept"])
        try Data("broken head".utf8).write(to: root.appendingPathComponent("head.json"))
        _ = try files.restore(id: 1, confirmed: true, expected: nil)
        XCTAssertNotNil(try files.receipt("committed-later") as? [String: Any])
    }
    func testCorruptRetainedCheckpointStopsDestructiveCleanup() throws {
        let files = try CollectionFiles(root: root)
        for revision in 0..<6 { _ = try files.write(collection(), expected: revision, chart: nil) }
        let checkpoint = root.appendingPathComponent("checkpoints/2.json")
        try Data("corrupt".utf8).write(to: checkpoint)
        _ = try files.write(collection(), expected: 6, chart: nil)
        XCTAssertTrue(FileManager.default.fileExists(atPath: root.appendingPathComponent("checkpoints/1.json").path))
        XCTAssertEqual(try files.read()["revision"] as? Int, 7)
    }

    func testMissingHeadCannotBeSilentlyOverwritten() throws {
        let files = try CollectionFiles(root: root)
        _ = try files.write(collection(), expected: 0, chart: nil)
        try FileManager.default.removeItem(at: root.appendingPathComponent("head.json"))
        XCTAssertThrowsError(try files.write(collection(), expected: 0, chart: nil))
        _ = try files.restore(id: 1, confirmed: true, expected: nil)
        XCTAssertEqual(try files.read()["revision"] as? Int, 2)
    }

    func testRestoreRetainsStellarHistoryWithoutReplayingActivity() throws {
        let files = try CollectionFiles(root: root)
        let activity: [String: Any] = ["version": 1, "type": "chart", "eventId": "chart:kept", "at": 1000, "initial": 1]
        let spark: [String: Any] = ["id": "kept", "type": "note", "created": 1000, "title": "Thought", "stellarActivity": activity]
        _ = try files.write(collection([spark]), expected: 0, chart: nil)
        _ = try files.write(collection(), expected: 1, chart: nil)
        let restored = try files.restore(id: 1, confirmed: true, expected: 2)
        let document = try XCTUnwrap(restored["collection"] as? [String: Any])
        let sparks = try XCTUnwrap(document["sparks"] as? [[String: Any]])
        let event = try XCTUnwrap(sparks.first?["stellarActivity"] as? [String: Any])
        XCTAssertEqual(event["eventId"] as? String, "chart:kept")
        XCTAssertEqual(event["at"] as? Int, 1000)
        XCTAssertEqual(event["suppressed"] as? Bool, true)
    }

    func testPrivacyDefaultsAndIndependentPermissionsSurviveNativeWritesAndRecovery() throws {
        let files = try CollectionFiles(root: root)
        let allowed: [String: Any] = ["version": 1, "visibility": "public", "content": true, "personalContext": true]
        let malformed: [String: Any] = ["version": 1, "visibility": "public", "content": "yes", "personalContext": true]
        let sparks: [[String: Any]] = [["id": "missing", "type": "note", "created": 1], ["id": "allowed", "type": "note", "created": 1, "context": "Synthetic personal thought", "privacy": allowed], ["id": "invalid", "type": "note", "created": 1, "privacy": malformed]]
        _ = try files.write(collection(sparks), expected: 0, chart: nil)
        let read = try XCTUnwrap(try files.read()["collection"] as? [String: Any]), saved = try XCTUnwrap(read["sparks"] as? [[String: Any]])
        XCTAssertEqual((saved[0]["privacy"] as? [String: Any])?["visibility"] as? String, "private")
        XCTAssertEqual((saved[1]["privacy"] as? [String: Any])?["personalContext"] as? Bool, true)
        XCTAssertEqual((saved[2]["privacy"] as? [String: Any])?["visibility"] as? String, "private")
        _ = try files.write(collection(), expected: 1, chart: nil)
        let restore = try files.restore(id: 1, confirmed: true, expected: 2)
        let restored = try XCTUnwrap((restore["collection"] as? [String: Any])?["sparks"] as? [[String: Any]])
        XCTAssertEqual((restored[1]["privacy"] as? [String: Any])?["visibility"] as? String, "public")
        XCTAssertEqual(restored[1]["context"] as? String, "Synthetic personal thought")
    }

    func testDerivedThreadsRemainSeparateFromSettingsAndAuthoritativeCheckpoints() throws {
        let files = try CollectionFiles(root: root)
        _ = try files.write(collection(), expected: 0, chart: nil)
        _ = try files.setting("theme", value: "light")
        let packet: [String: Any] = ["version": 1, "encoding": "base64", "data": "fixture-only", "checksum": "fixture-only"]
        _ = try files.derivedThreads(packet)
        let reopened = try CollectionFiles(root: root)
        XCTAssertEqual((try reopened.derivedThreads(nil) as? [String: Any])?["data"] as? String, "fixture-only")
        XCTAssertEqual(try reopened.setting("theme", value: nil) as? String, "light")
        XCTAssertEqual(try reopened.list().count, 1)
        XCTAssertEqual(try reopened.read()["revision"] as? Int, 1)
        try Data("damaged".utf8).write(to: root.appendingPathComponent("derived-threads-v1.json"))
        XCTAssertThrowsError(try reopened.derivedThreads(nil))
        XCTAssertEqual(try reopened.read()["revision"] as? Int, 1)
        _ = try reopened.derivedThreads(NSNull())
        XCTAssertTrue(try reopened.derivedThreads(nil) is NSNull)
    }
}
