package com.tenkdaysclub.app;

import java.security.MessageDigest;
import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;

/**
 * THE SECRET ON THE NOTIFICATION'S STOP BUTTON. MainActivity is open to every
 * app on the phone and the Stop action's name is not secret, so any app could
 * start it with that action and stop the timer. Each time the notice is posted
 * a new random token is made, kept in the app's private storage, and put on the
 * Stop button's own intent (an extra only the phone's notification service can
 * send back, because the button's intent is immutable). A Stop intent without
 * the current token is ignored.
 */
final class StopToken {

    private StopToken() {}

    /** 128 random bits, as hex. */
    static String create() {
        byte[] bytes = new byte[16];
        new SecureRandom().nextBytes(bytes);
        StringBuilder hex = new StringBuilder();
        for (byte b : bytes) hex.append(String.format("%02x", b));
        return hex.toString();
    }

    /** True only when both are present and equal. Compared in constant time. */
    static boolean matches(String expected, String given) {
        if (expected == null || expected.isEmpty() || given == null) return false;
        return MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), given.getBytes(StandardCharsets.UTF_8));
    }
}
