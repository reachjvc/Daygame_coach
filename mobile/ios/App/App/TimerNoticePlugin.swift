import Foundation
import Capacitor
import ActivityKit

/// THE RUNNING TIMER ON THE LOCK SCREEN (Plans/app.md, step 7, iPhone).
///
/// The iPhone twin of TimerNoticePlugin.java, same two calls from the site
/// (src/native/AppTimerNotice.tsx): show({ startedAt, title }) while a Time Log
/// timer runs, hide() when it stops. Here it is a Live Activity: the phone itself
/// counts the clock from the timer's start, so it stays right with the app closed.
/// The activity's looks live in the widget part (QuitWidget/TimerLiveActivity.swift).
/// A locked phone shows only "Timer running" and the clock, never the timer's name.
@objc(TimerNoticePlugin)
public class TimerNoticePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "TimerNoticePlugin"
    public let jsName = "TimerNotice"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hide", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "takeStopRequest", returnType: CAPPluginReturnPromise)
    ]

    /// Android's lock-screen timer has a Stop button and hands the page its tap here.
    /// The iPhone Live Activity has no Stop button yet (Plans/app.md step 7), so there
    /// is never a tap to hand over: the answer is always empty, and the page does nothing.
    @objc func takeStopRequest(_ call: CAPPluginCall) {
        call.resolve([:])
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

    static func show(startedAt: Date, title: String) async throws {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { throw Failure.notAllowed }
        let content = ActivityContent(state: TimerActivityAttributes.ContentState(startedAt: startedAt, title: title), staleDate: nil)
        let running = Activity<TimerActivityAttributes>.activities
        if let first = running.first {
            await first.update(content)
            // Only ever one timer on the lock screen.
            for extra in running.dropFirst() { await extra.end(nil, dismissalPolicy: .immediate) }
        } else {
            _ = try Activity.request(attributes: TimerActivityAttributes(), content: content, pushType: nil)
        }
    }

    static func hide() async {
        for activity in Activity<TimerActivityAttributes>.activities {
            await activity.end(nil, dismissalPolicy: .immediate)
        }
    }
}
