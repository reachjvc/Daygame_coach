package com.tenkdaysclub.app;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class BackStepTest {
    private static final String SITE_PAGE = "https://10kdaysclub.com/time";

    @Test
    public void goesOneStepBackInTheSiteWhenThereIsAStepToGoBackTo() {
        assertTrue(BackStep.goesBack(true, SITE_PAGE, false));
    }

    @Test
    public void leavesTheAppOnTheFirstPage() {
        assertFalse(BackStep.goesBack(false, "https://10kdaysclub.com/dashboard", false));
    }

    @Test
    public void leavesTheAppAndNeverMovesThePageHiddenUnderTheLockCover() {
        assertFalse(BackStep.goesBack(true, SITE_PAGE, true));
    }

    @Test
    public void leavesTheAppFromTheNoInternetPageInsteadOfLoopingBackToIt() {
        assertFalse(BackStep.goesBack(true, "https://localhost/offline.html", false));
    }

    @Test
    public void goesBackWhenThePageAddressIsNotKnownYet() {
        assertTrue(BackStep.goesBack(true, null, false));
    }

    @Test
    public void leavesTheAppFromHomeEvenWhenTheLoginPageIsBehindIt() {
        assertFalse(BackStep.goesBack(true, "https://10kdaysclub.com/dashboard", false));
        assertFalse(BackStep.goesBack(true, "http://127.0.0.1:3719/dashboard?x=1", false));
    }

    @Test
    public void doesNotTreatOtherPagesThatStartWithTheHomeAddressAsHome() {
        assertTrue(BackStep.goesBack(true, "https://10kdaysclub.com/dashboards", false));
        assertTrue(BackStep.goesBack(true, "https://10kdaysclub.com/quit?next=/dashboard", false));
    }
}
