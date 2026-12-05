import SafariServices

final class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {
    func beginRequest(with context: NSExtensionContext) {
        let request = context.inputItems.first as? NSExtensionItem
        guard let message = request?.userInfo?[SFExtensionMessageKey] as? [String: Any] else { context.cancelRequest(withError: NSError(domain: "Plant", code: 1)); return }
        do {
            // No inbox-ack operation is exposed here. Only the containing app can
            // turn a queued chart into a persistence acknowledgement.
            let permitted = ["submit", "chunk", "finish", "status"]
            guard let action = message["action"] as? String, permitted.contains(action) else { throw NSError(domain: "Plant", code: 2) }
            let result = try ChartInbox().handle(message), response = NSExtensionItem()
            response.userInfo = [SFExtensionMessageKey: result]; context.completeRequest(returningItems: [response])
        } catch { let response = NSExtensionItem(); response.userInfo = [SFExtensionMessageKey: ["kind": "error", "error": error.localizedDescription]]; context.completeRequest(returningItems: [response]) }
    }
}
