import XCTest
import SwiftUI
@testable import QuitShared

#if canImport(AppKit)
import AppKit

/// Draws the widget and the lock-screen timer to PNG pictures, so the faces can be looked at
/// without a phone (the workflow keeps them). Not a check of looks: it only checks that a picture comes out.
/// Where they are written: the folder named in QUIT_PICTURES, else the temporary folder.
@MainActor
final class QuitViewsPictureTests: XCTestCase {
    private func draw(_ view: some View, _ name: String, width: CGFloat, height: CGFloat) throws {
        let framed = view
            .frame(width: width, height: height)
            .background(RoundedRectangle(cornerRadius: 22).fill(QuitColors.card))
            .overlay(RoundedRectangle(cornerRadius: 22).stroke(QuitColors.border, lineWidth: 1))
            .padding(16)
            .background(Color.black)
        let renderer = ImageRenderer(content: framed)
        renderer.scale = 3
        let image = try XCTUnwrap(renderer.nsImage, "no picture came out for \(name)")
        let tiff = try XCTUnwrap(image.tiffRepresentation)
        let png = try XCTUnwrap(NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:]))
        let folder = URL(fileURLWithPath: ProcessInfo.processInfo.environment["QUIT_PICTURES"] ?? NSTemporaryDirectory())
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        try png.write(to: folder.appendingPathComponent("\(name).png"))
        XCTAssertGreaterThan(png.count, 1000)
    }

    func testWidgetWithADayDraws() throws { try draw(QuitDayView(day: 12), "widget-day-12", width: 158, height: 158) }
    func testWidgetWithoutADateDraws() throws { try draw(QuitDayView(day: nil), "widget-no-date", width: 158, height: 158) }
    func testWidgetWithAFourDigitDayDraws() throws { try draw(QuitDayView(day: 1234), "widget-day-1234", width: 158, height: 158) }
    func testLockScreenTimerDraws() throws {
        try draw(TimerLockScreenView(startedAt: Date().addingTimeInterval(-4_325)), "live-activity-lock-screen", width: 360, height: 76)
    }
    func testLockScreenTimerWithStopButtonDraws() throws {
        let stop = try XCTUnwrap(TimerRules.stopURL(token: "x"))
        try draw(TimerLockScreenView(startedAt: Date().addingTimeInterval(-4_325), stopURL: stop), "live-activity-lock-screen-stop", width: 360, height: 118)
    }
    func testStaleLockScreenTimerDraws() throws {
        let stop = try XCTUnwrap(TimerRules.stopURL(token: "x"))
        try draw(TimerLockScreenView(startedAt: Date().addingTimeInterval(-28_000), stopURL: stop, isStale: true), "live-activity-lock-screen-stale", width: 360, height: 76)
    }
}
#endif
