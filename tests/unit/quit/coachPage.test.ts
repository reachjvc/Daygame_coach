// @vitest-environment node
/**
 * "TALK TO A COACH" PAGE DATA: the price and the guarantee are his decision and live in one place
 * (src/quit/data/offer.json, coaching.json); the page gets them from the build, never from a copy of its own.
 */
import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { SRC, buildData } from "@/scripts/quit/build-page.mjs"
import coaching from "@/src/quit/data/coaching.json"
import offer from "@/src/quit/data/offer.json"

const page = JSON.parse(buildData()) as { coach: Record<string, unknown> & { offer: unknown; coaching: unknown } }
const words = JSON.parse(readFileSync(path.join(SRC, "data/coach.json"), "utf8")) as Record<string, unknown>

describe("the coach part of the page's data", () => {
  it("carries offer.json exactly as it is (price, days, guarantee line)", () => {
    expect(page.coach.offer).toEqual(offer)
  })

  it("carries coaching.json exactly as it is (the call and the check-in lines)", () => {
    expect(page.coach.coaching).toEqual(coaching)
  })

  it("keeps the price out of its own words, so changing offer.json changes the page", () => {
    expect(JSON.stringify(words)).not.toMatch(/\$\s?\d/)
    expect(JSON.stringify(words)).not.toContain(String(offer.coachingPriceUsd))
  })

  it("names no one addiction on the screens (it works for every addiction)", () => {
    const screens: Record<string, unknown> = { ...words }
    delete screens.faq
    expect(JSON.stringify(screens)).not.toMatch(/nicotine|vape|cigarette|smok/i)
  })

  it("holds a consent wording the server and the table both accept", () => {
    const about = words.about as { consentId: string; consent: string }
    expect(about.consentId).toMatch(/^coach-v[0-9]+$/)
    expect(about.consent.length).toBeGreaterThanOrEqual(20)
    expect(about.consent.length).toBeLessThanOrEqual(600)
  })

  it("has an FAQ that says it is not medical help", () => {
    const faq = words.faq as { items: { q: string; a: string }[] }
    expect(faq.items.some((i) => /medical/i.test(i.q) && /^No\b/.test(i.a))).toBe(true)
  })
})
