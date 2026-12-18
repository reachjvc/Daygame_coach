package com.tenkdaysclub.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * THE RUNNING TIMER ON THE LOCK SCREEN (Plans/app.md, step 7). His ask: a timer
 * that keeps counting "with the screen dark or the phone in a pocket".
 *
 * While a Time Log timer runs, the site (src/native/AppTimerNotice.tsx) calls
 * show(); this posts one silent, ongoing notification whose clock the phone
 * itself counts from the timer's start, so it stays right with the app closed.
 * hide() removes it. On the lock screen it says only "Timer running" and the
 * clock: the timer's name can be private, so it shows only once unlocked.
 *
 * ITS STOP BUTTON. Stop opens the app (an Android "activity" button: it works
 * with the app in the background, swiped away or the phone locked, which asks
 * for the unlock first) and hands the page the tap through takeStopRequest().
 * The page then stops the timer on the account with the same request the web
 * notification's Stop sends (/api/timetrack/stop, src/native/AppTimerNotice.tsx).
 * Nothing here talks to the account. The notice goes away when the page, having
 * stopped the timer, calls hide(); if the stop could not be sent, it stays,
 * because the timer is still running.
 */
@CapacitorPlugin(
    name = "TimerNotice",
    permissions = { @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS }) }
)
public class TimerNoticePlugin extends Plugin {

    private static final String CHANNEL = "running-timer";
    private static final int NOTICE_ID = 4210;
    static final String ACTION_STOP = "com.tenkdaysclub.app.STOP_TIMER";
    /** The Stop button's secret (StopToken.java): kept in private storage, because the notice outlives the app's process. */
    private static final String EXTRA_TOKEN = "stopToken";
    private static final String PREFS = "timer-notice";

    /** When Stop was tapped (phone clock, ms); 0 = no tap waiting. Static: it must outlive the page. */
    private static volatile long stopTappedAt = 0;

    @Override
    public void load() {
        // The app was closed and Stop started it: the tap is in the intent that opened the app.
        takeStopFrom(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        // The app was alive: nudge the page, which would otherwise find the tap on its next check.
        if (takeStopFrom(intent)) notifyListeners("stopRequested", new JSObject());
    }

    private boolean takeStopFrom(Intent intent) {
        if (intent == null || !ACTION_STOP.equals(intent.getAction())) return false;
        // Any app can start this open activity with this action. Only the Stop button itself carries the secret.
        String expected = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(EXTRA_TOKEN, null);
        String given = intent.getStringExtra(EXTRA_TOKEN);
        intent.removeExtra(EXTRA_TOKEN);
        if (!StopToken.matches(expected, given)) {
            intent.setAction(Intent.ACTION_MAIN);
            return false;
        }
        // An intent kept for later is spent: reopening from the recent apps list, or restoring the app, must not stop a newer timer.
        intent.setAction(Intent.ACTION_MAIN);
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return false;
        stopTappedAt = System.currentTimeMillis();
        return true;
    }

    /** The page asks once per check: was Stop tapped? Answers the tap time (ms) once, then forgets it. */
    @PluginMethod
    public void takeStopRequest(PluginCall call) {
        JSObject result = new JSObject();
        long tapped = stopTappedAt;
        stopTappedAt = 0;
        if (tapped != 0) result.put("tappedAt", tapped);
        call.resolve(result);
    }

    @PluginMethod
    public void show(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "afterPermission");
            return;
        }
        post(call);
    }

    @PermissionCallback
    private void afterPermission(PluginCall call) {
        if (getPermissionState("notifications") == PermissionState.GRANTED) post(call);
        else call.reject("notifications not allowed");
    }

    @PluginMethod
    public void hide(PluginCall call) {
        NotificationManagerCompat.from(getContext()).cancel(NOTICE_ID);
        // No Stop button exists any more: nothing may match.
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove(EXTRA_TOKEN).apply();
        call.resolve();
    }

    private void post(PluginCall call) {
        // A whole number of milliseconds arrives as a long; getDouble() returns null for it (emulator, 2026-12-11).
        if (!call.getData().has("startedAt")) {
            call.reject("startedAt missing");
            return;
        }
        long startedAt = call.getData().optLong("startedAt");
        String title = call.getString("title", "Timer running");
        Context context = getContext();
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "Running timer", NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("Shows the Time Log's running timer, on the lock screen too.");
            channel.setShowBadge(false);
            context.getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap = PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        // A new secret each time the notice is posted; the button below is the only holder of it.
        String token = StopToken.create();
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(EXTRA_TOKEN, token).apply();
        Intent stop = new Intent(context, MainActivity.class)
            .setAction(ACTION_STOP)
            .putExtra(EXTRA_TOKEN, token)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent stopTap = PendingIntent.getActivity(context, 1, stop, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        NotificationCompat.Builder lockScreen = baseNotice(context, startedAt).setContentTitle("Timer running").addAction(0, "Stop", stopTap);
        NotificationCompat.Builder notice = baseNotice(context, startedAt)
            .setContentTitle(title)
            .setContentText("Time Log")
            .setContentIntent(tap)
            .addAction(0, "Stop", stopTap)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setPublicVersion(lockScreen.build());
        try {
            NotificationManagerCompat.from(context).notify(NOTICE_ID, notice.build());
            call.resolve();
        } catch (SecurityException e) {
            call.reject("notifications not allowed");
        }
    }

    private NotificationCompat.Builder baseNotice(Context context, long startedAt) {
        return new NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_timer)
            .setWhen(startedAt)
            .setShowWhen(true)
            .setUsesChronometer(true)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH);
    }
}
