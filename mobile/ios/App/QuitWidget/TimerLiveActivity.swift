import ActivityKit
import SwiftUI
import WidgetKit

/// THE RUNNING TIMER ON THE LOCK SCREEN AND IN THE DYNAMIC ISLAND (Plans/app.md, step 7, iPhone).
///
/// Started and ended by the app (TimerNoticePlugin.swift). The clock is counted by
/// the phone itself from the timer's start. The lock screen shows only "Timer running"
/// and the clock, never the timer's name (it can be private); the Dynamic Island,
/// which only an unlocked phone shows, may carry the name.
@available(iOS 16.2, *)
struct TimerLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: TimerActivityAttributes.self) { context in
            TimerLockScreenView(startedAt: context.state.startedAt)
                .activityBackgroundTint(QuitColors.card)
                .activitySystemActionForegroundColor(QuitColors.orange)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Label(context.state.title, systemImage: "timer")
                        .lineLimit(1)
                        .foregroundColor(QuitColors.orange)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(context.state.startedAt, style: .timer)
                        .font(.system(size: 22, weight: .bold).monospacedDigit())
                        .multilineTextAlignment(.trailing)
                        .foregroundColor(QuitColors.orange)
                }
            } compactLeading: {
                Image(systemName: "timer").foregroundColor(QuitColors.orange)
            } compactTrailing: {
                Text(context.state.startedAt, style: .timer)
                    .font(.system(size: 14, weight: .semibold).monospacedDigit())
                    .frame(maxWidth: 56)
                    .foregroundColor(QuitColors.orange)
            } minimal: {
                Image(systemName: "timer").foregroundColor(QuitColors.orange)
            }
        }
    }
}
