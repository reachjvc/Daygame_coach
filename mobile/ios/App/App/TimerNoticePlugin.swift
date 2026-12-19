import Foundation
import Capacitor
import ActivityKit
import UIKit

/// THE RUNNING TIMER ON THE LOCK SCREEN (Plans/app.md, step 7, iPhone).
///
/// The iPhone twin of TimerNoticePlugin.java, same three calls from the site
/// (src/native/AppTimerNotice.tsx): show({ startedAt, title }) while a Time Log
/// timer runs, hide() when it stops, takeStopRequest() for the Stop button. Here it is a
/// Live Activity: the phone itself counts the clock from the timer's start, so it stays
/// right with the app closed. The activity's looks live in the widget part
/// (QuitWidget/TimerLiveActivity.swift). A locked phone shows only "Timer running" and
/// the clock, never the timer's name.
///
/// ITS STOP BUTTON. A link, tenkdaysclub://stop-timer?token=..., that opens the app (on a
/// locked phone iOS asks for the unlock first). A link was picked over an App Intent
/// button: it works from iOS 16.2 on, needs no Apple account or extra permission, and
/// does what Android's Stop does, opens the app. The app (AppBridgeViewController.open ->
/// handleStopLink) notes the tap's time and hands it to the page through takeStopRequest();
/// the page stops the account's timer with the same request as the web notification's Stop
/// (src/native/stopFromNotice.ts: a tap older than 5 minutes is dropped). Because any app
/// or web page can open a link with our name, the link carries the running activity's
/// secret (TimerRules.stopURL); a link without it does nothing.
///
/// THE 8 HOURS. The phone ends a Live Activity 8 hours after it started, and a closed app
/// cannot renew it. So whenever the app is open it replaces an activity older than
/// 7 hours by a fresh one (same timer, same start time), and an activity nobody renewed goes
/// "stale" 10 minutes before the end and shows "Open the app" instead of a clock
/// (TimerRules). The timer itself never stops; only the lock screen asks to be reopened.
@objc(TimerNoticePlugin)
public class TimerNoticePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "TimerNoticePlugin"
    public let jsName = "TimerNotice"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hide", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "takeStopRequest", returnType: CAPPluginReturnPromise)
    ]

    // MARK: the Stop button

    /// When Stop was tapped (phone clock, ms); nil = no tap waiting. Static: the tap can arrive
    /// before the page (or this plugin) is up, when Stop opens a closed app.
    private static var stopTappedAt: Double?
    private static let stopLock = NSLock()
    private static let stopNudge = Notification.Name("app.timerStopTapped")

    /// Called for every link the app is opened with (AppBridgeViewController.open). Returns true when
    /// it was a Stop link (accepted or not), so no other part treats it as a page to open.
    @discardableResult
    static func handleStopLink(_ url: URL) -> Bool {
        guard let given = TimerRules.stopToken(in: url) else { return false }
        guard #available(iOS 16.2, *) else { return true }
        let secrets = Activity<TimerActivityAttributes>.activities.map { $0.attributes.stopToken }
        // Only the Stop button itself knows a running activity's secret.
        guard TimerRules.accepts(given, among: secrets) else { return true }
        stopLock.lock()
        stopTappedAt = (Date().timeIntervalSince1970 * 1000).rounded()
        stopLock.unlock()
        NotificationCenter.default.post(name: stopNudge, object: nil)
        return true
    }

    /// The page asks once per check: was Stop tapped? Answers the tap time (ms) once, then forgets it.
    @objc func takeStopRequest(_ call: CAPPluginCall) {
        Self.stopLock.lock()
        let tapped = Self.stopTappedAt
        Self.stopTappedAt = nil
        Self.stopLock.unlock()
        if let tapped = tapped {
            call.resolve(["tappedAt": tapped])
        } else {
            call.resolve([:])
        }
    }

    // MARK: the app's own life

    private var renewTimer: Timer?

    override public func load() {
        let center = NotificationCenter.default
        // The app was already open when Stop was tapped: nudge the page, which would otherwise find the tap on its next check.
        center.addObserver(forName: Self.stopNudge, object: nil, queue: .main) { [weak self] _ in
            self?.notifyListeners("stopRequested", data: [:])
        }
        // Back in front, and every 10 minutes while in front: replace an activity the phone will end soon.
        center.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
            self?.renewIfOld()
        }
        renewTimer = Timer.scheduledTimer(withTimeInterval: 600, repeats: true) { [weak self] _ in self?.renewIfOld() }
        renewIfOld()
    }

    private func renewIfOld() {
        guard #available(iOS 16.2, *) else { return }
        Task { @MainActor in
            guard UIApplication.shared.applicationState == .active else { return }
            await TimerActivity.renewIfOld()
        }
    }

    /// The site treats an answer that says "not allowed" as the person's final no, and stops asking until the app is opened again.
    private static let notAllowed = "Live Activities not allowed"

    @objc func show(_ call: CAPPluginCall) {
        // A whole number of milliseconds arrives as a number of either kind.
        guard let millis = (call.options["startedAt"] as? NSNumber)?.doubleValue else { return call.reject("startedAt missing") }
        let startedAt = Date(timeIntervalSince1970: millis / 1000)
        let title = call.getString("title") ?? "Timer running"
        guard #available(iOS 16.2, *) else { return call.reject(Self.notAllowed) }
        Task { @MainActor in
            do {
                try await TimerActivity.show(startedAt: startedAt, title: title)
                call.resolve()
            } catch TimerActivity.Failure.notAllowed {
                call.reject(Self.notAllowed)
            } catch {
                // Not "not allowed": the site tries again on its next check.
                call.reject("could not start the Live Activity")
            }
        }
    }

    @objc func hide(_ call: CAPPluginCall) {
        // A Stop tap nobody used belongs to the timer that just ended: it must not stop the next one (log out, then in).
        Self.stopTappedAt = nil
        guard #available(iOS 16.2, *) else { return call.resolve() }
        Task { @MainActor in
            await TimerActivity.hide()
            call.resolve()
        }
    }
}

