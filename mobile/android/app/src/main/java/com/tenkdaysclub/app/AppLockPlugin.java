package com.tenkdaysclub.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * THE APP LOCK (Plans/app.md, step 8). The app holds addiction, health and
 * sex-life data, so the user can ask for the phone's own unlock (fingerprint,
 * face, or PIN / pattern as the fallback) every time the app opens.
 *
 * WHY HERE AND NOT IN THE PAGE. The lock must hold before the site has loaded,
 * and a page can never be trusted to hide itself. So the app keeps the state
 * and draws the lock itself: a solid cover over the whole screen, put up
 * before the first page shows. The page only asks three things (status,
 * enable, disable) and can never unlock.
 *
 * WHEN IT LOCKS. Off by default. When on: whenever the app starts, and when
 * it comes back after being away for AWAY_MS. One minute: long enough that a
 * quick look at a message and back does not nag, short enough that a phone
 * picked up from a table is locked. (A stopped app is locked again at once:
 * "away" is counted from the moment the app left the screen.)
 *
 * THE RECENT-APPS PREVIEW. While the lock is on, the phone is told not to take
 * a picture of the app for the recent-apps list (Android 13+), or to treat the
 * window as secure (older phones: that also blocks screenshots). The cover is
 * also put up the moment the app leaves the front.
 *
 * NEVER LOCKED OUT. If the phone's own lock is removed later, the app cannot
 * ask for it, so it does not lock (the phone is open to anyone anyway). The
 * setting is kept and works again once the phone has a lock. Turning the lock
 * on asks for the unlock once, so a user cannot lock himself out; turning it
 * off asks too, so someone holding an unlocked phone cannot switch it off.
 */
@CapacitorPlugin(name = "AppLock")
public class AppLockPlugin extends Plugin {

    private static final String PREFS = "app_lock";
    private static final String KEY_ON = "on";
    /** How long the app may be away before it asks again. */
    static final long AWAY_MS = 60_000L;
    private static final int ALLOWED =
        BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL;
    private static final int SITE_BACKGROUND = 0xFF121212;

    private FrameLayout cover;
    /** Is the cover up right now? MainActivity's Back button reads it (BackStep). */
    private static volatile boolean covering = false;

    static boolean isCovering() {
        return covering;
    }
    private boolean locked = false;
    private boolean asking = false;
    /** When the app left the screen (elapsed-realtime ms), or -1 while it is in front. */
    private long leftAt = -1;

    // ---- the page's three questions -----------------------------------------------------------

    /** { available, reason: "ok" | "no-lock" | "unsupported", enabled } */
    @PluginMethod
    public void status(PluginCall call) {
        JSObject out = new JSObject();
        String reason = reason();
        out.put("available", reason.equals("ok"));
        out.put("reason", reason);
        out.put("enabled", isOn());
        call.resolve(out);
    }

    /**
     * Turns the lock on after one unlock. A "no" (cancelled, no phone lock) is
     * an answer, not an error: it resolves with enabled=false, so the page
     * shows the switch as it really is and no error is logged.
     */
    @PluginMethod
    public void enable(PluginCall call) {
        if (!reason().equals("ok")) {
            call.resolve(state(false));
            return;
        }
        ask("Turn on app lock", error -> {
            if (error == null) {
                prefs().edit().putBoolean(KEY_ON, true).apply();
                guardRecents(true);
                call.resolve(state(true));
            } else {
                call.resolve(state(false));
            }
        });
    }

    /** Turns the lock off after one unlock; a cancelled unlock leaves it on (enabled=true). */
    @PluginMethod
    public void disable(PluginCall call) {
        Runnable off = () -> {
            prefs().edit().putBoolean(KEY_ON, false).apply();
            guardRecents(false);
            call.resolve(state(false));
        };
        if (!reason().equals("ok")) {
            // No phone lock to ask for (it was removed): nothing can be asked, so let it go.
            off.run();
            return;
        }
        ask("Turn off app lock", error -> {
            if (error == null) off.run();
            else call.resolve(state(true));
        });
    }

    private static JSObject state(boolean enabled) {
        JSObject out = new JSObject();
        out.put("enabled", enabled);
        return out;
    }

    // ---- the app's own life ------------------------------------------------------------------

    @Override
    public void load() {
        if (isOn()) {
            // A cold start: locked before the first page shows.
            locked = true;
            onUi(() -> {
                guardRecents(true);
                showCover();
            });
        }
    }

    @Override
    protected void handleOnPause() {
        // Up before the system takes the recent-apps picture.
        if (isOn() && canAsk()) onUi(this::showCover);
    }

    @Override
    protected void handleOnStop() {
        if (leftAt < 0) leftAt = SystemClock.elapsedRealtime();
    }

