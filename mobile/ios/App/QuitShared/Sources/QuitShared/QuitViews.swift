import SwiftUI

/// The site's colours (docs/product/look.md), the same as the Android widget.
enum QuitColors {
    static let card = Color(red: 0x1f / 255, green: 0x29 / 255, blue: 0x37 / 255)
    static let border = Color(red: 0x37 / 255, green: 0x41 / 255, blue: 0x51 / 255)
    static let orange = Color(red: 0xff / 255, green: 0x6b / 255, blue: 0x35 / 255)
    static let label = Color(red: 0x9c / 255, green: 0xa3 / 255, blue: 0xaf / 255)
    static let text = Color(red: 0xe0 / 255, green: 0xe0 / 255, blue: 0xe0 / 255)
}

/// THE HOME-SCREEN WIDGET'S FACE. Seen by other people, so it shows no addiction
/// name: only "DAY", the number and the app's name; or "Quit date not set / Tap to start".
struct QuitDayView: View {
    /// The day number, or nil when no quit date is set.
    let day: Int?

    var body: some View {
        VStack(spacing: 2) {
            if let day = day {
                Text("DAY")
                    .font(.system(size: 14, weight: .bold))
                    .tracking(2)
                    .foregroundColor(QuitColors.label)
                Text("\(day)")
                    .font(.system(size: 48, weight: .bold))
                    .minimumScaleFactor(0.4)
                    .lineLimit(1)
                    .foregroundColor(QuitColors.orange)
                Text("10K Days Club")
                    .font(.system(size: 11))
                    .foregroundColor(QuitColors.label)
            } else {
                Text("Quit date not set")
                    .font(.system(size: 16, weight: .bold))
                    .multilineTextAlignment(.center)
                    .foregroundColor(QuitColors.text)
                Text("Tap to start")
                    .font(.system(size: 13))
                    .foregroundColor(QuitColors.orange)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(day.map { "Day \($0)" } ?? "Quit date not set. Tap to start")
    }
}

/// THE RUNNING TIMER ON THE LOCK SCREEN. The timer's name can be private, so it is
/// never drawn here: a locked phone shows only "Timer running" and the clock.
/// (The name appears in the Dynamic Island, which only an unlocked phone shows.)
struct TimerLockScreenView: View {
    let startedAt: Date

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: "timer")
                .font(.system(size: 22, weight: .semibold))
                .foregroundColor(QuitColors.orange)
            VStack(alignment: .leading, spacing: 2) {
                Text("Timer running")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundColor(QuitColors.label)
                Text("10K Days Club")
                    .font(.system(size: 11))
                    .foregroundColor(QuitColors.label)
            }
            Spacer(minLength: 8)
            Text(startedAt, style: .timer)
                .font(.system(size: 30, weight: .bold).monospacedDigit())
                .multilineTextAlignment(.trailing)
                .foregroundColor(QuitColors.orange)
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 14)
    }
}
