import "server-only"

import { acceptedApplications, applicationsByIds, applicationsOf, keepOpen, markNudged, type CallApplication } from "@/src/db/coachingApplicationsRepo"
import * as calls from "@/src/db/coachingCallsRepo"
import { paymentForApplication } from "@/src/db/coachingPaymentsRepo"
import { sendEmail, type Email } from "@/src/email/sendEmail"
import { getOffer } from "@/src/quit/offer"

import { payState } from "../paymentService"
import type { Readiness } from "../readiness"
import { bankOf, inTime, moveBefore, nudgeDue, type Bank, type BankInput } from "./bank"
import { bookedEmails, cancelledEmails, closedEmails, nudgeEmail, reminderEmail } from "./callMail"
import { copenhagenDay, isTimeZone } from "./clock"
import { BREAK_MINUTES, HOUR_MS, MAX_CALLS_A_DAY, MINUTE_MS, NOTICE_HOURS } from "./rules"
import { freeSlots } from "./slots"
import type { CallAnswer, CallProblem, CallsView } from "./view"

/**
 * BOOKING CALLS, server side: who he is, what he may book, and the emails. The rules themselves are pure code
 * (bank.ts, slots.ts); two taps at the same moment are settled by the database (`coaching_book_call`).
 */
interface Desk {
  application: CallApplication
  bank: Bank
  link: string
}

/** When he paid for this application and still has it, or null. Test payments count only while a test key is in. */
async function paidAt(applicationId: string, ready: Readiness): Promise<string | null> {
  const test = ready.mode === "test" && ready.open
  let payment = await paymentForApplication(applicationId, !test)
  if (payment?.status === "pending" && ready.open && ready.mode) {
    // Back from Stripe before its message to us: ask Stripe itself.
    await payState(applicationId, ready.mode)
    payment = await paymentForApplication(applicationId, !test)
  }
  return payment?.status === "paid" && payment.refunded_cents < payment.amount_cents ? payment.paid_at : null
}

function bankInput(a: CallApplication, paid: string | null, list: readonly calls.StoredCall[]): BankInput {
  return { applicationStatus: a.status, paidAt: paid, extraCalls: a.extra_calls, callsUntil: a.calls_until, calls: list.filter((c) => c.application_id === a.id), days: getOffer().days }
}

/** The application his screen is about: the newest one he paid for, else the newest with a free call on or to book. */
async function deskOf(userId: string, ready: Readiness, now: Date): Promise<Desk | "none" | "closed"> {
  const [link, applications] = await Promise.all([calls.meetLink(), applicationsOf(userId)])
  if (!link) return "closed"
  const list = await calls.callsOf(applications.map((a) => a.id))
  let finished: Desk | null = null
  for (const application of applications.filter((a) => a.status === "accepted")) {
    const paid = await paidAt(application.id, ready)
    if (!paid) continue
    const desk = { application, bank: bankOf(bankInput(application, paid, list), now), link }
    if (desk.bank.next || desk.bank.upcoming) return desk
    // A round that is over never hides a new application.
    finished ??= desk
  }
  for (const application of applications) {
    const bank = bankOf(bankInput(application, null, list), now)
    if (bank.next || bank.upcoming) return { application, bank, link }
  }
  return finished ?? "none"
}

const NOTHING: CallsView = { mode: "none", upcoming: null, next: null, seats: [], left: 0, endsAt: null }

export async function callsView(userId: string, ready: Readiness, now = new Date()): Promise<CallsView> {
  const desk = await deskOf(userId, ready, now)
  if (desk === "none" || desk === "closed") return { ...NOTHING, mode: desk }
  const { bank, link } = desk
  const [hours, busy] = await Promise.all([calls.blockedHours(copenhagenDay(now)), calls.bookedCalls(now)])
  const slots = bank.next
    ? freeSlots({ now, minutes: bank.next.minutes, notBefore: bank.next.notBefore, notAfter: bank.next.notAfter, hours, busy: busy.filter((b) => b.id !== bank.upcoming?.id) })
    : []
  const on = bank.upcoming
  return {
    mode: bank.seats.length > 0 ? "bank" : "free",
    upcoming: on && {
      id: on.id,
      kind: on.kind,
      startsAt: on.starts_at,
      minutes: Math.round((Date.parse(on.ends_at) - Date.parse(on.starts_at)) / MINUTE_MS),
      link,
      inTime: inTime(on, now),
      slots: inTime(on, now) ? slots.filter((s) => Date.parse(s) !== Date.parse(on.starts_at)) : [],
    },
    next: !on && bank.next ? { minutes: bank.next.minutes, slots } : null,
    seats: bank.seats,
    left: bank.left,
    endsAt: bank.endsAt?.toISOString() ?? null,
  }
}

