package com.tenkdaysclub.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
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
 */
@CapacitorPlugin(
    name = "TimerNotice",
    permissions = { @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS }) }
)
public class TimerNoticePlugin extends Plugin {

    private static final String CHANNEL = "running-timer";
    private static final int NOTICE_ID = 4210;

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

        NotificationCompat.Builder lockScreen = baseNotice(context, startedAt).setContentTitle("Timer running");
        NotificationCompat.Builder notice = baseNotice(context, startedAt)
            .setContentTitle(title)
            .setContentText("Time Log")
            .setContentIntent(tap)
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
