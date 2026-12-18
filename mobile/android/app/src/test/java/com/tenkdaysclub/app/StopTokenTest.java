package com.tenkdaysclub.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** The Stop button's secret (StopToken.java): only the current token stops the timer. */
public class StopTokenTest {

    @Test
    public void thePostedTokenIsAccepted() {
        String token = StopToken.create();
        assertTrue(StopToken.matches(token, token));
    }

    @Test
    public void aMissingTokenIsRefused() {
        assertFalse(StopToken.matches(StopToken.create(), null));
    }

    @Test
    public void aWrongTokenIsRefused() {
        assertFalse(StopToken.matches(StopToken.create(), StopToken.create()));
    }

    @Test
    public void nothingIsAcceptedBeforeAnyTokenWasMade() {
        assertFalse(StopToken.matches(null, "x"));
        assertFalse(StopToken.matches("", ""));
    }

    @Test
    public void everyTokenIsNew() {
        assertNotEquals(StopToken.create(), StopToken.create());
        assertEquals(32, StopToken.create().length());
    }
}
