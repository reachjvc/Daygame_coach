import XCTest
@testable import QuitShared

/// The widget's day count (QuitDays): one clearly defined thing per test.
/// Mirrors mobile/android/app/src/test/java/com/tenkdaysclub/app/QuitDaysTest.java.
final class QuitDaysTests: XCTestCase {
    private func calendar(_ zone: String = "Europe/Berlin") -> Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: zone)!
        return calendar
    }

    private func date(_ y: Int, _ m: Int, _ d: Int, _ hour: Int = 12, zone: String = "Europe/Berlin") -> Date {
        calendar(zone).date(from: DateComponents(year: y, month: m, day: d, hour: hour))!
    }

    private func number(from start: String, on day: Date, zone: String = "Europe/Berlin") -> Int {
        QuitDays.dayNumber(start: QuitDays.parse(start)!, on: day, calendar: calendar(zone))
    }

    func testStartDayIsDayOne() {
        XCTAssertEqual(number(from: "2026-12-18", on: date(2026, 12, 18)), 1)
    }

    func testNextCalendarDayIsDayTwo() {
        XCTAssertEqual(number(from: "2026-12-18", on: date(2026, 12, 19)), 2)
    }

    func testLateEveningOfTheStartDayIsStillDayOne() {
        XCTAssertEqual(number(from: "2026-12-18", on: date(2026, 12, 18, 23)), 1)
    }

    func testCountCrossesAYearEnd() {
        XCTAssertEqual(number(from: "2026-12-25", on: date(2027, 1, 6)), 13)
    }

    func testCountCrossesALeapDay() {
        XCTAssertEqual(number(from: "2028-02-28", on: date(2028, 3, 1)), 3)
    }

    func testCountIsRightAcrossTheClockChange() {
        // 2026-10-25: clocks go back in Berlin, a 25 hour day. Day 1 on the 24th, day 3 on the 26th.
        XCTAssertEqual(number(from: "2026-10-24", on: date(2026, 10, 26)), 3)
    }

    func testStartDayInTheFutureShowsDayOne() {
        XCTAssertEqual(number(from: "2026-12-20", on: date(2026, 12, 18)), 1)
    }

    func testTheCountFollowsThePhonesOwnTimeZone() {
        // The same instant: 18 Dec 23:30 in Berlin is already 19 Dec 09:30 in Sydney.
        let instant = date(2026, 12, 18, 23, zone: "Europe/Berlin").addingTimeInterval(1800)
        XCTAssertEqual(number(from: "2026-12-18", on: instant, zone: "Europe/Berlin"), 1)
        XCTAssertEqual(number(from: "2026-12-18", on: instant, zone: "Australia/Sydney"), 2)
    }

    func testRealDaysParse() {
        XCTAssertEqual(QuitDays.parse("2026-12-18"), QuitDays.Day(year: 2026, month: 12, day: 18))
        XCTAssertEqual(QuitDays.parse("2028-02-29"), QuitDays.Day(year: 2028, month: 2, day: 29))
    }

    func testNonsenseDoesNotParse() {
        XCTAssertNil(QuitDays.parse("2026-02-30"))
        XCTAssertNil(QuitDays.parse("2027-02-29"))
        XCTAssertNil(QuitDays.parse("2026-13-01"))
        XCTAssertNil(QuitDays.parse("12/18/2026"))
        XCTAssertNil(QuitDays.parse("2026-1-8"))
        XCTAssertNil(QuitDays.parse("2026-12-18T00:00:00Z"))
        XCTAssertNil(QuitDays.parse(""))
        XCTAssertNil(QuitDays.parse(nil))
    }

    func testMidnightIsTheStartOfTheNextLocalDay() {
        let berlin = calendar()
        let midnight = QuitDays.nextMidnight(after: date(2026, 12, 18, 15), calendar: berlin)
        XCTAssertEqual(midnight, berlin.date(from: DateComponents(year: 2026, month: 12, day: 19))!)
    }

    func testMidnightIsRightEvenWhenTheClocksChange() {
        let berlin = calendar()
        let dayStart = berlin.date(from: DateComponents(year: 2026, month: 10, day: 25))!
        let midnight = QuitDays.nextMidnight(after: date(2026, 10, 25, 12), calendar: berlin)
        XCTAssertEqual(midnight.timeIntervalSince(dayStart), 25 * 3600)
    }
}

/// Where the quit day is kept (QuitStartStore).
final class QuitStartStoreTests: XCTestCase {
    private var defaults: UserDefaults!

    override func setUp() {
        defaults = UserDefaults(suiteName: "quit-start-store-tests")!
        defaults.removePersistentDomain(forName: "quit-start-store-tests")
    }

    func testNothingKeptYetMeansNoStartDay() {
        XCTAssertNil(QuitStartStore(defaults: defaults).start)
    }

    func testAKeptDayIsReadBack() {
        QuitStartStore(defaults: defaults).save("2026-12-18")
        XCTAssertEqual(QuitStartStore(defaults: defaults).start, QuitDays.Day(year: 2026, month: 12, day: 18))
    }

    func testSavingNilClearsTheDay() {
        let store = QuitStartStore(defaults: defaults)
        store.save("2026-12-18")
        store.save(nil)
        XCTAssertNil(store.start)
    }

    func testSomethingKeptThatIsNotARealDayReadsAsNone() {
        defaults.set("2026-02-30", forKey: QuitStartStore.key)
        XCTAssertNil(QuitStartStore(defaults: defaults).start)
    }
}
