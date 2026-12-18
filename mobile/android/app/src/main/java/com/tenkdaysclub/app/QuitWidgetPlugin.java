package com.tenkdaysclub.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * THE QUIT DAY, HANDED TO THE HOME-SCREEN WIDGET (Plans/app.md, step 8).
 *
 * The site (public/app-widget.js) calls setStart() with the day the user
 * started quitting ("YYYY-MM-DD"), or null when there is none (never set, or
 * logged out). The day is kept on the phone and the widget counts from it by
 * itself, offline (QuitWidgetProvider).
 */
@CapacitorPlugin(name = "QuitWidget")
public class QuitWidgetPlugin extends Plugin {

    /** Opening the app redraws the widget, so a day change the phone missed while asleep shows at once. */
    @Override
    public void load() {
        QuitWidgetProvider.refreshAll(getContext());
    }

    @PluginMethod
    public void setStart(PluginCall call) {
        JSObject data = call.getData();
        String start = data.isNull("start") ? null : data.optString("start", null);
        if (start != null && QuitDays.parse(start) == null) {
            call.reject("start must be a day like 2026-12-18, or null");
            return;
        }
        QuitWidgetProvider.saveStart(getContext(), start);
        call.resolve();
    }
}