/** The call stands whether or not an email goes out: a failed one is logged by sendEmail and never undoes a booking. */
const sendAll = (emails: Email[]) => Promise.all(emails.map((e) => sendEmail(e)))

export async function book(userId: string, ready: Readiness, ask: { startsAt: string; timeZone: string; moves: string | null }, now = new Date()): Promise<CallAnswer> {
  const answer = async (problem: CallProblem): Promise<CallAnswer> => ({ ok: false, problem, view: await callsView(userId, ready, now) })
  const desk = await deskOf(userId, ready, now)
  if (desk === "none" || desk === "closed" || !desk.bank.next) return answer("already")
  const { application, bank, link } = desk
  const next = desk.bank.next
  if ((bank.upcoming?.id ?? null) !== ask.moves) return answer("already")
  if (bank.upcoming && !inTime(bank.upcoming, now)) return answer("late")

  // Only a time this server would offer right now, never one the browser made up.
  const view = await callsView(userId, ready, now)
  const offered = bank.upcoming ? view.upcoming?.slots : view.next?.slots
  if (!offered?.includes(ask.startsAt)) return answer("taken")

  const start = Date.parse(ask.startsAt)
  const end = start + next.minutes * MINUTE_MS
  const made = await calls.bookCall({
    applicationId: application.id,
    userId,
    kind: next.kind,
    startsAt: ask.startsAt,
    endsAt: new Date(end).toISOString(),
    busyUntil: new Date(end + BREAK_MINUTES * MINUTE_MS).toISOString(),
    timeZone: isTimeZone(ask.timeZone) ? ask.timeZone : "Europe/Copenhagen",
    spent: next.spent,
    maxPerDay: MAX_CALLS_A_DAY,
    replaces: ask.moves,
    moveBefore: moveBefore(next.kind, now),
  })
  if (typeof made === "string") return answer(made)
  await sendAll(bookedEmails(application.email, made, link, ask.moves !== null, now))
  return { ok: true, view: await callsView(userId, ready, now) }
}

/** His own cancel. In time: back in the bank. Too late: used. */
export async function cancel(userId: string, ready: Readiness, id: string, now = new Date()): Promise<CallAnswer> {
  const desk = await deskOf(userId, ready, now)
  const on = desk === "none" || desk === "closed" ? null : desk.bank.upcoming
  if (desk === "none" || desk === "closed" || !on || on.id !== id || Date.parse(on.starts_at) <= now.getTime()) {
    return { ok: false, problem: "already", view: await callsView(userId, ready, now) }
  }
  const used = !inTime(on, now)
  const gone = await calls.setCallStatus(id, ["booked"], used ? "used" : "cancelled")
  if (gone) await sendAll(cancelledEmails(desk.application.email, gone, desk.link, "him", used, now))
  return { ok: true, view: await callsView(userId, ready, now) }
}

/** The owner takes a call off: it goes back in the bank and he is asked to pick a new time. */
export async function cancelByCoach(id: string, now = new Date()): Promise<void> {
  const call = await calls.callById(id)
  if (!call || Date.parse(call.starts_at) <= now.getTime()) return
  const gone = await calls.setCallStatus(id, ["booked"], "cancelled")
  if (!gone) return
  await keepOpen(gone.application_id)
  const [[application], link] = await Promise.all([applicationsByIds([gone.application_id]), calls.meetLink()])
  if (application) await sendAll(cancelledEmails(application.email, gone, link ?? "", "coach", false, now))
}

