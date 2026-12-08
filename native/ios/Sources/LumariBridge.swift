import Foundation
import WebKit

final class LumariBridge: NSObject, WKScriptMessageHandlerWithReply {
    private let queue = DispatchQueue(label: "personal-collection.durable-files")
    private let derivedQueue = DispatchQueue(label: "lumari.derived-threads", qos: .utility)
    private let files: CollectionFiles
    private let inbox: ChartInbox
    private let backups: CollectionBackupBridge
    init(files: CollectionFiles, inbox: ChartInbox, backups: CollectionBackupBridge) { self.files = files; self.inbox = inbox; self.backups = backups }
    func invalidate() { backups.invalidate() }
    func cancelTransfers() { backups.cancelTransfers() }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.protocol == "file", let body = message.body as? [String: Any], body["version"] as? Int == 3, let action = body["action"] as? String else { replyHandler(nil, "Untrusted storage request."); return }
        if action.hasPrefix("backup-") { backups.handle(body, reply: replyHandler); return }
        if action == "derived-threads" {
            derivedQueue.async {
                do { replyHandler(try self.files.derivedThreads(body["value"]), nil) }
                catch { replyHandler(["error": error.localizedDescription, "name": "DerivedCacheUnavailable"], nil) }
            }
            return
        }
        queue.async {
            do {
                func value<T>(_ key: String) throws -> T {
                    guard let result = body[key] as? T else { throw NSError(domain: "Lumari", code: 4, userInfo: [NSLocalizedDescriptionKey: "Malformed native request."]) }; return result
                }
                let result: Any
                switch action {
                case "read": result = try self.files.read()
                case "write":
                    guard let collection = body["collection"] as? [String: Any], let revision = body["revision"] as? Int else { throw NSError(domain: "Lumari", code: 1) }
                    result = try self.files.write(collection, expected: revision, chart: body["chart"] as? [String: Any])
                case "list": result = try self.files.list()
                case "restore": result = try self.files.restore(id: value("id"), confirmed: body["confirmed"] as? Bool == true, expected: body["revision"] as? Int)
                case "receipt": result = try self.files.receipt(try value("id"))
                case "setting": result = try self.files.setting(try value("key"), value: body["value"])
                case "inbox": result = try self.inbox.handle(try value("message"))
                case "inbox-ack":
                    let id: String = try value("id")
                    guard let receipt = try self.files.receipt(id) as? [String: Any], let sparkID = receipt["sparkId"] as? String else { throw NSError(domain: "Lumari", code: 2, userInfo: [NSLocalizedDescriptionKey: "Chart has no committed receipt."]) }
                    try self.inbox.acknowledge(id, sparkID: sparkID); result = ["ok": true]
                default: throw NSError(domain: "Lumari", code: 3)
                }
                DispatchQueue.main.async { replyHandler(result, nil) }
            } catch { let error = error as NSError; DispatchQueue.main.async { replyHandler(["error": error.localizedDescription, "name": error.domain], nil) } }
        }
    }
}