@available(iOS 16.2, *)
private enum TimerActivity {
    enum Failure: Error { case notAllowed }

    private static func content(_ state: TimerActivityAttributes.ContentState, requestedAt: Date) -> ActivityContent<TimerActivityAttributes.ContentState> {
        ActivityContent(state: state, staleDate: TimerRules.staleDate(requestedAt: requestedAt))
    }

    static func show(startedAt: Date, title: String) async throws {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { throw Failure.notAllowed }
        let state = TimerActivityAttributes.ContentState(startedAt: startedAt, title: title)
        let running = Activity<TimerActivityAttributes>.activities
        if let first = running.first, !TimerRules.needsRenewal(requestedAt: first.attributes.requestedAt) {
            await first.update(content(state, requestedAt: first.attributes.requestedAt))
            // Only ever one timer on the lock screen.
            for extra in running.dropFirst() { await extra.end(nil, dismissalPolicy: .immediate) }
        } else {
            // None yet, or the running one is near the phone's 8-hour end: a fresh one, a fresh secret.
            for old in running { await old.end(nil, dismissalPolicy: .immediate) }
            let now = Date()
            let attributes = TimerActivityAttributes(requestedAt: now, stopToken: TimerRules.newToken())
            _ = try Activity.request(attributes: attributes, content: content(state, requestedAt: now), pushType: nil)
        }
    }

    /// With the app in front: if the running activity is near its end, start the same timer again as a fresh one.
    static func renewIfOld() async {
        guard let first = Activity<TimerActivityAttributes>.activities.first,
              TimerRules.needsRenewal(requestedAt: first.attributes.requestedAt) else { return }
        let state = first.content.state
        // A failed renewal leaves the old one in place: it goes stale on its own and asks to be reopened.
        try? await show(startedAt: state.startedAt, title: state.title)
    }

    static func hide() async {
        for activity in Activity<TimerActivityAttributes>.activities {
            await activity.end(nil, dismissalPolicy: .immediate)
        }
    }
}
