/**
 * WHEN THE QUIT PAGE SENDS ITS ANSWERS, TAKES THE SERVER'S, DROPS ITS OWN, OR
 * SAVES NOTHING (`decide` in public/quit-save.js; Plans/save-with-consent.md).
 * Saving happens only for a signed-in account whose "quit" yes stands.
 */
import { describe, expect, it } from "vitest"
import { createRequire } from "node:module"
import { readFileSync } from "node:fs"
import path from "node:path"
import { AGE_LINE, SITE_WORDING } from "@/src/shared/consentWordings"

const script = createRequire(import.meta.url)(path.join(process.cwd(), "public", "quit-save.js")) as {
  decide: (meta: object, hasLocal: boolean, server: object) => string
  fingerprint: (answers: object | null) => string | null
  owned: (key: string) => boolean
  nextCheckIn: (waitedMs: number) => number | null
  QUIT_WORDING: string
  AGE_LINE: string
}
const { decide, fingerprint, owned, nextCheckIn } = script

const A = "account-a"
const B = "account-b"
const T1 = "2026-12-17T10:00:00.000Z"
const T2 = "2026-12-17T11:00:00.000Z"
const MAIL = "sam@example.com"
const out = { account: null, email: null, consent: false, answers: null, savedAt: null }
const noYes = (account: string) => ({ account, email: MAIL, consent: false, answers: null, savedAt: null })
const none = (account: string) => ({ account, email: MAIL, consent: true, answers: null, savedAt: null })
const some = (account: string, savedAt = T1, email = MAIL) => ({ account, email, consent: true, answers: { qf4: "{}" }, savedAt })
const signedUp = (dirty: boolean, pendingEmail = MAIL) => ({ pending: true, pendingEmail, sent: fingerprint({ qf4: "{}" }), savedAt: null, dirty })

describe("decide: no saving without an account and its yes", () => {
  it("signed out, answers never saved: nothing is sent", () => {
    expect(decide({}, true, out)).toBe("off")
  })

  it("signed in without the yes: nothing is sent", () => {
    expect(decide({}, true, noYes(A))).toBe("off")
  })

  it("a sign-up waiting for its email: nothing is sent, the answers stay", () => {
    expect(decide(signedUp(true), true, out)).toBe("off")
  })

  it("answers saved for an account that has logged out leave this browser", () => {
    expect(decide({ owner: A, savedAt: T1 }, true, out)).toBe("clear")
  })

  it("answers of an account whose saving was turned off elsewhere leave this browser", () => {
    expect(decide({ owner: A, savedAt: T1 }, true, noYes(A))).toBe("clear")
  })
})

describe("decide: an account with its yes", () => {
  it("answers made here before saving was on are sent when the account has none", () => {
    expect(decide({}, true, none(A))).toBe("push")
  })

  it("an emptied saved copy does not wipe the answers on a phone that logs in", () => {
    expect(decide({}, true, { ...none(A), answers: {}, savedAt: T1 })).toBe("push")
  })

  it("an empty browser of a returning person takes the saved answers", () => {
    expect(decide({}, false, some(A))).toBe("pull")
  })

  it("the email link was tapped: edits made in this tab since the sign-up are sent", () => {
    expect(decide(signedUp(true), true, some(A, T1, "Sam@Example.com"))).toBe("push")
  })

  it("the email link was tapped, no edits since: the copy the sign-up kept is taken", () => {
    expect(decide(signedUp(false), true, some(A))).toBe("pull")
  })

  it("the sign-up's email already had an account: its older saved answers are not overwritten", () => {
    const older = { ...some(A), answers: { qf4: '{"at":"menu"}' } }
    expect(decide(signedUp(true), true, older)).toBe("pull")
  })

  it("logged in to a different account after a sign-up: that account's saved answers win", () => {
    expect(decide(signedUp(true, "other@example.com"), true, some(A))).toBe("pull")
  })

  it("edits left unsent by the last visit are sent", () => {
    expect(decide({ owner: A, savedAt: T1, dirty: true }, true, some(A, T1))).toBe("push")
  })

  it("answers saved later from another device replace this browser's", () => {
    expect(decide({ owner: A, savedAt: T1, dirty: false }, true, some(A, T2))).toBe("pull")
  })

  it("nothing changed anywhere: nothing to do", () => {
    expect(decide({ owner: A, savedAt: T1, dirty: false }, true, some(A, T1))).toBe("none")
  })

  it("another account's answers in this browser are never sent for this one", () => {
    expect(decide({ owner: B, savedAt: T1, dirty: true }, true, none(A))).toBe("clear")
    expect(decide({ owner: B, savedAt: T1, dirty: true }, true, some(A))).toBe("pull")
  })
})

describe("the fingerprint of the answers a sign-up carried", () => {
  it("does not depend on the order the database gives the keys back in", () => {
    expect(fingerprint({ a: "1", b: "2" })).toBe(fingerprint({ b: "2", a: "1" }))
  })

  it("changes when an answer changes", () => {
    expect(fingerprint({ a: "1" })).not.toBe(fingerprint({ a: "2" }))
  })
})

describe("the page's keys", () => {
  it("answers are the page's qf keys; the script's own keys are not", () => {
    expect(owned("qf4")).toBe(true)
    expect(owned("qfw3")).toBe(true)
    expect(owned("qfsync")).toBe(false)
    expect(owned("qfmode")).toBe(false)
    expect(owned("vice-blackbox-v1")).toBe(false)
  })
})

describe("after a sign-up, asking whether the email's link was tapped", () => {
  it("is every 4 seconds at first, every 30 after ten minutes, and stops after an hour", () => {
    expect([nextCheckIn(0), nextCheckIn(11 * 60_000), nextCheckIn(61 * 60_000)]).toEqual([4000, 30000, null])
  })
})

describe("the words next to the box", () => {
  it("are the one wording the sign-up page shows and the database keeps", () => {
    expect(script.QUIT_WORDING).toBe(SITE_WORDING.text)
    expect(script.AGE_LINE).toBe(AGE_LINE)
    expect(readFileSync(path.join(process.cwd(), "public", "quit-save.js"), "utf8")).toContain(`"${SITE_WORDING.id}"`)
  })
})
