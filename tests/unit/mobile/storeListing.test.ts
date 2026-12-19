import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import sharp from "sharp"
import { describe, expect, it } from "vitest"
import { BRAND } from "@/src/shared/brand"

/**
 * THE GOOGLE PLAY STORE PAGE (Plans/app.md step 9, `mobile/store/`).
 * Google refuses a listing that breaks its size and wording rules, and the
 * refusal comes days later. These tests keep the saved texts and pictures
 * inside the rules Google's help pages state (checked 2026-12-18), so an edit
 * to a text cannot quietly push it over a limit.
 */
const DIR = join(__dirname, "..", "..", "..", "mobile", "store")
const listing = JSON.parse(readFileSync(join(DIR, "listing.json"), "utf8")) as {
  title: string
  titleAlternative: string
  shortDescriptions: string[]
  fullDescriptionOpenings: string[]
  fullDescriptionRest: string
}
const fulls = listing.fullDescriptionOpenings.map((o) => `${o}\n\n${listing.fullDescriptionRest}`)
const EMOJI = /\p{Extended_Pictographic}/u
const PROMO = /\b(best|#1|top|new|sale|discount|download now|try now|number one)\b/i

describe("store name", () => {
  it("is the brand name", () => {
    expect(listing.title).toBe(BRAND.name)
  })
  it.each([listing.title, listing.titleAlternative])("%s fits Google's 30 characters", (t) => {
    expect(t.length).toBeLessThanOrEqual(30)
  })
})

describe("short descriptions", () => {
  it("has three variants", () => {
    expect(listing.shortDescriptions).toHaveLength(3)
  })
  it.each(listing.shortDescriptions)("%s fits 80 characters", (s) => {
    expect(s.length).toBeLessThanOrEqual(80)
  })
  it.each(listing.shortDescriptions)("%s has no emoji, line break or promo word", (s) => {
    expect(s).not.toMatch(EMOJI)
    expect(s).not.toContain("\n")
    expect(s).not.toMatch(PROMO)
  })
})

describe("full description", () => {
  it("has two openings", () => {
    expect(listing.fullDescriptionOpenings).toHaveLength(2)
  })
  it.each(fulls.map((f, i) => [i + 1, f] as const))("opening %i makes a text within 4000 characters", (_i, f) => {
    expect(f.length).toBeLessThanOrEqual(4000)
  })
  it.each(fulls.map((f, i) => [i + 1, f] as const))("opening %i has no emoji or promo word", (_i, f) => {
    expect(f).not.toMatch(EMOJI)
    expect(f).not.toMatch(PROMO)
  })
  it("carries Google's required health line", () => {
    expect(listing.fullDescriptionRest).toContain(
      "not a medical device and does not diagnose, treat, cure, or prevent any medical condition",
    )
  })
  it("promises no cure anywhere but in that line", () => {
    const without = listing.fullDescriptionRest.replace(
      "does not diagnose, treat, cure, or prevent any medical condition",
      "",
    )
    expect(without + listing.fullDescriptionOpenings.join(" ")).not.toMatch(/\b(cure|cures|cured|heal|heals)\b/i)
  })
  it("names no capitalised word of five letters or more but the brand's", () => {
    // Google: no capitals for emphasis. "Time Log" style names are fine; whole words in capitals are not.
    const shouting = (listing.fullDescriptionRest + listing.fullDescriptionOpenings.join(" ")).match(/\b[A-Z]{5,}\b/g)
    expect(shouting).toBeNull()
  })
})

describe("store pictures", () => {
  const img = join(DIR, "images")
  it("icon is a 512 x 512 PNG with transparency, under 1 MB", async () => {
    const file = join(img, "icon-512.png")
    const m = await sharp(file).metadata()
    expect([m.width, m.height, m.format, m.hasAlpha]).toEqual([512, 512, "png", true])
    expect(statSync(file).size).toBeLessThan(1024 * 1024)
  })
  it("feature graphic is 1024 x 500 with no transparency", async () => {
    const file = join(img, "feature-graphic-1024x500.png")
    expect(existsSync(file)).toBe(true)
    const m = await sharp(file).metadata()
    expect([m.width, m.height, m.hasAlpha]).toEqual([1024, 500, false])
  })
  const shots = existsSync(img) ? readdirSync(img).filter((f) => /^phone-\d.*\.png$/.test(f)).sort() : []
  it("has between 2 and 8 phone screenshots", () => {
    expect(shots.length).toBeGreaterThanOrEqual(2)
    expect(shots.length).toBeLessThanOrEqual(8)
  })
  it.each(shots)("%s is inside Google's size rules", async (f) => {
    const file = join(img, f)
    const m = await sharp(file).metadata()
    const [w, h] = [m.width ?? 0, m.height ?? 0]
    expect(Math.min(w, h)).toBeGreaterThanOrEqual(320)
    expect(Math.max(w, h)).toBeLessThanOrEqual(3840)
    expect(Math.max(w, h) / Math.min(w, h)).toBeLessThanOrEqual(2.3)
    expect(m.hasAlpha).toBe(false)
    expect(statSync(file).size).toBeLessThan(8 * 1024 * 1024)
  })
})

describe("form answers", () => {
  it("every Data safety row says whether it is sure", () => {
    const ds = JSON.parse(readFileSync(join(DIR, "data-safety.json"), "utf8")) as {
      top: { sure: boolean }[]
      types: { items: { sure: boolean; collected: string; shared: string }[] }[]
    }
    const rows = [...ds.top, ...ds.types.flatMap((t) => t.items)]
    expect(rows.every((r) => typeof r.sure === "boolean")).toBe(true)
  })
  it("shares nothing with third parties", () => {
    const ds = JSON.parse(readFileSync(join(DIR, "data-safety.json"), "utf8")) as {
      types: { items: { shared: string }[] }[]
    }
    expect(ds.types.flatMap((t) => t.items).filter((i) => i.shared !== "No")).toEqual([])
  })
})

/**
 * THE FORM ANSWERS MUST BE TRUE OF WHAT IS BUILT (Plans/app.md step 9, checked
 * 2026-12-19). Google can remove an app whose Data safety form misstates what
 * it does. Each test ties one answer to the code it describes, so the answer
 * cannot stay behind when the code moves.
 */
describe("form answers match the built app", () => {
  const ROOT = join(DIR, "..", "..")
  const read = (rel: string) => readFileSync(join(ROOT, rel), "utf8")
  const ds = JSON.parse(readFileSync(join(DIR, "data-safety.json"), "utf8")) as {
    deleteAccountUrl: string
    top: { id: string; answer: string }[]
    types: { items: { type: string; collected: string }[] }[]
  }
  const item = (type: string) => ds.types.flatMap((t) => t.items).find((i) => i.type === type)

  it("the delete-account web link points at a page that exists", () => {
    const path = new URL(ds.deleteAccountUrl).pathname
    expect(existsSync(join(ROOT, "app", path, "page.tsx"))).toBe(true)
  })

  it("the in-app way to delete is a button that exists, under the name the answer uses", () => {
    const answer = ds.top.find((r) => r.id === "deletion")!.answer
    expect(answer).toContain("Delete my account")
    expect(read("src/account/components/DeleteAccountCard.tsx")).toContain("Delete my account")
  })

  it("the sign-up page carries the 18-or-older line the content rating relies on", () => {
    expect(read("app/auth/sign-up/page.tsx")).toContain("{AGE_LINE}")
    expect(read("src/shared/consentWordings.ts")).toMatch(/AGE_LINE = "You must be 18 or older/)
  })

  it("says no phone notification address is collected while notifications when closed are not built", () => {
    const pushBuilt = existsSync(join(ROOT, "src", "native", "appPush.ts"))
    expect(item("Device or other IDs")?.collected.startsWith("Yes")).toBe(pushBuilt)
  })
})
