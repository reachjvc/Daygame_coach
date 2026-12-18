package com.tenkdaysclub.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.time.ZoneId;

/**
 * THE "DAYS SINCE QUITTING" WIDGET ON THE HOME SCREEN (Plans/app.md, step 8).
 *
 * Counts the days by itself, offline, from the quit day the site handed over
 * (QuitWidgetPlugin). It is seen by other people, so it shows no addiction
 * name: only "Day 12" (or "Quit date not set") and the app's own name.
 *
 * Rolls over at the phone's local midnight: an alarm is set for the next
 * midnight on every update, and the phone's own "date changed", "time set" and
 * "time zone changed" broadcasts redraw it too. The alarm is the inexact kind
 * (no special permission), so after a deep sleep it may fire a few minutes late;
 * the 30-minute refresh in quit_widget_info.xml is the backstop.
 *
 * A tap opens the app on the quit page (the quit tools when no date is set).
 */
public class QuitWidgetProvider extends AppWidgetProvider {

    private static final String PREFS = "quit_widget";
    private static final String KEY_START = "start";
    private static final String ACTION_MIDNIGHT = "com.tenkdaysclub.app.QUIT_WIDGET_MIDNIGHT";
    /** The page the widget opens (the app reads it in MainActivity). */
    static final String EXTRA_OPEN_PATH = "open_path";
    private static final String OPEN_PATH = "/quit";

    /** Keeps the quit day on the phone (null: none) and redraws every widget. */
    static void saveStart(Context context, String start) {
        SharedPreferences.Editor editor = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
        if (start == null) editor.remove(KEY_START);
        else editor.putString(KEY_START, start);
        editor.apply();
        refreshAll(context);
    }

    static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, QuitWidgetProvider.class));
        for (int id : ids) manager.updateAppWidget(id, views(context));
        if (ids.length > 0) scheduleMidnight(context);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) manager.updateAppWidget(id, views(context));
        scheduleMidnight(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent.getAction();
        if (ACTION_MIDNIGHT.equals(action)
            || Intent.ACTION_DATE_CHANGED.equals(action)
            || Intent.ACTION_TIME_CHANGED.equals(action)
            || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
            refreshAll(context);
        }
    }

    @Override
    public void onDisabled(Context context) {
        // The last widget was removed: no more midnight alarm.
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (alarms != null) alarms.cancel(midnightIntent(context));
    }

    private static RemoteViews views(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.quit_widget);
        String stored = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_START, null);
        LocalDate start = QuitDays.parse(stored);
        if (start == null) {
            views.setViewVisibility(R.id.widget_count_group, android.view.View.GONE);
            views.setViewVisibility(R.id.widget_empty_group, android.view.View.VISIBLE);
        } else {
            long day = QuitDays.dayNumber(start, LocalDate.now(ZoneId.systemDefault()));
            views.setViewVisibility(R.id.widget_count_group, android.view.View.VISIBLE);
            views.setViewVisibility(R.id.widget_empty_group, android.view.View.GONE);
            views.setTextViewText(R.id.widget_count, String.valueOf(day));
            // The words are read aloud as one: "Day 12".
            views.setContentDescription(R.id.widget_root, context.getString(R.string.widget_day_description, day));
        }
        Intent open = new Intent(context, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(EXTRA_OPEN_PATH, OPEN_PATH);
        PendingIntent tap = PendingIntent.getActivity(context, 4220, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        views.setOnClickPendingIntent(R.id.widget_root, tap);
        return views;
    }

    private static PendingIntent midnightIntent(Context context) {
        Intent intent = new Intent(context, QuitWidgetProvider.class).setAction(ACTION_MIDNIGHT);
        return PendingIntent.getBroadcast(context, 4221, intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static void scheduleMidnight(Context context) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (alarms == null) return;
        // One second past midnight, so the new day is certainly the new day.
        long at = QuitDays.nextMidnightMillis(LocalDate.now(ZoneId.systemDefault()), ZoneId.systemDefault()) + 1000;
        // Inexact (needs no permission) but also fires while the phone dozes.
        alarms.setAndAllowWhileIdle(AlarmManager.RTC, at, midnightIntent(context));
    }
}
