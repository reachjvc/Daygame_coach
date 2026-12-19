package com.tenkdaysclub.app;

/**
 * WHAT THE PHONE'S BACK BUTTON DOES IN THE APP, with no Android in it so a plain
 * test can check it (BackStepTest). Found on the emulator 2026-12-19: on Home
 * the Back button did nothing at all, so the app could not be left that way.
 *
 * One step back in the site when there is one, except on Home: Home is the
 * app's first screen (the tab bar's Home), so Back there leaves the app, as on
 * any Android app with tabs, and never walks back through the login or sign-up
 * page the person came from. Never behind the app-lock cover
 * (that would move the page hidden under it), and never on the no-internet
 * page (its "back" is the page that just failed, which would only show the same
 * screen again). Otherwise the app leaves, as every Android app does.
 */
final class BackStep {
    /** The no-internet page's address (mobile/www/offline.html; Capacitor serves it from here). */
    static final String OFFLINE_PAGE = "/offline.html";

    /** Home's address (src/shared/routes.ts, ROUTES.dashboard). */
    static final String HOME_PAGE = "/dashboard";

    private BackStep() {}

    static boolean goesBack(boolean pageCanGoBack, String pageUrl, boolean lockCoverShowing) {
        if (!pageCanGoBack || lockCoverShowing) return false;
        if (pageUrl == null) return true;
        return !pageUrl.contains(OFFLINE_PAGE) && !isHome(pageUrl);
    }

    /** Is this the Home page, whatever follows its path (a query or a #)? */
    private static boolean isHome(String pageUrl) {
        int start = pageUrl.indexOf("://");
        int path = pageUrl.indexOf('/', start < 0 ? 0 : start + 3);
        if (path < 0) return false;
        String rest = pageUrl.substring(path);
        return rest.equals(HOME_PAGE) || rest.startsWith(HOME_PAGE + "?") || rest.startsWith(HOME_PAGE + "#");
    }
}
