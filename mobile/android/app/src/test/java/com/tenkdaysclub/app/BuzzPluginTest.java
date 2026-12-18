package com.tenkdaysclub.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotEquals;

import android.view.HapticFeedbackConstants;
import org.junit.Test;

/** Which of the phone's own touch feedbacks a kind of buzz uses (BuzzPlugin). */
public class BuzzPluginTest {

    @Test
    public void lightIsAContextClickOnEveryAndroid() {
        assertEquals(HapticFeedbackConstants.CONTEXT_CLICK, BuzzPlugin.feedbackFor("light", 26));
        assertEquals(HapticFeedbackConstants.CONTEXT_CLICK, BuzzPlugin.feedbackFor("light", 34));
    }

    @Test
    public void anUnknownKindIsLight() {
        assertEquals(HapticFeedbackConstants.CONTEXT_CLICK, BuzzPlugin.feedbackFor("loud", 34));
    }

    @Test
    public void strongIsConfirmFromAndroid11() {
        assertEquals(HapticFeedbackConstants.CONFIRM, BuzzPlugin.feedbackFor("strong", 30));
    }

    @Test
    public void strongIsALongPressBeforeAndroid11() {
        assertEquals(HapticFeedbackConstants.LONG_PRESS, BuzzPlugin.feedbackFor("strong", 29));
        assertNotEquals(HapticFeedbackConstants.CONTEXT_CLICK, BuzzPlugin.feedbackFor("strong", 29));
    }
}
