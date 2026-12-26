/**
 * THE CLOCK'S ADDRESS: called once a minute by the database's own clock
 * (`pg_cron` + `pg_net`, job `notifications-clock`), and later by a server
 * timer when the app leaves Vercel (Plans/thought.md, Q15).
 *
 * Refuses anything without the clock's secret (src/notifications/clockAuth.ts).
 * Each call rings the time tracker's 6 h alert for every timer that has just
 * passed it (`runTimerAlertClock`, Plans/time-tracker-like-toggl.md, Phase 7), and
 * sends the plan's weekly review reminder (`runPlanReviewClock`,
 * Plans/life-plan-after-setup.md, Phase 5), and the role model council's daily
 * reminder (`runCouncilReminderClock`, Plans/role-models.md, Phase 12). It also sends the
 * welcome email to new accounts (`runWelcomeEmailClock`), answers new "QUIT" comments on
 * Instagram (`runQuitReplyClock`), and sends the emails about coaching calls
 * (`runCoachingMailClock`; its own clock, `coaching-clock`, calls here too).
 */

import { NextResponse } from "next/server"
import { bearerMatches, clockSecret } from "@/src/notifications/clockAuth"
import { runCoachingMailClock } from "@/src/coaching/calls/callService"
import { runAuditPingClock } from "@/src/audit/pingService"
import { runTimerAlertClock } from "@/src/timetrack/runningTimerService"
import { runPlanReviewClock } from "@/src/goals/reviewReminderService"
import { runCouncilReminderClock } from "@/src/role-models/councilReminderService"
import { runWelcomeEmailClock } from "@/src/email/welcomeService"
import { runQuitReplyClock } from "@/src/instagram/quitReplyService"
import { deleteLongGoneDevices } from "@/src/db/notificationsRepo"

export async function POST(req: Request) {
  const expected = await clockSecret()
  if (!expected) return NextResponse.json({ error: "Not set up" }, { status: 503 })
  if (!bearerMatches(req.headers.get("authorization"), expected)) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 })
  }

  const [timerAlerts, auditPings, planReviews, councilReminders, welcomeEmails, quitReplies, coachingMail] = await Promise.all([
    runTimerAlertClock().catch((error: unknown) => {
      console.error("[timer alert] tick failed", error instanceof Error ? error.message : "unknown")
      return { failed: true as const }
    }),
    runAuditPingClock().catch((error: unknown) => {
      console.error("[audit ping] tick failed", error instanceof Error ? error.message : "unknown")
      return { failed: true as const }
    }),
    runPlanReviewClock().catch((error: unknown) => {
      console.error("[plan review] tick failed", error instanceof Error ? error.message : "unknown")
      return { failed: true as const }
    }),
    runCouncilReminderClock().catch((error: unknown) => {
      console.error("[council reminder] tick failed", error instanceof Error ? error.message : "unknown")
      return { failed: true as const }
    }),
    runWelcomeEmailClock().catch((error: unknown) => {
      console.error("[welcome email] tick failed", error instanceof Error ? error.message : "unknown")
      return { failed: true as const }
    }),
    runQuitReplyClock().catch((error: unknown) => {
      console.error("[instagram] tick failed", error instanceof Error ? error.message : "unknown")
      return { failed: true as const }
    }),
    runCoachingMailClock().catch((error: unknown) => {
      console.error("[coaching mail] tick failed", error instanceof Error ? error.message : "unknown")
      return { failed: true as const }
    }),
  ])
  // Devices the push service said were gone a month ago, with no move since: deleted.
  await deleteLongGoneDevices().catch((error: unknown) => console.error("[push] gone cleanup failed", error instanceof Error ? error.message : "unknown"))
  return NextResponse.json({ timerAlerts, auditPings, planReviews, councilReminders, welcomeEmails, quitReplies, coachingMail })
}
