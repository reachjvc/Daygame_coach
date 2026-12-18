package com.tenkdaysclub.app;

import android.Manifest;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.webkit.WebView;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;

/**
 * NOTIFICATIONS WHEN THE APP IS CLOSED, the page's side (Plans/app.md, step 6).
 *
 * Android's web view has no browser notifications, so the site reaches the phone
 * through Firebase Cloud Messaging: this part hands the page the phone's Firebase
 * token (src/native/appPush.ts), and the site's server sends to it. The
 * notification itself is built by AppPushService when a message arrives, with the
 * app closed or not.
 *
 * WORKS WITHOUT THE OWNER'S FIREBASE FILE. Until the app is built with
 * google-services.json, Firebase never starts: status() says configured=false and
 * the page offers no switch, exactly as before. Nothing here touches Firebase
 * before it has checked that it exists, since asking an unstarted Firebase for a
 * token would crash the app.
 *
 * ANDROID 13+ asks for the notification permission once, from register(), which
 * the page calls only from the person's tap on "Turn on" (the same moment the
 * website asks today).
 *
 * A TAP ON A NOTIFICATION opens its page inside the app (`url` in the message, a
 * path on our own site only; see openTapped).
 */
@CapacitorPlugin(
    name = "AppPush",
    permissions = { @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS }) }
)
public class AppPushPlugin extends Plugin {

    /** The intent extra AppPushService puts on a notification's tap. */
    static final String TAP_URL = "tenkdays.pushUrl";

    /** True once the app was built with google-services.json: Firebase has started itself. */
    private boolean configured() {
        try {
            return !FirebaseApp.getApps(getContext()).isEmpty();
        } catch (Throwable e) {
            return false;
        }
    }

    private String permission() {
        if (Build.VERSION.SDK_INT >= 33) {
            PermissionState state = getPermissionState("notifications");
            if (state == PermissionState.GRANTED) return "granted";
            // "prompt with rationale" is a refusal Android lets the person reconsider: still "can ask".
            return state == PermissionState.DENIED ? "denied" : "prompt";
        }
        // Before Android 13 nothing is asked; the person may still have switched the app's notifications off.
        return NotificationManagerCompat.from(getContext()).areNotificationsEnabled() ? "granted" : "denied";
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject out = new JSObject();
        out.put("configured", configured());
        out.put("permission", permission());
        call.resolve(out);
    }

    @PluginMethod
    public void register(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "afterPermission");
            return;
        }
        answerWithToken(call);
    }

    @PermissionCallback
    private void afterPermission(PluginCall call) {
        answerWithToken(call);
    }

    private void answerWithToken(PluginCall call) {
        JSObject out = new JSObject();
        String permission = permission();
        out.put("permission", permission);
        if (!permission.equals("granted") || !configured()) {
            call.resolve(out);
            return;
        }
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener(task -> {
            if (task.isSuccessful() && task.getResult() != null) out.put("token", task.getResult());
            call.resolve(out);
        });
    }

    @PluginMethod
    public void forget(PluginCall call) {
        if (!configured()) {
            call.resolve();
            return;
        }
        FirebaseMessaging.getInstance().deleteToken().addOnCompleteListener(task -> call.resolve());
    }

    // A tap with the app closed: the intent that started it.
    @Override
    public void load() {
        openTapped(getActivity() == null ? null : getActivity().getIntent());
    }

    // A tap with the app already running (launchMode singleTask).
    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        openTapped(intent);
    }

    /**
     * Opens the page a tapped notification names. Only a path on our own site is
     * followed ("/audit", never "//elsewhere.example" or a full address), so a
     * message can never send the app to another website.
     */
    private void openTapped(Intent intent) {
        if (intent == null) return;
        String path = intent.getStringExtra(TAP_URL);
        intent.removeExtra(TAP_URL);
        if (path == null || !path.startsWith("/") || path.startsWith("//") || path.contains("\\")) return;
        WebView webView = getBridge() == null ? null : getBridge().getWebView();
        String base = getBridge() == null ? null : getBridge().getServerUrl();
        if (webView == null || base == null) return;
        Uri site = Uri.parse(base);
        String target = site.getScheme() + "://" + site.getAuthority() + path;
        // After the first page's own load has been started, so this one wins.
        webView.post(() -> webView.loadUrl(target));
    }
}
