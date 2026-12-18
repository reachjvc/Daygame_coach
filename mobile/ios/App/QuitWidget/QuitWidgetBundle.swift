import SwiftUI
import WidgetKit

/// THE APP'S WIDGET PART: the home-screen day count and the running-timer Live Activity.
@main
struct QuitWidgetBundle: WidgetBundle {
    @WidgetBundleBuilder
    var body: some Widget {
        QuitDayWidget()
        if #available(iOS 16.2, *) {
            TimerLiveActivity()
        }
    }
}
