package com.tenkdaysclub.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;

import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.Test;

/** The widget's day count (QuitDays): one clearly defined thing per test. */
public class QuitDaysTest {

    @Test
    public void startDayIsDayOne() {
        LocalDate start = LocalDate.of(2026, 12, 18);
        assertEquals(1, QuitDays.dayNumber(start, start));
    }

    @Test
    public void nextCalendarDayIsDayTwo() {
        assertEquals(2, QuitDays.dayNumber(LocalDate.of(2026, 12, 18), LocalDate.of(2026, 12, 19)));
    }

    @Test
    public void countCrossesAYearEnd() {
        assertEquals(13, QuitDays.dayNumber(LocalDate.of(2026, 12, 25), LocalDate.of(2027, 1, 6)));
    }

    @Test
    public void startDayInTheFutureShowsDayOne() {
        assertEquals(1, QuitDays.dayNumber(LocalDate.of(2026, 12, 20), LocalDate.of(2026, 12, 18)));
    }

    @Test
    public void realDaysParse() {
        assertNotNull(QuitDays.parse("2026-12-18"));
    }

    @Test
    public void nonsenseDoesNotParse() {
        assertNull(QuitDays.parse("2026-02-30"));
        assertNull(QuitDays.parse("12/18/2026"));
        assertNull(QuitDays.parse(""));
        assertNull(QuitDays.parse(null));
    }

    @Test
    public void midnightIsTheStartOfTheNextLocalDayEvenWhenTheClocksChange() {
        ZoneId berlin = ZoneId.of("Europe/Berlin");
        // 2026-10-25: clocks go back, a 25 hour day.
        LocalDate day = LocalDate.of(2026, 10, 25);
        long midnight = QuitDays.nextMidnightMillis(day, berlin);
        assertEquals(day.plusDays(1).atStartOfDay(berlin).toInstant().toEpochMilli(), midnight);
        assertEquals(25 * 3600_000L, midnight - day.atStartOfDay(berlin).toInstant().toEpochMilli());
    }
}
