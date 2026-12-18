package com.tenkdaysclub.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Map;

/**
 * BUILDS THE NOTIFICATION WHEN A MESSAGE ARRIVES, with the app closed or not
 * (Plans/app.md, step 6). The site's server sends a data-only message
 * (src/notifications/fcmSender.ts): title, body, the page to open, a tag, and
 * whether it is silent. Building it here, rather than letting Firebase show it,
 * gives the same behaviour as the browser's worker:
 *   - one tag per kind, so a new reminder replaces the last on screen;
 *   - the lock screen shows a private version ("10K Days Club", no text), since a
 *     reminder can name something personal;
 *   - a tap opens the page inside the app (AppPushPlugin.openTapped).
 * Action buttons ("Same as before", "Mute 1 h") are not built yet: the tap opens
 * the page, where the same choices are.
 *
 * A NEW TOKEN is not sent from here: the service has no login. The page registers
 * the current token every time the app opens, and a replaced token moves its row.
 */
public class AppPushService extends FirebaseMessagingService {

    private static final String LOUD = "reminders";
    private static final String QUIET = "reminders-quiet";
    private static final int NOTICE_ID = 4300;

    @Override
    public void onMessageReceived(RemoteMessage message) {
        show(getApplicationContext(), message.getData());
    }

    /** Builds and posts the notification for one message's data. Static so a test can call it without Firebase. */
    static void show(Context context, Map<String, String> data) {
        String title = data.get("title");
        String body = data.get("body");
        if (title == null || body == null) return;
        boolean silent = "1".equals(data.get("silent"));
        boolean renotify = !"0".equals(data.get("renotify"));
        String tag = data.get("tag") == null ? "reminder" : data.get("tag");
        makeChannels(context);

        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (data.get("url") != null) open.putExtra(AppPushPlugin.TAP_URL, data.get("url"));
        // A request code per tag, so two kinds' taps do not share (and overwrite) one intent.
        PendingIntent tap = PendingIntent.getActivity(
            context,
            tag.hashCode(),
            open,
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT
        );

        NotificationCompat.Builder lockScreen = new NotificationCompat.Builder(context, silent ? QUIET : LOUD)
            .setSmallIcon(R.drawable.ic_stat_bell)
            .setContentTitle(context.getString(R.string.app_name));
        NotificationCompat.Builder notice = new NotificationCompat.Builder(context, silent ? QUIET : LOUD)
            .setSmallIcon(R.drawable.ic_stat_bell)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(tap)
            .setAutoCancel(true)
            .setOnlyAlertOnce(!renotify)
            .setPriority(silent ? NotificationCompat.PRIORITY_LOW : NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setPublicVersion(lockScreen.build());
        try {
            NotificationManagerCompat.from(context).notify(tag, NOTICE_ID, notice.build());
        } catch (SecurityException e) {
            // Notifications switched off in Android's settings since the person agreed: nothing to show.
        }
    }

    private static void makeChannels(Context context) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        NotificationChannel loud = new NotificationChannel(LOUD, "Reminders", NotificationManager.IMPORTANCE_HIGH);
        loud.setDescription("Reminders and pings from 10K Days Club.");
        NotificationChannel quiet = new NotificationChannel(QUIET, "Quiet reminders", NotificationManager.IMPORTANCE_LOW);
        quiet.setDescription("Reminders without sound.");
        manager.createNotificationChannel(loud);
        manager.createNotificationChannel(quiet);
    }
}
