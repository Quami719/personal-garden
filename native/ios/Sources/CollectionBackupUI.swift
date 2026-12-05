import UIKit
import WebKit
import UniformTypeIdentifiers

// Main-thread presentation bound to this web view's scene, never another window.
final class CollectionBackupUI: NSObject, UIDocumentPickerDelegate {
    weak var webView: WKWebView?
    private var pickerReply: ((Result<URL?, Error>) -> Void)?
    private var shareReply: ((Result<Bool, Error>) -> Void)?
    private weak var presented: UIViewController?
    private func presenter() throws -> UIViewController {
        guard pickerReply == nil && shareReply == nil, let root = webView?.window?.rootViewController, root.presentedViewController == nil else {
            throw NSError(domain: "NativeBackupError", code: 1, userInfo: [NSLocalizedDescriptionKey: "Close the current sheet before opening a backup."])
        }
        return root
    }
    func pick(_ completion: @escaping (Result<URL?, Error>) -> Void) {
        do {
            let root = try presenter(), picker = UIDocumentPickerViewController(forOpeningContentTypes: [.json], asCopy: false)
            picker.allowsMultipleSelection = false; picker.delegate = self; pickerReply = completion; presented = picker
            root.present(picker, animated: true)
        } catch { completion(.failure(error)) }
    }
    func share(_ file: URL, completion: @escaping (Result<Bool, Error>) -> Void) {
        do {
            let root = try presenter(), share = UIActivityViewController(activityItems: [file], applicationActivities: nil)
            let anchor: UIView = root.view
            share.popoverPresentationController?.sourceView = anchor
            share.popoverPresentationController?.sourceRect = CGRect(x: anchor.bounds.midX, y: anchor.bounds.midY, width: 1, height: 1)
            shareReply = completion; presented = share
            share.completionWithItemsHandler = { [weak self] _, completed, _, error in
                guard let self = self, let reply = self.shareReply else { return }; self.shareReply = nil; self.presented = nil
                if let error = error { reply(.failure(error)) } else { reply(.success(completed)) }
            }
            root.present(share, animated: true)
        } catch { completion(.failure(error)) }
    }
    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        let reply = pickerReply; pickerReply = nil; presented = nil; reply?(.success(urls.first))
    }
    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        let reply = pickerReply; pickerReply = nil; presented = nil; reply?(.success(nil))
    }
    func cancel() {
        let picker = pickerReply, share = shareReply; pickerReply = nil; shareReply = nil
        presented?.dismiss(animated: false); presented = nil
        picker?(.success(nil)); share?(.success(false))
    }
}
