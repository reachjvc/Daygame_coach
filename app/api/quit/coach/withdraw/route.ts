import type { NextRequest } from "next/server"

import { sendEmail } from "@/src/email/sendEmail"
import { parseWithdrawal, withdrawalEmails } from "@/src/quit/coachMail"
import { addressOf, fromThisSite, json, readJson } from "@/src/quit/requestRules"
import { checkRateLimit } from "@/src/timetrack/rateLimitService"

/**
 * "WITHDRAW FROM CONTRACT" (/withdraw): the online way out of a coaching contract that Danish law asks
 * for (forbrugeraftaleloven § 20 a). Open to anyone, no log in: a buyer must never be stopped here.
 *
 * It emails the coach and sends the buyer his receipt with the date and time. Nothing is stored: the two emails are the
 * record. Only when the coach's email went out is he told it worked; else the page asks him to email instead.
 *
 * POST { name, email, ordered: "2027-01-15" } -> { withdrawn: true, receipt: boolean } | 400 | 429 | 503
 */
const MAX_BYTES = 1024
const PER_ADDRESS_PER_HOUR = 5

export async function POST(request: NextRequest) {
  const refused = fromThisSite(request, MAX_BYTES)
  if (refused) return refused
  if (!checkRateLimit(`coach-withdraw:${addressOf(request)}`, PER_ADDRESS_PER_HOUR, 3_600_000).allowed) {
    return json({ error: "Too many tries from here." }, 429)
  }
  const read = await readJson(request, MAX_BYTES)
  if ("refused" in read) return read.refused
  const withdrawal = parseWithdrawal(read.body)
  if (!withdrawal) return json({ error: "Check your name, email and the day you paid." }, 400)

  const { receipt, notice } = withdrawalEmails(withdrawal, new Date())
  if ((await sendEmail(notice)) !== "sent") return json({ error: "Could not send it." }, 503)
  return json({ withdrawn: true, receipt: (await sendEmail(receipt)) === "sent" })
}
