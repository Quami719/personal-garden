import Foundation
import WebKit

final class CollectionBackupBridge {
    private let queue = DispatchQueue(label: "personal-collection.backup-transfer")
    private let files: NativeBackupFiles
    private let ui: CollectionBackupUI
    private var invalidated = false
    private static var cleaned = false // Initialized from makeUIView on the main thread.
    init(webView: WKWebView) throws {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent("LumariTransfers", isDirectory: true)
        try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
        if !Self.cleaned {
            // No transfer from a terminated app has been shared/committed. Only
            // this app-owned UUID namespace is eligible for startup cleanup.
            for child in try FileManager.default.contentsOfDirectory(at: root, includingPropertiesForKeys: nil) where UUID(uuidString: child.lastPathComponent) != nil { try? FileManager.default.removeItem(at: child) }
            Self.cleaned = true
        }
        files = try NativeBackupFiles(root: root.appendingPathComponent(UUID().uuidString, isDirectory: true))
        ui = CollectionBackupUI(); ui.webView = webView
    }
    func cancelTransfers() {
        ui.cancel()
        queue.async { self.files.abortAll() }
    }
    func invalidate() {
        ui.cancel()
        queue.async { self.invalidated = true; self.files.abortAll() }
    }
    func handle(_ body: [String: Any], reply: @escaping (Any?, String?) -> Void) {
        func success(_ value: Any) { DispatchQueue.main.async { reply(value, nil) } }
        func fail(_ error: Error) { let error = error as NSError; success(["error": error.localizedDescription, "name": "NativeBackupError"]) }
        queue.async {
            do {
                guard !self.invalidated else { throw NSError(domain: "NativeBackupError", code: 1) }
                func value<T>(_ key: String) throws -> T {
                    guard let result = body[key] as? T else { throw NSError(domain: "NativeBackupError", code: 2, userInfo: [NSLocalizedDescriptionKey: "Malformed backup request."]) }; return result
                }
                let action: String = try value("action")
                switch action {
                case "backup-export-start": success(try self.files.beginExport(bytes: value("bytes"), name: value("name")))
                case "backup-export-chunk": success(try self.files.append(id: value("id"), offset: value("offset"), base64: value("data"), checksum: value("checksum")))
                case "backup-export-finish":
                    let id: String = try value("id")
                    let (url, descriptor) = try self.files.finishExport(id: id)
                    DispatchQueue.main.async {
                        self.ui.share(url) { result in self.queue.async {
                            self.files.abort(id: id)
                            switch result { case .success(let completed): success(descriptor.merging(["completed": completed]) { _, new in new }); case .failure(let error): fail(error) }
                        } }
                    }
                case "backup-import-pick":
                    DispatchQueue.main.async {
                        self.ui.pick { result in self.queue.async {
                            guard !self.invalidated else { fail(NSError(domain: "NativeBackupError", code: 1)); return }
                            switch result {
                            case .success(let url):
                                do { if let url = url { success(try self.files.beginImport(url: url)) } else { success(["cancelled": true]) } } catch { fail(error) }
                            case .failure(let error): fail(error)
                            }
                        } }
                    }
                case "backup-import-chunk": success(try self.files.readChunk(id: value("id"), offset: value("offset")))
                case "backup-import-finish": success(try self.files.finishImport(id: value("id")))
                case "backup-abort": self.files.abort(id: try value("id")); success(["ok": true])
                default: throw NSError(domain: "NativeBackupError", code: 3)
                }
            } catch { fail(error) }
        }
    }
}
