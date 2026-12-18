import SwiftUI
import WidgetKit

/// THE "DAYS SINCE QUITTING" WIDGET ON THE HOME SCREEN (Plans/app.md, step 8).
///
/// The iPhone twin of QuitWidgetProvider.java. Counts the days by itself, offline,
/// from the quit day the site handed over (QuitWidgetPlugin.swift) through the
/// App Group. Shows no addiction name (a home screen is seen by others).
/// Rolls over at the phone's local midnight: the timeline holds one picture per
/// coming day, so no wake-up is needed for the next week.
/// A tap opens the app on the quit page (the quit tools when no date is set).
struct QuitDayEntry: TimelineEntry {
    let date: Date
    /// The day number, or nil when no quit date is set.
    let day: Int?
}

struct QuitDayProvider: TimelineProvider {
    private static let daysAhead = 7

    func placeholder(in context: Context) -> QuitDayEntry {
        QuitDayEntry(date: Date(), day: 12)
    }

    func getSnapshot(in context: Context, completion: @escaping (QuitDayEntry) -> Void) {
        completion(entry(at: Date()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<QuitDayEntry>) -> Void) {
        var moments = [Date()]
        for _ in 0..<Self.daysAhead {
            moments.append(QuitDays.nextMidnight(after: moments[moments.count - 1]))
        }
        completion(Timeline(entries: moments.map(entry(at:)), policy: .atEnd))
    }

    private func entry(at moment: Date) -> QuitDayEntry {
        let day = QuitStartStore().start.map { QuitDays.dayNumber(start: $0, on: moment) }
        return QuitDayEntry(date: moment, day: day)
    }
}

struct QuitDayWidget: Widget {
    static let kind = "QuitDayWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: Self.kind, provider: QuitDayProvider()) { entry in
            QuitDayView(day: entry.day)
                .widgetURL(URL(string: "tenkdaysclub://quit"))
                .quitCard()
        }
        .configurationDisplayName("Days since quitting")
        .description("Counts your days, with nothing private on the home screen.")
        .supportedFamilies([.systemSmall])
    }
}

private extension View {
    /// The site's dark card as the widget's background (iOS 17 asks for it as a "container background").
    @ViewBuilder
    func quitCard() -> some View {
        if #available(iOS 17.0, *) {
            containerBackground(QuitColors.card, for: .widget)
        } else {
            padding(12).background(QuitColors.card)
        }
    }
}
