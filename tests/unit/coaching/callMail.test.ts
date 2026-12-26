// @vitest-environment node
/** The emails about calls: his own time zone, the owner's copy without the person, and a calendar event that follows a move. */
import { describe, expect, it, vi } from "vitest"

vi.mock("@/src/email/sendEmail", () => ({ SITE_EMAIL: "support@example.com" }))

import { bookedEmails, cancelledEmails, nudgeEmail } from "@/src/coaching/calls/callMail"

const NOW = new Date("2027-01-11T08:00:00Z")
const call = { id: "call-1", kind: "follow" as const, starts_at: "2027-01-12T17:30:00Z", ends_at: "2027-01-12T18:00:00Z", time_zone: "America/New_York", calendar_uid: "uid-1", calendar_sequence: 0 }
const LINK = "https://meet.google.com/abc"

describe("emails about a call", () => {
  it("tell him his own time, the link and how to move it", () => {
    const [his] = bookedEmails("alex@example.com", call, LINK, false, NOW)
    expect(his!.to).toBe("alex@example.com")
    expect(his!.text).toContain("Tuesday 12 January, 12:30 (New York time)")
    expect(his!.text).toContain(LINK)
    expect(his!.text).toContain("/coaching/call")
  })
  it("tell the owner Copenhagen time, and never who it is with", () => {
    const [, owners] = bookedEmails("alex@example.com", call, LINK, false, NOW)
    expect(owners).toMatchObject({ to: "support@example.com" })
    expect(owners!.text).toContain("18:30 (Copenhagen time)")
    expect(JSON.stringify(owners)).not.toContain("alex")
  })
  it("carry a calendar event with the exact time", () => {
    const text = bookedEmails("a@example.com", call, LINK, false, NOW)[0]!.files![0]!.text
    expect(text).toContain("DTSTART:20270112T173000Z")
    expect(text).toContain("DTEND:20270112T180000Z")
    expect(text).toContain(`LOCATION:${LINK}`)
  })
  it("a cancelled call takes the same event out of the calendar", () => {
    const text = cancelledEmails("a@example.com", call, LINK, "him", false, NOW)[0]!.files![0]!.text
    expect(text).toContain("UID:uid-1@")
    expect(text).toContain("SEQUENCE:1")
    expect(text).toContain("STATUS:CANCELLED")
  })
  it("say so when a late cancel used the call up", () => {
    expect(cancelledEmails("a@example.com", call, LINK, "him", true, NOW)[0]!.text).toContain("counts as used")
    expect(cancelledEmails("a@example.com", call, LINK, "coach", false, NOW)[0]!.text).toContain("Pick a new time")
  })
  it("count one call left as one", () => {
    expect(nudgeEmail("a@example.com", "Alex Doe", 1, "k").text).toContain("Hi Alex,\n\nYou have 1 call left")
  })
})
