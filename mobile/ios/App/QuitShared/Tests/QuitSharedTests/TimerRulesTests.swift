import XCTest
@testable import QuitShared

/// The lock-screen timer's Stop link and its 8-hour rules (TimerRules): one clearly defined thing per test.
/// Android's twin of the Stop secret: mobile/android/.../StopToken.java.
final class TimerRulesTests: XCTestCase {
    private let start = Date(timeIntervalSince1970: 1_800_000_000)

    func testStopLinkHasOurNameAndTheSecret() throws {
        let url = try XCTUnwrap(TimerRules.stopURL(token: "abc-123"))
        XCTAssertEqual(url.absoluteString, "tenkdaysclub://stop-timer?token=abc-123")
    }

    func testTheSecretComesBackOutOfTheLink() throws {
        let url = try XCTUnwrap(TimerRules.stopURL(token: TimerRules.newToken()))
        XCTAssertNotNil(TimerRules.stopToken(in: url))
    }

    func testNoLinkWithoutASecret() {
        XCTAssertNil(TimerRules.stopURL(token: ""))
    }

    func testTheQuitPageLinkIsNotAStopLink() throws {
        XCTAssertNil(TimerRules.stopToken(in: try XCTUnwrap(URL(string: "tenkdaysclub://quit"))))
    }

    func testAStopLinkWithoutASecretGivesNone() throws {
        XCTAssertNil(TimerRules.stopToken(in: try XCTUnwrap(URL(string: "tenkdaysclub://stop-timer"))))
        XCTAssertNil(TimerRules.stopToken(in: try XCTUnwrap(URL(string: "tenkdaysclub://stop-timer?token="))))
    }

    func testAnotherNameIsNotAStopLink() throws {
        XCTAssertNil(TimerRules.stopToken(in: try XCTUnwrap(URL(string: "https://stop-timer/?token=abc"))))
    }

    func testTheRunningActivitysSecretIsAccepted() {
        XCTAssertTrue(TimerRules.accepts("right", among: ["other", "right"]))
    }

    func testAnotherSecretIsRefused() {
        XCTAssertFalse(TimerRules.accepts("guess", among: ["right"]))
    }

    func testAnEmptySecretIsNeverAccepted() {
        XCTAssertFalse(TimerRules.accepts("", among: [""]))
    }

    func testNothingRunningAcceptsNothing() {
        XCTAssertFalse(TimerRules.accepts("right", among: []))
    }

    func testTwoSecretsDiffer() {
        XCTAssertNotEqual(TimerRules.newToken(), TimerRules.newToken())
    }

    func testAFreshActivityIsKept() {
        XCTAssertFalse(TimerRules.needsRenewal(requestedAt: start, now: start.addingTimeInterval(3_600)))
    }

    func testAnActivityOlderThanSevenHoursIsReplaced() {
        XCTAssertTrue(TimerRules.needsRenewal(requestedAt: start, now: start.addingTimeInterval(7 * 3_600)))
    }

    func testAnActivityStartedInTheFutureIsReplaced() {
        XCTAssertTrue(TimerRules.needsRenewal(requestedAt: start, now: start.addingTimeInterval(-60)))
    }

    func testTheClockGoesStaleTenMinutesBeforeThePhonesEightHourEnd() {
        let stale = TimerRules.staleDate(requestedAt: start)
        XCTAssertEqual(stale.timeIntervalSince(start), 8 * 3_600 - 10 * 60)
    }

    func testReplacingComesBeforeGoingStale() {
        XCTAssertLessThan(TimerRules.renewAfter, TimerRules.staleAfter)
    }
}
