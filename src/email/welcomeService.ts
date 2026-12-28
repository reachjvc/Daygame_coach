/**
 * THE CLOCK'S PART OF THE WELCOME EMAIL: called every minute (app/api/notifications/tick) while somebody waits.
 *
 * A try that fails is simply not marked as sent, and the database offers that person again later. The email's key is
 * the account's id, so if it went out but could not be marked, Resend does not send the next try a second time.
 */
import { claimWelcomeEmails, markWelcomeEmailSent } from "@/src/db/welcomeEmailRepo"
import { sendEmail } from "@/src/email/sendEmail"
import { welcomeEmail } from "@/src/email/welcomeEmail"

/** Few enough for one clock call; the rest go a minute later. */
const PER_TICK = 10

export async function runWelcomeEmailClock(now = new Date()): Promise<{ sent: number; failed: number }> {
  const result = { sent: 0, failed: 0 }
  for (const person of await claimWelcomeEmails(PER_TICK)) {
    try {
      const answer = await sendEmail(welcomeEmail(person.email, person.user_id))
      if (answer !== "sent") {
        result.failed++
        if (answer === "off") console.error("[welcome email] not sent: RESEND_API_KEY is not set")
        continue
      }
      await markWelcomeEmailSent(person.user_id, now)
      result.sent++
    } catch (error) {
      result.failed++
      console.error("[welcome email] not sent", error instanceof Error ? error.message : "unknown")
    }
  }
  return result
}
