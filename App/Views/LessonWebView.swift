import SwiftUI
import UIKit
import WebKit
import LernwerkCore

/// Calls into the lesson runtime (window.LW) once the page has loaded.
@MainActor
final class LessonController {
    weak var webView: WKWebView?
    private var loaded = false
    private var queued: [String] = []

    func run(_ js: String) {
        guard loaded, let webView else { queued.append(js); return }
        webView.evaluateJavaScript(js, completionHandler: nil)
    }

    func didLoad() {
        loaded = true
        let pending = queued
        queued = []
        pending.forEach { run($0) }
    }

    func start(_ options: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: options), let json = String(data: data, encoding: .utf8) else { return }
        // trailing 0: LW.start returns a promise, which evaluateJavaScript cannot hand back
        run("LW.start(\(json)); 0")
    }

    func primary() { run("LW.primary(); 0") }
    func giveUp() { run("LW.giveUp(); 0") }
    func setInsets(top: CGFloat, bottom: CGFloat) { run("LW.setInsets({top: \(Int(top)), bottom: \(Int(bottom))}); 0") }

    /// True while the math keys sit on the keyboard; otherwise the runtime shows them as a row at the field.
    private(set) var nativeKeys = false

    func setNativeKeys(_ on: Bool) {
        nativeKeys = on
        run("LW.setTheme({nativeKeys: \(on)}); 0")
    }

    /// Types into the focused field of the lesson (keys of the keyboard bar).
    func insert(_ text: String) {
        guard let data = try? JSONSerialization.data(withJSONObject: [text]), let json = String(data: data, encoding: .utf8) else { return }
        run("LW.insertText(\(json)[0]); 0")
    }

    #if DEBUG
    /// Finish probe: puts the cursor into the open answer field; false when the question has none.
    func focusField() async -> Bool {
        guard loaded, let webView else { return false }
        let js = """
        (() => {
          const open = [...document.querySelectorAll("input, textarea")].filter((e) =>
            !e.disabled && !e.readOnly && e.offsetParent && !/checkbox|radio|range|button/.test(e.type));
          if (!open.length) return 0;
          open[open.length - 1].focus();
          return 1;
        })()
        """
        return await withCheckedContinuation { done in
            webView.evaluateJavaScript(js) { result, _ in done.resume(returning: (result as? NSNumber)?.intValue == 1) }
        }
    }
    #endif

    func endEditing() { run("document.activeElement && document.activeElement.blur(); 0") }

    /// Scrolls the current step back into view, for example after the scratch pad took part of the screen.
    func revealCurrent() { run("LW.revealCurrent && LW.revealCurrent(); 0") }

    /// The current step as plain German text, formulas in words (empty with an older runtime).
    func speech(_ completion: @escaping (String) -> Void) {
        guard loaded, let webView else { completion(""); return }
        webView.evaluateJavaScript("LW.speech ? LW.speech() : ''") { result, _ in
            completion(result as? String ?? "")
        }
    }

    /// Puts a value into an answer field of the current step without opening the keyboard; true if a field took it.
    func fillAnswer(_ text: String, completion: @escaping (Bool) -> Void) {
        guard loaded, let webView, let data = try? JSONSerialization.data(withJSONObject: [text]), let json = String(data: data, encoding: .utf8) else {
            completion(false)
            return
        }
        webView.evaluateJavaScript("LW.fillAnswer ? LW.fillAnswer(\(json)[0]) : 0") { result, _ in
            completion((result as? NSNumber)?.intValue == 1)
        }
    }

    /// The current step as Markdown with its formulas, for a vault note (empty with an older runtime).
    func questionMarkdown(_ completion: @escaping (String) -> Void) {
        guard loaded, let webView else { completion(""); return }
        webView.evaluateJavaScript("LW.questionMarkdown ? LW.questionMarkdown() : ''") { result, _ in
            completion(result as? String ?? "")
        }
    }
}

/// Serves lw://app/<path> from the synced content, falling back to the copy inside the app.
@MainActor
final class ContentSchemeHandler: NSObject, WKURLSchemeHandler {
    let locator: ContentLocator
    /// Graphics from the vault (lw://app/vault/<name>): lessons name them, the offline wiki copy has them.
    /// The vault content never goes into the public content repository.
    static var vaultAsset: (@MainActor (String) -> Data?)?

    init(locator: ContentLocator) {
        self.locator = locator
    }

    nonisolated static func mime(_ name: String) -> String {
        switch (name as NSString).pathExtension.lowercased() {
        case "html", "htm": return "text/html"
        case "css": return "text/css"
        case "js": return "text/javascript"
        case "json": return "application/json"
        case "svg": return "image/svg+xml"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "webp": return "image/webp"
        case "gif": return "image/gif"
        case "woff2": return "font/woff2"
        case "woff": return "font/woff"
        case "ttf": return "font/ttf"
        default: return "application/octet-stream"
        }
    }

