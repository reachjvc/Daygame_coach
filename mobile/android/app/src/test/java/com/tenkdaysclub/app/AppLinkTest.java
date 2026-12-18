package com.tenkdaysclub.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

/** Which opened links the app follows (AppLink.java). One thing per test. */
public class AppLinkTest {

    private static final String SITE = "https://10kdaysclub.com";
    private static final String LINK = "https://10kdaysclub.com/auth/confirm?token_hash=abc&type=signup&next=/redirect";

    @Test
    public void followsTheConfirmLinkOnTheSite() {
        assertEquals(LINK, AppLink.pageFor(LINK, SITE));
    }

    @Test
    public void followsTheConfirmLinkOnATestServerWithItsPort() {
        String link = "http://localhost:3410/auth/confirm?code=1";
        assertEquals(link, AppLink.pageFor(link, "http://localhost:3410"));
    }

    @Test
    public void ignoresAnotherSite() {
        assertNull(AppLink.pageFor("https://evil.example/auth/confirm?code=1", SITE));
    }

    @Test
    public void ignoresASiteThatOnlyStartsWithOurName() {
        assertNull(AppLink.pageFor("https://10kdaysclub.com.evil.example/auth/confirm", SITE));
    }

    @Test
    public void ignoresAnotherPortOnTheSameHost() {
        assertNull(AppLink.pageFor("http://localhost:3999/auth/confirm", "http://localhost:3410"));
    }

    @Test
    public void ignoresAPlainHttpLinkWhenTheAppShowsHttps() {
        assertNull(AppLink.pageFor("http://10kdaysclub.com/auth/confirm", SITE));
    }

    @Test
    public void ignoresOtherPagesOfTheSite() {
        assertNull(AppLink.pageFor("https://10kdaysclub.com/quit", SITE));
    }

    @Test
    public void ignoresAPathThatEscapesTheConfirmPath() {
        assertNull(AppLink.pageFor("https://10kdaysclub.com/auth/confirm/../../admin", SITE));
    }

    @Test
    public void ignoresALinkWithAUserNameInFront() {
        assertNull(AppLink.pageFor("https://x@10kdaysclub.com/auth/confirm", SITE));
    }

    @Test
    public void ignoresNothingAndRubbish() {
        assertNull(AppLink.pageFor(null, SITE));
        assertNull(AppLink.pageFor("not a link at all", SITE));
    }
}
