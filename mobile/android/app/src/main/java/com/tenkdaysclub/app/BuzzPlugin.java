package com.tenkdaysclub.app;

import android.os.Build;
import android.view.HapticFeedbackConstants;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * A SMALL BUZZ ON KEY TAPS (Plans/app.md, step 8).
 *
 * The page (src/native/buzz.ts) asks for a "light" or "strong" buzz. It is the
 * phone's own touch feedback on the page's view, so the phone's "touch
 * feedback" setting decides: switched off there, nothing buzzes. It needs no
 * permission (the page's own vibrate call is silent without the VIBRATE
 * permission and ignores that setting).
 */
@CapacitorPlugin(name = "Buzz")
public class BuzzPlugin extends Plugin {

    /** The feedback type for a kind of buzz; the crisper "confirm" exists from Android 11. */
    static int feedbackFor(String kind, int sdk) {
        if ("strong".equals(kind)) return sdk >= Build.VERSION_CODES.R ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.LONG_PRESS;
        return HapticFeedbackConstants.CONTEXT_CLICK;
    }

    @PluginMethod
    public void buzz(PluginCall call) {
        String kind = call.getString("kind", "light");
        // Touch feedback runs on the main thread, on a view.
        getActivity().runOnUiThread(() -> {
            getBridge().getWebView().performHapticFeedback(feedbackFor(kind, Build.VERSION.SDK_INT));
            call.resolve();
        });
    }
}
