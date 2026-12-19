package com.tenkdaysclub.app;

import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

/**
 * The app's one screen: the live site in a WebView (Plans/app.md).
 *
 * THE SCREEN EDGES ARE KEPT HERE, NOT IN THE PAGES. The site asks to draw
 * under the clock and the gesture bar (`viewportFit: "cover"`, app/layout.tsx),
 * and the first emulator photos (2026-12-11) showed page titles under the clock
 * and buttons on the gesture bar. Rather than fix every page, the WebView is
 * placed between the bars: every page, today's and future ones, stays clear of
 * them, and the pages see zero insets. The bars are painted in the site's
 * background colour with light icons (they were dark on dark, so invisible).
 * The bottom also clears the keyboard, so a field being typed in stays in view.
 *
 * Needs `SystemBars.insetsHandling: "disable"` in capacitor.config.ts, so
 * Capacitor does not handle the same insets a second time.
 */
public class MainActivity extends BridgeActivity {

    /** The site's background, app/globals.css (`--background`). */
    private static final int SITE_BACKGROUND = 0xFF121212;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // The app's own native part: the running timer on the lock screen.
        registerPlugin(TimerNoticePlugin.class);
        registerPlugin(QuitWidgetPlugin.class);
        registerPlugin(AppLockPlugin.class);
        registerPlugin(BuzzPlugin.class);
        // Download buttons (Time Log export, calendar files) save to the phone.
        registerPlugin(FileSavePlugin.class);
        super.onCreate(savedInstanceState);
        // dark() = light icons, for a dark background.
        EdgeToEdge.enable(this, SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT));
        getWindow().getDecorView().setBackgroundColor(SITE_BACKGROUND);

        View webView = getBridge().getWebView();
        // The strips the WebView leaves free show its parent: paint it too, or
        // the theme's light window colour shows behind the clock.
        ((View) webView.getParent()).setBackgroundColor(SITE_BACKGROUND);
        ViewCompat.setOnApplyWindowInsetsListener(webView, (view, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets keyboard = insets.getInsets(WindowInsetsCompat.Type.ime());
            ViewGroup.MarginLayoutParams params = (ViewGroup.MarginLayoutParams) view.getLayoutParams();
            params.setMargins(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard.bottom));
            view.setLayoutParams(params);
            // Handled: the page inside sees no insets, so nothing is padded twice.
            return WindowInsetsCompat.CONSUMED;
        });
        openPageFromWidget(getIntent());
        // The phone's Back button: one step back in the site, and from the first page out of the app.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView page = getBridge() == null ? null : getBridge().getWebView();
                if (BackStep.goesBack(page != null && page.canGoBack(), page == null ? null : page.getUrl(), AppLockPlugin.isCovering())) {
                    page.goBack();
                } else {
                    // Leave the app but keep it alive (a running timer, the lock): what Android's own apps do.
                    moveTaskToBack(true);
                }
            }
        });
    }

    /**
     * THE LOGIN IS WRITTEN TO DISK WHEN THE APP LEAVES THE SCREEN.
     *
     * The login lives in the site's cookies, and the WebView writes new cookies
     * to disk only about every 30 seconds. An app closed sooner than that after
     * a login (or after the site renewed it) was opened again signed out: on the
     * emulator (2026-12-19) a cookie set just before Home and a kill was lost
     * every time, and kept every time with this flush. Android may end a
     * backgrounded app at any moment, so the write happens here, the last call
     * the app is sure to get. Proved by tests/app-emulator/app.spec.ts.
     */
    @Override
    public void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        openPageFromWidget(intent);
        openEmailLink(intent);
    }

    /** A tap on the home-screen widget names the page to open (QuitWidgetProvider); the extra is used once. */
    private void openPageFromWidget(Intent intent) {
        String path = intent == null ? null : intent.getStringExtra(QuitWidgetProvider.EXTRA_OPEN_PATH);
        // The activity is open to other apps: only the live quit page ("Tools for quitting") may be asked for.
        // Never /quit/nicotine or another old quit address: they answer "not found" since 17 Dec.
        if (!"/quit".equals(path)) return;
        intent.removeExtra(QuitWidgetProvider.EXTRA_OPEN_PATH);
        String site = getBridge().getServerUrl();
        if (site == null) return;
        getBridge().getWebView().loadUrl(site.replaceAll("/+$", "") + path);
    }

    /**
     * A LINK FROM AN EMAIL SHOWS IN THE APP (Plans/app.md step 8).
     *
     * Capacitor only passes an opened link to its App plugin; with `server.url`
     * set the WebView stays on the start page unless told. So: load the link in
     * the WebView, if AppLink says it is one of ours. Called from onNewIntent
     * above: on a cold start too (BridgeActivity.load() calls it with the first
     * intent) and when the app is already open (singleTask delivers the new one).
     */
    private void openEmailLink(Intent intent) {
        if (intent == null || !Intent.ACTION_VIEW.equals(intent.getAction()) || getBridge() == null) return;
        // Android re-delivers the first intent when it brings the app back from its history: a link
        // that was already used (they work once) would then show "expired".
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        String page = AppLink.pageFor(intent.getDataString(), getBridge().getServerUrl());
        if (page != null) getBridge().getWebView().loadUrl(page);
    }
}