    func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let rel = url.path.hasPrefix("/") ? String(url.path.dropFirst()) : url.path
        let fromVault = rel.hasPrefix("vault/")
        let found = fromVault ? Self.vaultAsset?(String(rel.dropFirst(6))) : locator.data(rel)
        guard url.host == "app", let data = found else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let mime = Self.mime(rel)
        let textual = mime.hasPrefix("text/") || mime.hasSuffix("json") || mime.hasSuffix("svg+xml")
        let headers = [
            "Content-Type": textual ? "\(mime); charset=utf-8" : mime,
            "Content-Length": String(data.count),
            "Cache-Control": "no-cache",
        ]
        let response: URLResponse = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers)
            ?? URLResponse(url: url, mimeType: mime, expectedContentLength: data.count, textEncodingName: textual ? "utf-8" : nil)
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}
}

/// Forwards script messages without WKUserContentController keeping the coordinator alive.
@MainActor
final class WeakMessageProxy: NSObject, WKScriptMessageHandler {
    weak var target: (any WKScriptMessageHandler)?

    init(_ target: any WKScriptMessageHandler) {
        self.target = target
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(userContentController, didReceive: message)
    }
}

struct LessonWebView: UIViewRepresentable {
    let locator: ContentLocator
    let controller: LessonController
    let startOptions: [String: Any]
    let onMessage: (RuntimeMessage) -> Void

    func makeCoordinator() -> Coordinator {
        Coordinator(controller: controller, startOptions: startOptions, onMessage: onMessage)
    }

    func makeUIView(context: Context) -> LessonWKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(ContentSchemeHandler(locator: locator), forURLScheme: "lw")
        let content = WKUserContentController()
        content.add(WeakMessageProxy(context.coordinator), name: "lw")
        config.userContentController = content
        config.dataDetectorTypes = []
        let web = LessonWKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.keyboardDismissMode = .interactive
        web.allowsLinkPreview = false
        web.isInspectable = true
        web.navigationDelegate = context.coordinator
        controller.webView = web
        web.keyBar = context.coordinator.makeKeyBar()
        if let url = URL(string: "lw://app/runtime/index.html") { web.load(URLRequest(url: url)) }
        return web
    }

    func updateUIView(_ web: LessonWKWebView, context: Context) {
        context.coordinator.onMessage = onMessage
    }

    static func dismantleUIView(_ web: LessonWKWebView, coordinator: Coordinator) {
        web.configuration.userContentController.removeScriptMessageHandler(forName: "lw")
        web.retire()
    }

    @MainActor
    final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
        let controller: LessonController
        var startOptions: [String: Any]
        var onMessage: (RuntimeMessage) -> Void
        private var started = false

        init(controller: LessonController, startOptions: [String: Any], onMessage: @escaping (RuntimeMessage) -> Void) {
            self.controller = controller
            self.startOptions = startOptions
            self.onMessage = onMessage
            super.init()
            NotificationCenter.default.addObserver(self, selector: #selector(keyboardDidShow(_:)), name: UIResponder.keyboardDidShowNotification, object: nil)
        }

        /// Puts minus, plus, slash and friends on the keyboard of the lesson.
        func makeKeyBar() -> MathKeyBar {
            MathKeyBar(insert: { [weak self] text in
                self?.controller.insert(text)
            }, done: { [weak self] in
                self?.controller.endEditing()
            })
        }

        /// The system leaves the bar out in some cases (the floating keyboard on the iPad, for example):
        /// then the keys appear at the field, and disappear again once the bar is back.
        @objc private func keyboardDidShow(_ note: Notification) {
            guard let web = controller.webView as? LessonWKWebView, web.window != nil, web.isEditingField else { return }
            let showing = web.isShowingKeys
            if showing != controller.nativeKeys { controller.setNativeKeys(showing) }
        }

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            onMessage(RuntimeMessage.parse(message.body))
        }

        /// iOS ends the process of the page when memory runs short. The page is blank then and answers nothing any more:
        /// say so, instead of leaving a player whose buttons do nothing.
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            CrashLog.shared.note("Lektionsseite von iOS beendet")
            onMessage(.error("iOS hat die Lektionsseite beendet, meist weil der Speicher knapp war. Schließe sie und öffne sie noch einmal."))
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            controller.didLoad()
            guard !started else { return }
            started = true
            var theme = startOptions["theme"] as? [String: Any] ?? [:]
            theme["nativeKeys"] = true
            startOptions["theme"] = theme
            controller.start(startOptions)
            controller.setNativeKeys(true)
        }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
            guard let url = action.request.url else { return .allow }
            if url.scheme == "http" || url.scheme == "https" || url.scheme == "mailto" {
                if action.navigationType == .linkActivated { _ = await UIApplication.shared.open(url) }
                return .cancel
            }
            return .allow
        }
    }
}
