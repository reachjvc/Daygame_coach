import { describe, expect, it } from "vitest"
import { privacyDoc, visibleItems } from "@/src/quit/privacyText"

/**
 * The privacy page must say what the phone app does (Google Play and Apple compare the two).
 * Each test names one app feature and checks the page mentions it in plain words.
 */
const appText = visibleItems(privacyDoc.sections.find((s) => s.id === "app")!.items, null)
  .map((i) => i.text)
  .join("\n")
const everything = privacyDoc.sections.flatMap((s) => visibleItems(s.items, null).map((i) => i.text)).join("\n")

describe("the privacy page covers the phone app", () => {
  it("says an account is needed in the app", () => {
    expect(appText).toMatch(/need an account/i)
  })
  it("says nothing is sold in the app", () => {
    expect(appText).toMatch(/nothing is sold in the app/i)
  })
  it("says the notification address is saved with the account, comes from Firebase and goes on log out", () => {
    expect(appText).toMatch(/Firebase/)
    expect(appText).toMatch(/notification address/i)
    expect(appText).toMatch(/log out or delete your account/i)
  })
  it("says Google carries the notification text, and what a locked phone shows", () => {
    expect(appText).toMatch(/Google carries each notification/i)
    expect(appText).toMatch(/locked phone/i)
  })
  it("says what the lock-screen timer shows", () => {
    expect(appText).toMatch(/Timer running/)
  })
  it("says the widget keeps the start date on the phone", () => {
    expect(appText).toMatch(/start date on the phone/i)
  })
  it("says the fingerprint or face never leaves the phone", () => {
    expect(appText).toMatch(/never sees or stores your fingerprint or face/i)
  })
  it("says which email links open the app", () => {
    expect(appText).toMatch(/sign-up and password-reset emails/i)
  })
  it("lists Firebase among those who handle data for us", () => {
    const processors = visibleItems(privacyDoc.sections.find((s) => s.id === "processors")!.items, null)
    expect(processors.some((i) => /Firebase/.test(i.text))).toBe(true)
  })
  it("says deleting may leave encrypted backup copies and that a restored account is deleted again", () => {
    expect(everything).toMatch(/encrypted backup copies/i)
    expect(everything).toMatch(/put back, we delete the accounts that had been deleted again/i)
  })
})
