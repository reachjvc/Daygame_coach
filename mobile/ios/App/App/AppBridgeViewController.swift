import UIKit
import Capacitor

/// THE APP'S OWN SCREEN: Capacitor's web view, plus the phone-only parts written here.
///
/// Capacitor finds its ready-made plugins by itself; the ones written in this
/// project (below) are handed to it here, once, as the screen loads. Their names
/// (`QuitWidget`, `TimerNotice`) are the same as the Android ones, so the site's
/// code (public/app-widget.js, src/native/AppTimerNotice.tsx) is one for both phones.
final class AppBridgeViewController: CAPBridgeViewController {
    /// A tap on the home-screen widget names a page of the site (the widget's link is tenkdaysclub://quit).
    static let openPageNotice = Notification.Name("app.openPage")
    /// A page asked for before the screen was ready (the app was closed when the widget was tapped).
    private static var waitingPath: String?

    /// Called by App.swift for every link the app is opened with.
    static func open(_ url: URL) {
        // The lock-screen timer's Stop button opens the app with its own link (TimerNoticePlugin.swift).
        if TimerNoticePlugin.handleStopLink(url) { return }
        // Only the live quit page ("Tools for quitting") may be asked for, same as MainActivity.java.
        guard url.scheme == "tenkdaysclub", url.host == "quit" else { return }
        waitingPath = "/quit"
        NotificationCenter.default.post(name: openPageNotice, object: nil)
    }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(QuitWidgetPlugin())
        bridge?.registerPluginInstance(TimerNoticePlugin())
        bridge?.registerPluginInstance(AppLockPlugin())
        NotificationCenter.default.addObserver(self, selector: #selector(showWaitingPage), name: Self.openPageNotice, object: nil)
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        showWaitingPage()
    }

    @objc private func showWaitingPage() {
        guard let path = Self.waitingPath, let site = bridge?.config.serverURL, let webView = webView else { return }
        Self.waitingPath = nil
        guard var parts = URLComponents(url: site, resolvingAgainstBaseURL: false) else { return }
        parts.path = path
        parts.query = nil
        guard let page = parts.url else { return }
        _ = webView.load(URLRequest(url: page))
    }
}
