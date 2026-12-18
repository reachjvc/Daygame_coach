/**
 * THE ADMIN ROUTES OPEN ONLY FOR A LONG, EXACT KEY: src/shared/adminKey.ts.
 * They have no limit on wrong guesses, so a missing or short key must refuse
 * every request rather than leave them guessable.
 */
import { describe, expect, it } from "vitest"

import { ADMIN_KEY_MIN_LENGTH, adminKeyMatches } from "@/src/shared/adminKey"

const KEY = "k".repeat(ADMIN_KEY_MIN_LENGTH)

describe("adminKeyMatches", () => {
  it("opens for the exact key", () => {
    expect(adminKeyMatches(KEY, KEY)).toBe(true)
  })

  it("refuses a wrong, longer, shorter or missing key", () => {
    expect(adminKeyMatches("x".repeat(ADMIN_KEY_MIN_LENGTH), KEY)).toBe(false)
    expect(adminKeyMatches(KEY + "k", KEY)).toBe(false)
    expect(adminKeyMatches(KEY.slice(1), KEY)).toBe(false)
    expect(adminKeyMatches(null, KEY)).toBe(false)
    expect(adminKeyMatches("", KEY)).toBe(false)
  })

  it("refuses everyone when the server has no key or a short one", () => {
    expect(adminKeyMatches("", undefined)).toBe(false)
    expect(adminKeyMatches("", "")).toBe(false)
    const short = "s".repeat(ADMIN_KEY_MIN_LENGTH - 1)
    expect(adminKeyMatches(short, short)).toBe(false)
  })
})
