import Capacitor
import LocalAuthentication
import UIKit

/// THE APP LOCK ON THE IPHONE (Plans/app.md, step 8). The same native part, with the
/// same name and the same three calls as Android's `AppLockPlugin.java`, so the site
/// needs no iPhone-specific code: `status()`, `enable()`, `disable()`.
///
/// The app holds addiction, health and sex-life data, so the user can ask for the
/// phone's own unlock (Face ID or Touch ID, the passcode as the fallback) every time
/// the app opens. The lock must hold before the site has loaded and a page can never
/// be trusted to hide itself, so the app keeps the state and draws the lock itself:
/// a solid cover in its own window above everything. The page can only ask the three
/// questions and can never unlock.
///
/// WHEN IT LOCKS. Off by default. When on: whenever the app starts, and when it comes
/// back after being away for `awaySeconds` (the same minute as Android; counted from
/// the moment the app went to the background).
///
/// THE APP SWITCHER. iOS takes the picture shown in the app switcher the moment the
/// app stops being active, so the cover goes up then, whether the lock is due or not,
/// and comes down again when the app is active and nothing is due.
///
/// NEVER LOCKED OUT. If the phone has no passcode (so nothing can be asked), the app
/// does not lock. The setting is kept and works again once the phone has one. Turning
/// the lock on asks for the unlock once, so a user cannot lock himself out; turning it
/// off asks too, so someone holding an unlocked phone cannot switch it off.
@objc(AppLockPlugin)
public class AppLockPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AppLockPlugin"
    public let jsName = "AppLock"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "enable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "disable", returnType: CAPPluginReturnPromise)
    ]

    /// Where the setting lives, on this phone only (a reinstall starts it off).
    static let defaultsKey = "app_lock_on"
    /// How long the app may be away before it asks again (Android: AWAY_MS = 60 000).
    static let awaySeconds: TimeInterval = 60
    /// The site's own background (--background) and orange (--primary).
    private static let siteBackground = UIColor(red: 0x12 / 255, green: 0x12 / 255, blue: 0x12 / 255, alpha: 1)
    private static let siteOrange = UIColor(red: 1, green: 0x6B / 255, blue: 0x35 / 255, alpha: 1)

    private var coverWindow: UIWindow?
    private var locked = false
    private var asking = false
    /// When the app went to the background, or nil while it is in front.
    private var leftAt: Date?

    // MARK: the page's three questions

    /// { available, reason: "ok" | "no-lock" | "unsupported", enabled }
    @objc func status(_ call: CAPPluginCall) {
        let why = reason()
        call.resolve(["available": why == "ok", "reason": why, "enabled": isOn()])
    }

    /// Turns the lock on after one unlock. A "no" (cancelled, no passcode) is an answer, not an
    /// error: it resolves with enabled=false, so the page shows the switch as it really is.
    @objc func enable(_ call: CAPPluginCall) {
        guard reason() == "ok" else {
            call.resolve(["enabled": false])
            return
        }
        ask(because: "Turn on the app lock") { passed in
            if passed { UserDefaults.standard.set(true, forKey: Self.defaultsKey) }
            call.resolve(["enabled": passed])
        }
    }

    /// Turns the lock off after one unlock; a cancelled unlock leaves it on (enabled=true).
    @objc func disable(_ call: CAPPluginCall) {
        let off = {
            UserDefaults.standard.set(false, forKey: Self.defaultsKey)
            call.resolve(["enabled": false])
        }
        // No passcode to ask for (it was removed): nothing can be asked, so let it go.
        guard reason() == "ok" else { return off() }
        ask(because: "Turn off the app lock") { passed in
            if passed { off() } else { call.resolve(["enabled": true]) }
        }
    }

    // MARK: the app's own life

    override public func load() {
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(willResignActive), name: UIApplication.willResignActiveNotification, object: nil)
        center.addObserver(self, selector: #selector(didEnterBackground), name: UIApplication.didEnterBackgroundNotification, object: nil)
        center.addObserver(self, selector: #selector(didBecomeActive), name: UIApplication.didBecomeActiveNotification, object: nil)
        // A cold start: locked before the first page shows.
        if isOn() {
            locked = true
            DispatchQueue.main.async { [weak self] in
                self?.showCover()
                if UIApplication.shared.applicationState == .active { self?.unlock() }
            }
        }
    }

    /// Up before iOS takes the app switcher's picture. Not while the unlock sheet itself is asking.
    @objc private func willResignActive() {
        guard isOn(), canAsk(), !asking else { return }
        showCover()
    }

    @objc private func didEnterBackground() {
        if leftAt == nil { leftAt = Date() }
    }

    @objc private func didBecomeActive() {
        guard isOn(), canAsk() else {
            locked = false
            leftAt = nil
            hideCover()
            return
        }
        if !locked, let left = leftAt {
            // A clock set backwards counts as "away long enough": better asked once too often.
            let away = Date().timeIntervalSince(left)
            if away >= Self.awaySeconds || away < 0 { locked = true }
        }
        leftAt = nil
        if locked {
            showCover()
            unlock()
        } else {
            hideCover()
        }
    }

    // MARK: the cover

    private func showCover() {
        if coverWindow == nil {
            guard let scene = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first else { return }
            let window = UIWindow(windowScene: scene)
            // Above the page, its keyboard and any alert.
            window.windowLevel = UIWindow.Level.alert + 1
            window.rootViewController = coverController()
            coverWindow = window
        }
        bridge?.viewController?.view.endEditing(true)
        coverWindow?.isHidden = false
        // Screen readers must not read the page that is hidden behind the cover.
        bridge?.webView?.accessibilityElementsHidden = true
    }

    private func hideCover() {
        coverWindow?.isHidden = true
        bridge?.webView?.accessibilityElementsHidden = false
    }

    private func coverController() -> UIViewController {
        let controller = UIViewController()
        controller.view.backgroundColor = Self.siteBackground

        let name = UILabel()
        name.text = Bundle.main.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String ?? "10K Days Club"
        name.textColor = .white
        name.font = .systemFont(ofSize: 22, weight: .semibold)

        let hint = UILabel()
        hint.text = "Locked"
        hint.textColor = UIColor(white: 0.63, alpha: 1)
        hint.font = .systemFont(ofSize: 16)

        var configuration = UIButton.Configuration.filled()
        configuration.title = "Unlock"
        configuration.baseBackgroundColor = Self.siteOrange
        configuration.baseForegroundColor = Self.siteBackground
        configuration.cornerStyle = .medium
        configuration.contentInsets = NSDirectionalEdgeInsets(top: 12, leading: 32, bottom: 12, trailing: 32)
        let button = UIButton(configuration: configuration, primaryAction: UIAction { [weak self] _ in self?.unlock() })
        button.accessibilityIdentifier = "app-lock-unlock"

        let column = UIStackView(arrangedSubviews: [name, hint, button])
        column.axis = .vertical
        column.alignment = .center
        column.spacing = 12
        column.setCustomSpacing(32, after: hint)
        column.translatesAutoresizingMaskIntoConstraints = false
        controller.view.addSubview(column)
        NSLayoutConstraint.activate([
            column.centerXAnchor.constraint(equalTo: controller.view.centerXAnchor),
            column.centerYAnchor.constraint(equalTo: controller.view.centerYAnchor)
        ])
        return controller
    }

    // MARK: asking the phone

    private func unlock() {
        guard locked, !asking else { return }
        ask(because: "Unlock") { [weak self] passed in
            guard passed, let self = self else { return } // cancelled or failed: stay locked; the button asks again
            self.locked = false
            self.leftAt = nil
            self.hideCover()
        }
    }

    /// Face ID or Touch ID, the passcode as the fallback. Answers on the main thread: true when the user passed.
    private func ask(because reason: String, done: @escaping (Bool) -> Void) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self, !self.asking else { return done(false) }
            self.asking = true
            LAContext().evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason) { passed, _ in
                DispatchQueue.main.async {
                    self.asking = false
                    done(passed)
                }
            }
        }
    }

    // MARK: small helpers

    private func isOn() -> Bool {
        UserDefaults.standard.bool(forKey: Self.defaultsKey)
    }

    /// "ok", "no-lock" (the phone has no passcode) or "unsupported".
    private func reason() -> String {
        var error: NSError?
        if LAContext().canEvaluatePolicy(.deviceOwnerAuthentication, error: &error) { return "ok" }
        let code = error.flatMap { LAError.Code(rawValue: $0.code) }
        return code == .passcodeNotSet ? "no-lock" : "unsupported"
    }

    private func canAsk() -> Bool {
        reason() == "ok"
    }
}
