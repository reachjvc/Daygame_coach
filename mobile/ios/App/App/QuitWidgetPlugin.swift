import Foundation
import Capacitor
import WidgetKit

/// THE QUIT DAY, HANDED TO THE HOME-SCREEN WIDGET (Plans/app.md, step 8).
///
/// The iPhone twin of QuitWidgetPlugin.java: the site (public/app-widget.js)
/// calls setStart() with the day the user started quitting ("YYYY-MM-DD"), or
/// null when there is none (never set, or logged out). The day is kept in the
/// App Group's shared storage and the widget counts from it by itself, offline.
@objc(QuitWidgetPlugin)
public class QuitWidgetPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "QuitWidgetPlugin"
    public let jsName = "QuitWidget"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setStart", returnType: CAPPluginReturnPromise)
    ]

    /// Opening the app redraws the widget, so a day change the phone missed while asleep shows at once.
    @objc override public func load() {
        WidgetCenter.shared.reloadAllTimelines()
    }

    @objc func setStart(_ call: CAPPluginCall) {
        var start: String?
        switch call.options["start"] {
        case nil, is NSNull:
            start = nil
        case let text as String:
            guard QuitDays.parse(text) != nil else { return call.reject("start must be a day like 2026-12-18, or null") }
            start = text
        default:
            return call.reject("start must be a day like 2026-12-18, or null")
        }
        QuitStartStore().save(start)
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }
}
