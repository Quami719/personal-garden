import SwiftUI
import WebKit
import UIKit

@main struct LumariApp: App {
    var body: some Scene { WindowGroup { LumariHost().ignoresSafeArea(edges: .bottom) } }
}
struct LumariHost: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }
    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        let web = WKWebView(frame: .zero, configuration: configuration)
        web.isOpaque = false; web.backgroundColor = .black; web.navigationDelegate = context.coordinator; web.uiDelegate = context.coordinator
        do {
            let support = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            let files = try CollectionFiles(root: support.appendingPathComponent("Lumari", isDirectory: true))
            let bridge = LumariBridge(files: files, inbox: try ChartInbox(), backups: try CollectionBackupBridge(webView: web))
            context.coordinator.bridge = bridge
            configuration.userContentController.addScriptMessageHandler(bridge, contentWorld: .page, name: "lumariStorage")
            guard let root = Bundle.main.url(forResource: "Web", withExtension: nil) else { throw NSError(domain: "Lumari", code: 1) }
            context.coordinator.bundleRoot = root
            web.loadFileURL(root.appendingPathComponent("index.html"), allowingReadAccessTo: root)
        } catch {
            // A native error must never start a new browser-only collection.
            let label = UILabel(); label.numberOfLines = 0; label.text = "Your collection could not open.\n\(error.localizedDescription)"; label.textColor = .label
            label.translatesAutoresizingMaskIntoConstraints = false; web.addSubview(label)
            NSLayoutConstraint.activate([label.centerYAnchor.constraint(equalTo: web.centerYAnchor), label.leadingAnchor.constraint(equalTo: web.leadingAnchor, constant: 24), label.trailingAnchor.constraint(equalTo: web.trailingAnchor, constant: -24)])
        }
        return web
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
    static func dismantleUIView(_ view: WKWebView, coordinator: Coordinator) { coordinator.bridge?.invalidate(); view.configuration.userContentController.removeScriptMessageHandler(forName: "lumariStorage", contentWorld: .page) }
    final class Coordinator: NSObject, WKNavigationDelegate, WKDownloadDelegate, WKUIDelegate {
        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let url = navigationAction.request.url, ["http", "https"].contains(url.scheme ?? "") { UIApplication.shared.open(url) }
            return nil
        }
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            bridge?.cancelTransfers()
            // Re-read the current native head after a web-process loss; never
            // choose an older recovery point or start a browser-only collection.
            webView.reload()
        }
        var bundleRoot: URL?
        var exportedFile: URL?
        var bridge: LumariBridge?
        func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
        func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
            let file = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + "-collection.json")
            exportedFile = file; completionHandler(file)
        }
        func downloadDidFinish(_ download: WKDownload) {
            guard let file = exportedFile, let scene = UIApplication.shared.connectedScenes.first as? UIWindowScene, let window = scene.windows.first(where: { $0.isKeyWindow }), let root = window.rootViewController else { return }
            let share = UIActivityViewController(activityItems: [file], applicationActivities: nil)
            share.popoverPresentationController?.sourceView = root.view
            share.popoverPresentationController?.sourceRect = CGRect(x: root.view.bounds.midX, y: root.view.bounds.midY, width: 1, height: 1)
            share.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: file) }
            root.present(share, animated: true)
        }
        func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) { if let file = exportedFile { try? FileManager.default.removeItem(at: file) } }

        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = navigationAction.request.url else { decisionHandler(.cancel); return }
            if navigationAction.shouldPerformDownload { decisionHandler(.download); return }
            if url.isFileURL, let root = bundleRoot, url.standardizedFileURL.path.hasPrefix(root.standardizedFileURL.path + "/") { decisionHandler(.allow) }
            else { decisionHandler(.cancel); if ["http", "https"].contains(url.scheme ?? ""), navigationAction.navigationType == .linkActivated { UIApplication.shared.open(url) } }
        }
    }
}
