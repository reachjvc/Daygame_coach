import Link from "next/link"
import { notFound } from "next/navigation"

import { BackLink } from "@/components/BackLink"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { coachingAccess } from "@/src/coaching/access"
import { copenhagenDay } from "@/src/coaching/calls/clock"
import { HoursGrid } from "@/src/coaching/components/HoursGrid"
import { applicationsByIds } from "@/src/db/coachingApplicationsRepo"
import { blockedHours, bookedCalls, meetLink } from "@/src/db/coachingCallsRepo"
import { ROUTES } from "@/src/shared/routes"

import { saveHours, saveLink } from "./actions"

/** WHEN HE IS NOT AVAILABLE, and his video link (his ask, 2026-12-26: "i need to be able to input the times that i wont be available"). */
export const metadata = { title: "Call calendar", robots: { index: false, follow: false } }

export default async function CoachingCalendarPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const { owner } = await coachingAccess()
  if (!owner) notFound()
  const now = new Date()
  const today = copenhagenDay(now)
  const [hours, booked, link, search] = await Promise.all([blockedHours(today), bookedCalls(now), meetLink(), searchParams])
  const names = new Map((await applicationsByIds(booked.map((c) => c.application_id))).map((a) => [a.id, a.name.split(" ")[0]!]))

  const showGrid = link !== null && !search.link

  return (
    <main className="mx-auto max-w-2xl px-3 pb-2 pt-1 text-foreground">
      <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <BackLink fallback={ROUTES.coachingAdmin} fallbackLabel="Coaching" className="inline-flex min-h-11 items-center gap-2" />
        {showGrid && (
          <Link href={`${ROUTES.coachingCalendar}?link=edit`} className="inline-flex min-h-11 items-center underline underline-offset-4">
            My video link
          </Link>
        )}
      </div>
      {showGrid ? (
        <HoursGrid start={hours} today={today} calls={booked.map((c) => ({ startsAt: c.starts_at, endsAt: c.ends_at, name: names.get(c.application_id) ?? "Call" }))} save={saveHours} />
      ) : (
        <>
          <h1 className="text-2xl font-bold">Your video link</h1>
          <p className="my-3 text-sm text-muted-foreground">Nobody can book until this is filled in. In Google Meet, tap New meeting, then &quot;Create a meeting for later&quot;, and paste the link here. Every call uses it.</p>
          <LinkForm link={link} problem={search.link === "bad" ? "That is not a link. Copy it from Google Meet and paste it here." : search.link === "busy" ? "You have calls booked, and they need the link. Put in a new one, or cancel the calls first." : null} />
        </>
      )}
    </main>
  )
}

function LinkForm({ link, problem }: { link: string | null; problem: string | null }) {
  return (
    <form action={saveLink} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input name="link" defaultValue={link ?? ""} placeholder="https://meet.google.com/..." aria-label="Video link" inputMode="url" autoComplete="off" className="h-11" />
        <Button type="submit">Save</Button>
      </div>
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
    </form>
  )
}