/** The owner gives a call back. It stays bookable for at least 30 days, or it would be a gift he cannot use. */
export async function giveBack(id: string): Promise<void> {
  const gone = await calls.setCallStatus(id, ["booked", "used"], "returned")
  if (gone) await keepOpen(gone.application_id)
}

/** His account is being deleted: the owner's calendar must not keep a call with nobody. */
export async function closeCallsOf(userId: string): Promise<void> {
  for (const a of await applicationsOf(userId)) await closeCalls(a.id)
}

/** The coaching stops (a no, or all the money sent back): a call still ahead is taken off. */
export async function closeCalls(applicationId: string, now = new Date()): Promise<void> {
  const ahead = (await calls.callsOf([applicationId])).filter((c) => c.status === "booked" && Date.parse(c.starts_at) > now.getTime())
  if (ahead.length === 0) return
  const [[application], link] = await Promise.all([applicationsByIds([applicationId]), calls.meetLink()])
  for (const c of ahead) {
    const gone = await calls.setCallStatus(c.id, ["booked"], "cancelled")
    if (gone && application) await sendAll(closedEmails(application.email, gone, link ?? "", now))
  }
}

const DAY_BEFORE = 24 * HOUR_MS
const SOON = 2 * HOUR_MS

/**
 * The clock's round: a reminder the day before, one 2 hours before, and "book your next call". An email is marked only
 * once it went out, so a failed one is tried again; its key keeps a repeat from reaching him twice.
 */
export async function runCoachingMailClock(now = new Date()): Promise<{ reminders: number; nudges: number }> {
  const link = await calls.meetLink()
  if (!link) return { reminders: 0, nudges: 0 }
  let reminders = 0
  for (const which of ["soon", "day"] as const) {
    const due = await calls.callsToRemind(which, now, new Date(now.getTime() + (which === "soon" ? SOON : DAY_BEFORE)))
    const people = new Map((await applicationsByIds(due.map((c) => c.application_id))).map((a) => [a.id, a]))
    for (const c of due) {
      const to = people.get(c.application_id)?.email
      // Booked inside the last day, or about to get the 2-hour one: a "coming up" email would only repeat the booking's.
      const skip = which === "day" && (Date.parse(c.starts_at) - Date.parse(c.created_at) < DAY_BEFORE + NOTICE_HOURS * HOUR_MS || Date.parse(c.starts_at) - now.getTime() <= SOON)
      if (!to || skip) await calls.markReminded(c.id, which, now)
      else if ((await sendEmail(reminderEmail(to, c, link, which))) === "sent") {
        await calls.markReminded(c.id, which, now)
        reminders++
      }
    }
  }

  let nudges = 0
  const accepted = await acceptedApplications()
  for (const a of accepted) {
    const payment = await paymentForApplication(a.id, true)
    if (payment?.status !== "paid" || payment.refunded_cents >= payment.amount_cents) continue
    const input = bankInput(a, payment.paid_at, await calls.callsOf([a.id]))
    if (!nudgeDue(input, a.nudged_at, now)) continue
    const left = bankOf(input, now).left
    if ((await sendEmail(nudgeEmail(a.email, a.name, left, `${a.id}-${left}`))) !== "sent") continue
    await markNudged(a.id, now)
    nudges++
  }
  return { reminders, nudges }
}

/** Is there a page to send a new applicant to? False until the owner has put in his video link. */
export async function bookingOpen(): Promise<boolean> {
  return (await calls.meetLink().catch(() => null)) !== null
}

/** The booked call of this account and its link, for the calendar file. */
export async function bookedCallOf(userId: string, now = new Date()): Promise<{ call: calls.StoredCall; link: string } | null> {
  const [link, applications] = await Promise.all([calls.meetLink(), applicationsOf(userId)])
  if (!link) return null
  const call = (await calls.callsOf(applications.map((a) => a.id))).find((c) => c.status === "booked" && Date.parse(c.ends_at) > now.getTime())
  return call ? { call, link } : null
}
