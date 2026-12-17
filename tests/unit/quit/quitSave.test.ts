/**
 * WHEN THE QUIT PAGE SENDS ITS ANSWERS, TAKES THE SERVER'S, OR DROPS ITS OWN
 * (`decide` in public/quit-save.js).
 */
import { describe, expect, it } from "vitest"
import { createRequire } from "node:module"
import path from "node:path"

const { decide, owned } = createRequire(import.meta.url)(path.join(process.cwd(), "public", "quit-save.js")) as {
  decide: (meta: object, hasLocal: boolean, server: object) => string
  owned: (key: string) => boolean
}

const A = "account-a"
const B = "account-b"
const T1 = "2026-12-17T10:00:00.000Z"
const T2 = "2026-12-17T11:00:00.000Z"
const none = (account: string | null) => ({ account, answers: null, savedAt: null })
const some = (account: string | null, savedAt = T1) => ({ account, answers: { qf4: "{}" }, savedAt })

describe("decide", () => {
  it("a first visit with answers and nothing saved sends them", () => {
    expect(decide({}, true, none(null))).toBe("push")
  })

  it("a first visit with nothing on either side does nothing", () => {
    expect(decide({}, false, none(null))).toBe("none")
  })

  it("an empty browser of a returning person takes the saved answers", () => {
    expect(decide({}, false, some(A))).toBe("pull")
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

  it("a visitor who just logged in keeps their answers (the server has moved them into the account)", () => {
    expect(decide({ owner: null, savedAt: T1, dirty: false }, true, some(A, T1))).toBe("none")
  })

  it("deleting every answer is sent too", () => {
    expect(decide({ owner: A, savedAt: T1, dirty: true }, false, some(A, T1))).toBe("push")
  })

  it("a stale browser with unsent edits takes the newer copy saved from another device", () => {
    expect(decide({ owner: A, savedAt: T1, dirty: true }, true, some(A, T2))).toBe("pull")
  })

  it("a visitor's unsent edits go to the account they just signed up for", () => {
    expect(decide({ owner: null, savedAt: T1, dirty: true }, true, some(A, T1))).toBe("push")
  })

  it("logging in to an account that already has answers shows the account's, even over unsent visitor edits", () => {
    expect(decide({ owner: null, savedAt: T1, dirty: true }, true, some(A, T2))).toBe("pull")
  })

  it("another account's answers in this browser are never sent for the one signed in now", () => {
    expect(decide({ owner: A, savedAt: T1, dirty: true }, true, none(B))).toBe("clear")
  })

  it("after signing out, the account's answers leave this browser", () => {
    expect(decide({ owner: A, savedAt: T1, dirty: false }, true, none(null))).toBe("clear")
  })

  it("someone else signing in gets their own saved answers", () => {
    expect(decide({ owner: A, savedAt: T1, dirty: true }, true, some(B, T2))).toBe("pull")
  })
})

describe("owned", () => {
  it("sends the page's own keys", () => {
    expect(["qf4", "qfloc", "qfw3"].every(owned)).toBe(true)
  })

  it("never sends its own bookkeeping or other parts of the site", () => {
    expect(["qfsync", "quit-v1", "vice-blackbox-v1", "theme"].some(owned)).toBe(false)
  })
})
