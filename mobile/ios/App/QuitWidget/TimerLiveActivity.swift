import ActivityKit
import SwiftUI
import WidgetKit

/// THE RUNNING TIMER ON THE LOCK SCREEN AND IN THE DYNAMIC ISLAND (Plans/app.md, step 7, iPhone).
///
/// Started and ended by the app (TimerNoticePlugin.swift). The clock is counted by
/// the phone itself from the timer's start. The lock screen shows only "Timer running"
/// and the clock, never the timer's name (it can be private); the Dynamic Island,
/// which only an unlocked phone shows, may carry the name. Both carry a Stop link that
/// opens the app (TimerRules.swift); a stale activity (8 hours nearly up) shows no clock.
@available(iOS 16.2, *)
struct TimerLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: TimerActivityAttributes.self) { context in
            TimerLockScreenView(
                startedAt: context.state.startedAt,
                stopURL: TimerRules.stopURL(token: context.attributes.stopToken),
                isStale: context.isStale
            )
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
                    if context.isStale {
                        Text("Open the app")
                            .font(.system(size: 15, weight: .bold))
                            .foregroundColor(QuitColors.orange)
                    } else {
                        Text(context.state.startedAt, style: .timer)
                            .font(.system(size: 22, weight: .bold).monospacedDigit())
                            .multilineTextAlignment(.trailing)
                            .foregroundColor(QuitColors.orange)
                    }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    if !context.isStale, let stop = TimerRules.stopURL(token: context.attributes.stopToken) {
                        TimerStopLink(url: stop)
                    }
                }
            } compactLeading: {
                Image(systemName: "timer").foregroundColor(QuitColors.orange)
            } compactTrailing: {
                if context.isStale {
                    Image(systemName: "arrow.up.forward.app").foregroundColor(QuitColors.orange)
                } else {
                    Text(context.state.startedAt, style: .timer)
                        .font(.system(size: 14, weight: .semibold).monospacedDigit())
                        .frame(maxWidth: 56)
                        .foregroundColor(QuitColors.orange)
                }
            } minimal: {
                Image(systemName: "timer").foregroundColor(QuitColors.orange)
            }
        }
    }
}
