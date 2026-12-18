import ActivityKit
import Foundation

/// WHAT A RUNNING-TIMER LIVE ACTIVITY CARRIES. Compiled into the app (which starts
/// and ends it, TimerNoticePlugin.swift) and into the widget part (which draws it,
/// TimerLiveActivity.swift): both must see the same shape.
@available(iOS 16.2, *)
struct TimerActivityAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        /// When the timer started: the phone counts the clock from here.
        var startedAt: Date
        /// The timer's name. Shown only where an unlocked phone shows it (the Dynamic Island), never on the lock screen.
        var title: String
    }
}