    @Override
    protected void handleOnResume() {
        if (!isOn() || !canAsk()) {
            locked = false;
            leftAt = -1;
            onUi(this::hideCover);
            return;
        }
        if (!locked && leftAt >= 0 && SystemClock.elapsedRealtime() - leftAt >= AWAY_MS) locked = true;
        leftAt = -1;
        if (locked) {
            onUi(() -> {
                showCover();
                unlock();
            });
        } else {
            onUi(this::hideCover);
        }
    }

    // ---- the cover ---------------------------------------------------------------------------

    @Override
    protected void handleOnDestroy() {
        // The cover belonged to the activity that is going: a new one starts uncovered until the lock asks again.
        covering = false;
        cover = null;
        super.handleOnDestroy();
    }

    private void showCover() {
        FragmentActivity activity = getActivity();
        if (activity == null) return;
        if (cover == null) cover = buildCover(activity);
        if (cover.getParent() == null) {
            ViewGroup content = activity.findViewById(android.R.id.content);
            content.addView(cover, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        }
        cover.bringToFront();
        covering = true;
        // Screen readers must not read the page that is hidden behind the cover.
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        }
    }

    private void hideCover() {
        covering = false;
        if (cover != null && cover.getParent() != null) ((ViewGroup) cover.getParent()).removeView(cover);
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
        }
    }

    private FrameLayout buildCover(Context context) {
        FrameLayout root = new FrameLayout(context);
        root.setBackgroundColor(SITE_BACKGROUND);
        // Solid and clickable: nothing underneath can be touched.
        root.setClickable(true);
        root.setFocusable(true);

        LinearLayout column = new LinearLayout(context);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setGravity(Gravity.CENTER_HORIZONTAL);
        FrameLayout.LayoutParams columnParams =
            new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER);
        root.addView(column, columnParams);

        TextView name = new TextView(context);
        name.setText(context.getString(R.string.app_name));
        name.setTextColor(Color.WHITE);
        name.setTextSize(22);
        column.addView(name);

        TextView hint = new TextView(context);
        hint.setText("Locked");
        hint.setTextColor(0xFFA0A0A0);
        hint.setTextSize(16);
        hint.setPadding(0, 12, 0, 36);
        hint.setGravity(Gravity.CENTER_HORIZONTAL);
        column.addView(hint);

        Button button = new Button(context);
        button.setText("Unlock");
        // The site's orange (--primary) with dark text, like its own buttons.
        button.setBackgroundColor(0xFFFF6B35);
        button.setTextColor(SITE_BACKGROUND);
        button.setOnClickListener(v -> unlock());
        column.addView(button);
        return root;
    }

    // ---- asking the phone --------------------------------------------------------------------

    private void unlock() {
        if (asking || !locked) return;
        ask("Unlock", result -> {
            if (result == null) {
                locked = false;
                leftAt = -1;
                hideCover();
            }
            // Cancelled or failed: stay locked; the Unlock button asks again.
        });
    }

    /** Receives null when the user passed, else a short reason. */
    private interface Answer {
        void done(String error);
    }

    private void ask(String title, Answer answer) {
        onUi(() -> {
            FragmentActivity activity = getActivity();
            if (activity == null || asking) {
                answer.done("busy");
                return;
            }
            asking = true;
            BiometricPrompt.AuthenticationCallback callback = new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                    asking = false;
                    answer.done(null);
                }

                @Override
                public void onAuthenticationError(int code, @NonNull CharSequence message) {
                    asking = false;
                    answer.done("cancelled");
                }
            };
            BiometricPrompt prompt = new BiometricPrompt(activity, ContextCompat.getMainExecutor(activity), callback);
            BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                .setTitle(title)
                .setSubtitle(activity.getString(R.string.app_name))
                .setAllowedAuthenticators(ALLOWED)
                .build();
            prompt.authenticate(info);
        });
    }

    // ---- small helpers -----------------------------------------------------------------------

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private boolean isOn() {
        return prefs().getBoolean(KEY_ON, false);
    }

    private String reason() {
        int result = BiometricManager.from(getContext()).canAuthenticate(ALLOWED);
        if (result == BiometricManager.BIOMETRIC_SUCCESS) return "ok";
        if (result == BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED) return "no-lock";
        return "unsupported";
    }

    private boolean canAsk() {
        return reason().equals("ok");
    }

    /** No picture of the app in the recent-apps list while the lock is on. */
    private void guardRecents(boolean on) {
        FragmentActivity activity = getActivity();
        if (activity == null) return;
        onUi(() -> {
            if (Build.VERSION.SDK_INT >= 33) {
                activity.setRecentsScreenshotEnabled(!on);
            } else if (on) {
                activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            } else {
                activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            }
        });
    }

    private void onUi(Runnable work) {
        FragmentActivity activity = getActivity();
        if (activity != null) activity.runOnUiThread(work);
    }
}
