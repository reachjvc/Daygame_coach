package com.tenkdaysclub.app;

import java.net.URI;
import java.util.Arrays;
import java.util.List;

/**
 * WHICH OPENED LINKS THE APP SHOWS (Plans/app.md step 8: links from email open the app).
 *
 * Android hands the app any link the manifest's intent filter matched. Before
 * the WebView loads one, this checks it again, in code, because an intent can
 * be sent by any other app on the phone: the link must be on the site the app
 * itself shows (same scheme, host and port as `server.url`) and be one of the
 * email-link paths. Anything else is ignored and the app opens as usual.
 *
 * Keep PATHS in step with the intent filter in AndroidManifest.xml
 * (tests/unit/mobile/appLinks.test.ts fails if they drift apart).
 */
final class AppLink {

    /** The email-link addresses: sign-up confirmation and password reset both arrive here. */
    static final List<String> PATHS = Arrays.asList("/auth/confirm");

    private AppLink() {}

    /** The address the WebView should load for `link`, or null when the app must not follow it. */
    static String pageFor(String link, String serverUrl) {
        if (link == null || serverUrl == null) return null;
        try {
            URI opened = new URI(link);
            URI site = new URI(serverUrl);
            if (opened.getUserInfo() != null) return null;
            if (opened.getScheme() == null || !opened.getScheme().equalsIgnoreCase(site.getScheme())) return null;
            if (opened.getHost() == null || !opened.getHost().equalsIgnoreCase(site.getHost())) return null;
            if (portOf(opened) != portOf(site)) return null;
            // getPath() is decoded, so "/auth%2Fconfirm" and "/auth/confirm/../x" do not slip through.
            if (opened.getPath() == null || !PATHS.contains(opened.getPath())) return null;
            return opened.toString();
        } catch (Exception notAnAddress) {
            return null;
        }
    }

    private static int portOf(URI uri) {
        if (uri.getPort() != -1) return uri.getPort();
        return "http".equalsIgnoreCase(uri.getScheme()) ? 80 : 443;
    }
}
