import Foundation

/// THE DAY COUNT OF THE HOME-SCREEN WIDGET, with no phone parts in it so a plain
/// test can check it (QuitSharedTests). Same rule as the quit page
/// (public/quit-tool.html, `dayNo`) and the Android widget (QuitDays.java):
/// the start day is day 1, and the count rolls over at the phone's own midnight.
enum QuitDays {
    /// A calendar day with no clock time and no time zone.
    struct Day: Equatable {
        let year: Int
        let month: Int
        let day: Int
    }

    /// The start day as the site hands it over ("YYYY-MM-DD"), or nil when it is missing or not a real day.
    static func parse(_ text: String?) -> Day? {
        guard let text = text else { return nil }
        let parts = text.split(separator: "-", omittingEmptySubsequences: false)
        guard parts.count == 3,
              parts[0].count == 4, parts[1].count == 2, parts[2].count == 2,
              parts.allSatisfy({ $0.allSatisfy { $0.isASCII && $0.isNumber } }),
              let year = Int(parts[0]), let month = Int(parts[1]), let day = Int(parts[2]) else { return nil }
        // Rolling over (2026-02-30 becomes 2 March) means it was not a real day.
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(secondsFromGMT: 0)!
        guard let date = calendar.date(from: DateComponents(year: year, month: month, day: day)) else { return nil }
        let back = calendar.dateComponents([.year, .month, .day], from: date)
        guard back.year == year, back.month == month, back.day == day else { return nil }
        return Day(year: year, month: month, day: day)
    }

    /// Which day it is on `date`: 1 on the start day. Never below 1 (a start day in the future shows day 1, as the page does).
    static func dayNumber(start: Day, on date: Date, calendar: Calendar = .current) -> Int {
        // Noon, so a clock change at midnight cannot move the start day.
        guard let startDate = calendar.date(from: DateComponents(year: start.year, month: start.month, day: start.day, hour: 12)) else { return 1 }
        let between = calendar.dateComponents([.day], from: calendar.startOfDay(for: startDate), to: calendar.startOfDay(for: date)).day ?? 0
        return max(1, between + 1)
    }

    /// The next midnight after `date`, in the calendar's own time zone. Counted from the calendar, so a 23 or 25 hour day is right.
    static func nextMidnight(after date: Date, calendar: Calendar = .current) -> Date {
        let today = calendar.startOfDay(for: date)
        return calendar.date(byAdding: .day, value: 1, to: today).map { calendar.startOfDay(for: $0) } ?? date.addingTimeInterval(86_400)
    }
}

/// WHERE THE QUIT DAY IS KEPT: storage the app and its widget both can read.
/// The widget is a separate program, so the app's own storage is out of its reach;
/// the App Group is the shared shelf. The group's name must match the entitlement
/// files of both (checked by tests/unit/mobile/iosExtension.test.ts).
enum AppGroup {
    static let id = "group.com.tenkdaysclub.app"
}

struct QuitStartStore {
    static let key = "quitStart"
    private let defaults: UserDefaults

    /// `defaults` is for tests. Without the group (an unsigned simulator build) it falls back to the app's own storage, so nothing crashes; the widget then simply shows "not set".
    init(defaults: UserDefaults? = nil) {
        self.defaults = defaults ?? UserDefaults(suiteName: AppGroup.id) ?? .standard
    }

    /// The kept start day, or nil when none (or when what is kept is not a real day).
    var start: QuitDays.Day? { QuitDays.parse(defaults.string(forKey: Self.key)) }

    func save(_ start: String?) {
        if let start = start { defaults.set(start, forKey: Self.key) } else { defaults.removeObject(forKey: Self.key) }
    }
}
