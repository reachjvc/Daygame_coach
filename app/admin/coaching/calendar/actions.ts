"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { coachingAccess } from "@/src/coaching/access"
import { cancelByCoach, giveBack } from "@/src/coaching/calls/callService"
import { copenhagenDay, isoWeekday } from "@/src/coaching/calls/clock"
import { OPEN_HOURS } from "@/src/coaching/calls/rules"
import type { HoursChange } from "@/src/coaching/components/HoursGrid"
import { giveCall } from "@/src/db/coachingApplicationsRepo"
import { blockedHours, bookedCalls, saveMeetLink, setDayHours, setWeeklyHours } from "@/src/db/coachingCallsRepo"
import { ROUTES } from "@/src/shared/routes"

/** The owner's calendar. Every one of these is reachable by a direct POST, so each checks the account itself. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const DAY = /^\d{4}-\d{2}-\d{2}$/

async function onlyOwner() {
  const { owner } = await coachingAccess()
  if (!owner) throw new Error("Not allowed")
}

export async function saveHours(c: HoursChange): Promise<boolean> {
  await onlyOwner()
  const good = typeof c.day === "string" && DAY.test(c.day) && !Number.isNaN(Date.parse(c.day)) && Array.isArray(c.hours) && c.hours.length > 0 && c.hours.every((h) => OPEN_HOURS.includes(h))
  if (!good) throw new Error("Not hours")
  const hours = [...new Set(c.hours)]
  try {
    if (!c.every) await setDayHours(c.day, hours, c.off === true)
    else {
      const weekday = isoWeekday(c.day)
      const said = await blockedHours(copenhagenDay(new Date()))
      const dates = [...new Set(said.days.map((d) => d.day))].filter((d) => isoWeekday(d) === weekday)
      await setWeeklyHours(weekday, dates, hours, c.off === true)
    }
    return true
  } catch (error) {
    console.error("Coaching hours not saved:", error instanceof Error ? error.message : "unknown")
    return false
  }
}

export async function saveLink(form: FormData) {
  await onlyOwner()
  const typed = String(form.get("link") ?? "").trim()
  // "meet.google.com/abc" pasted without the https in front is what he means.
  const link = typed === "" ? null : /^https?:\/\//i.test(typed) ? typed.replace(/^http:/i, "https:") : `https://${typed}`
  if (link !== null && (!URL.canParse(link) || /\s/.test(link) || link.length > 300 || !new URL(link).hostname.includes("."))) redirect(`${ROUTES.coachingCalendar}?link=bad`)
  // Without a link a man with a call booked could not join it, move it or cancel it.
  if (link === null && (await bookedCalls(new Date())).length > 0) redirect(`${ROUTES.coachingCalendar}?link=busy`)
  await saveMeetLink(link)
  redirect(ROUTES.coachingCalendar)
}

/** What he can do with one call, from the applications list. */
export async function changeCall(form: FormData) {
  await onlyOwner()
  const id = String(form.get("id") ?? "")
  const what = form.get("what")
  if (!UUID.test(id)) throw new Error("Not a call")
  if (what === "cancel") await cancelByCoach(id)
  else if (what === "return") await giveBack(id)
  else if (what === "give") await giveCall(id)
  else throw new Error("Not a change")
  revalidatePath(ROUTES.coachingAdmin)
}
