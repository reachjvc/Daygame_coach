package com.tenkdaysclub.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;

import org.junit.Test;

/** SafeFileName: one clearly defined thing per test. */
public class FileSaveNameTest {

    @Test
    public void aNormalNameStaysAsItIs() {
        assertEquals("time-log-2026-12-18.csv", SafeFileName.clean("time-log-2026-12-18.csv"));
    }

    @Test
    public void aNameCannotClimbOutOfTheDownloadsFolder() {
        assertFalse(SafeFileName.clean("../../secret.csv").contains("/"));
    }

    @Test
    public void aMissingNameGetsADefault() {
        assertEquals("download", SafeFileName.clean(null));
    }
}
