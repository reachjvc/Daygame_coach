package com.tenkdaysclub.app;

import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

/**
 * THE DAY COUNT OF THE HOME-SCREEN WIDGET, with no Android in it so a plain
 * test can check it (QuitDaysTest). Same rule as the quit page
 * (public/quit-tool.html, `dayNo`): the start day is day 1, and the count
 * rolls over at the phone's own midnight.
 */
final class QuitDays {
    private QuitDays() {}

    /** The start day as the site hands it over ("YYYY-MM-DD"), or null when it is missing or not a real day. */
    static LocalDate parse(String start) {
        if (start == null || !start.matches("\\d{4}-\\d{2}-\\d{2}")) return null;
        try {
            return LocalDate.parse(start);
        } catch (DateTimeException e) {
            return null;
        }
    }

    /** Which day it is today: 1 on the start day. Never below 1 (a start day in the future shows day 1, as the page does). */
    static long dayNumber(LocalDate start, LocalDate today) {
        return Math.max(1, ChronoUnit.DAYS.between(start, today) + 1);
    }

    /** The moment of the next local midnight, in milliseconds since 1970. Counted from the calendar, so a 23 or 25 hour day is right. */
    static long nextMidnightMillis(LocalDate today, ZoneId zone) {
        return today.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli();
    }
}
