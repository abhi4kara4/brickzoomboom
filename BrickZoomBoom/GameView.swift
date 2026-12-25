import AVFoundation
import SwiftUI
import UIKit
import WebKit

/// Shows the game that ships inside the app. Nothing is ever loaded from the internet.
struct GameView: UIViewRepresentable {
    func makeCoordinator() -> GameBridge { GameBridge() }
    func makeUIView(context: Context) -> WKWebView { context.coordinator.makeWebView() }
    func updateUIView(_ webView: WKWebView, context: Context) {}
}

/// Connects the game to the iPhone or iPad: saving, vibration, sound, the microphone and pausing.
@MainActor
final class GameBridge: NSObject, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    /// The game's own address inside the app. iOS only lets a page use the microphone when it has a proper address like this.
    private static let start = URL(string: "bzb://localhost/index.html")!
    private let saveKey = "brickzoomboom.progress"
    private let voices = VoiceRecordings()
    private let content = WKUserContentController()
    private weak var webView: WKWebView?
    private let lightTap = UIImpactFeedbackGenerator(style: .light)
    private let mediumTap = UIImpactFeedbackGenerator(style: .medium)
    private let heavyTap = UIImpactFeedbackGenerator(style: .heavy)
    private let success = UINotificationFeedbackGenerator()
    private let soundQueue = DispatchQueue(label: "brickzoomboom.sound", qos: .userInitiated)
    private var listening = false

    // MARK: Setting up

    func makeWebView() -> WKWebView {
        setSound()
        content.add(MessageRelay(self), name: "native")
        injectProgress()

        let settings = WKWebViewConfiguration()
        settings.userContentController = content
        settings.allowsInlineMediaPlayback = true
        settings.mediaTypesRequiringUserActionForPlayback = []
        settings.setURLSchemeHandler(GameFiles(), forURLScheme: "bzb")

        let view = WKWebView(frame: .zero, configuration: settings)
        view.navigationDelegate = self
        view.uiDelegate = self
        view.isOpaque = false
        view.backgroundColor = UIColor(named: "LaunchBackground")
        view.scrollView.backgroundColor = UIColor(named: "LaunchBackground")
        view.scrollView.isScrollEnabled = false
        view.scrollView.bounces = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.allowsLinkPreview = false
        #if DEBUG
        if #available(iOS 16.4, *) { view.isInspectable = true }
        #endif

        webView = view
        loadGame()
        watchAppState()
        return view
    }

    private func loadGame() { webView?.load(URLRequest(url: Self.start)) }

    // MARK: Saving. Progress is kept in the app's own storage on this device only.

    private func injectProgress() {
        content.removeAllUserScripts()
        if let saved = UserDefaults.standard.string(forKey: saveKey) { inject("__SAVED_STATE__", saved) }
        inject("__RECS__", voices.all())
    }

    private func inject<Value: Encodable>(_ name: String, _ value: Value) {
        guard let json = try? JSONEncoder().encode(value), let text = String(data: json, encoding: .utf8) else { return }
        content.addUserScript(WKUserScript(source: "window.\(name) = \(text);", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    // MARK: Messages from the game

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
        switch type {
        case "save":
            guard let json = body["json"] as? String else { return }
            UserDefaults.standard.set(json, forKey: saveKey)
            injectProgress()
        case "rec":
            // A grown-up recorded a letter sound in their own voice, or removed one.
            guard let sound = body["key"] as? String else { return }
            voices.set(sound, to: body["data"] as? String)
            injectProgress()
        case "mic":
            listening = body["on"] as? Bool == true
            setSound()
        case "log":
            // While testing from Xcode: how well the game heard the last answer. Words and numbers only, never sound.
            #if DEBUG
            print(body["text"] as? String ?? "")
            #else
            break
            #endif
        case "haptic":
            switch body["kind"] as? String {
            case "success": success.notificationOccurred(.success)
            case "heavy": heavyTap.impactOccurred()
            case "medium": mediumTap.impactOccurred()
            default: lightTap.impactOccurred()
            }
        case "open":
            // Only the privacy policy button uses this, and it sits behind the grown-ups' question.
            guard let link = body["url"] as? String, let url = URL(string: link), url.scheme == "https" else { return }
            UIApplication.shared.open(url)
        default:
            break
        }
    }

    // MARK: Speaker and microphone. The game checks what the child says on this device. Nothing is recorded or sent.

    /// "Playback" lets the teaching voice be heard even when the silent switch is on.
    /// While the game listens, its own sound stays on the loudspeaker.
    /// iOS can take a moment to switch, so this happens away from the main thread and the game never stutters.
    private func setSound() {
        let micOpen = listening
        soundQueue.async {
            let session = AVAudioSession.sharedInstance()
            if micOpen {
                try? session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .allowBluetoothA2DP, .mixWithOthers])
            } else {
                try? session.setCategory(.playback, mode: .default)
            }
            try? session.setActive(true)
        }
    }

    /// iOS itself still asks the grown-up once. This only skips a second, web-style question.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping @MainActor @Sendable (WKPermissionDecision) -> Void) {
        decisionHandler(type == .microphone ? .grant : .deny)
    }

    // MARK: Pausing when the app is not on screen

    private func watchAppState() {
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(pause), name: UIApplication.willResignActiveNotification, object: nil)
        center.addObserver(self, selector: #selector(resume), name: UIApplication.didBecomeActiveNotification, object: nil)
        center.addObserver(self, selector: #selector(keyboardHidden), name: UIResponder.keyboardDidHideNotification, object: nil)
    }

    @objc private func pause() { webView?.evaluateJavaScript("window.__bzbPause && window.__bzbPause(true)", completionHandler: nil) }

    @objc private func resume() {
        setSound()
        webView?.evaluateJavaScript("window.__bzbPause && window.__bzbPause(false)", completionHandler: nil)
    }

    @objc private func keyboardHidden() { webView?.scrollView.setContentOffset(.zero, animated: false) }

    // MARK: Staying inside the app

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction) async -> WKNavigationActionPolicy {
        navigationAction.request.url?.scheme == "bzb" ? .allow : .cancel
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        webView.scrollView.pinchGestureRecognizer?.isEnabled = false
    }

    /// If iOS ever closes the game to free memory, start it again. Progress is already saved.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { loadGame() }
}

/// Passes messages on without keeping the bridge alive forever.
@MainActor
private final class MessageRelay: NSObject, WKScriptMessageHandler {
    private weak var target: GameBridge?
    init(_ target: GameBridge) { self.target = target }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(controller, didReceive: message)
    }
}

/// Hands the game its own files, straight from inside the app.
private final class GameFiles: NSObject, WKURLSchemeHandler {
    private let types = ["html": "text/html", "js": "text/javascript", "txt": "text/plain"]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let address = task.request.url,
              let folder = Bundle.main.url(forResource: "Game", withExtension: nil)?.standardizedFileURL else {
            task.didFailWithError(URLError(.badURL))
            return
        }
        let file = folder.appendingPathComponent(address.path).standardizedFileURL
        guard file.path.hasPrefix(folder.path), let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let type = types[file.pathExtension] ?? "application/octet-stream"
        task.didReceive(URLResponse(url: address, mimeType: type, expectedContentLength: data.count, textEncodingName: "utf-8"))
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

/// Letter sounds a grown-up recorded in their own voice. Kept in the app's own folder on this device.
private struct VoiceRecordings {
    private let folder = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("LetterSounds", isDirectory: true)

    func all() -> [String: String] {
        let files = (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? []
        return files.reduce(into: [:]) { list, file in
            list[file.deletingPathExtension().lastPathComponent] = try? String(contentsOf: file, encoding: .utf8)
        }
    }

    func set(_ sound: String, to data: String?) {
        guard (1...2).contains(sound.count), sound.allSatisfy({ ("a"..."z").contains($0) }) else { return }
        let file = folder.appendingPathComponent(sound + ".txt")
        guard let data else { try? FileManager.default.removeItem(at: file); return }
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        try? data.write(to: file, atomically: true, encoding: .utf8)
    }
}
