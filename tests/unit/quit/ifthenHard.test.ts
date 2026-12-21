/**
 * THE SCREEN BEFORE THE IF-THEN PLAN: "Which moments will be hardest in your first weeks?" (src/quit/ifthen/core.ts).
 * His ask (21 Dec): not "when do you usually use it" (he uses it all the time, so every moment fits), but the hard moments
 * he expects, with what pulled him back in past tries (Your story) used first, and a plan for each.
 */
import { describe, expect, it } from "vitest"
import {
  MAX_HARD_OWN,
  addHardOwn,
  cleanHard,
  expectedFor,
  expectedRows,
  hardFromOld,
  markOffered,
  momentsFor,
  ownMoment,
  planMoments,
  removeHardOwn,
  storyRows,
  toggleHard,
  type HardBox,
} from "@/src/quit/ifthen/core"
import { emptyStory, emptyTry, storyForPlan, type StoryTry } from "@/src/quit/story/core"

const ADDICTIONS = ["nicotine", "alcohol", "weed", "porn", "phone", "gambling", "gaming", "other"]
const aTry = (over: Partial<StoryTry>): StoryTry => ({ ...emptyTry(), ...over })
const planOf = (tries: StoryTry[]) => storyForPlan({ ...emptyStory(), tried: "2-5", tries })
const blank = (ids: string[] = [], own = "") => ({ ids, own })
const fresh = (): HardBox => ({ picks: [], own: [], offered: [] })
/** his own story: back after a party, and after seeing a friend take snus */
const HIS = planOf([aTry({ where: blank(["night"]) }), aTry({ where: blank([], "seeing a friend take snus") })])

describe("what the screen offers", () => {
  it.each(ADDICTIONS)("gives %s six expected moments, each with words to tick and words after the 'If'", (add) => {
    const ms = expectedFor(add)
    expect(ms).toHaveLength(6)
    expect(ms.every((m) => m.label && m.iff && m.tab)).toBe(true)
  })

  it("offers no smoke or nicotine moment to anyone but a nicotine user", () => {
    for (const add of ADDICTIONS.filter((a) => a !== "nicotine")) {
      expect(expectedFor(add).map((m) => m.label + m.iff).join(" "), add).not.toMatch(/smok|vape|nicotine/i)
    }
  })

  it("shows what pulled him back, in his own words, ticked before he touches anything", () => {
    const rows = storyRows(fresh(), HIS)
    expect(rows.map((r) => r.m.label)).toEqual(["A party or night out", "Seeing a friend take snus"])
    expect(rows.every((r) => r.on)).toBe(true)
  })

  it("does not offer an expected moment again when his story already names it", () => {
    const fp = planOf([aTry({ feel: blank(["stressed"]) })])
    expect(expectedRows("nicotine", fresh(), fp).map((r) => r.m.id)).not.toContain("stress")
  })
})

describe("what he ticks", () => {
  it("keeps an untick of a story moment once the screen has shown it", () => {
    const h = fresh()
    markOffered(h, HIS)
    toggleHard(h, "social")
    expect(storyRows(h, HIS).find((r) => r.m.id === "social")?.on).toBe(false)
  })

  it("ticks a story moment told after his last visit", () => {
    const h = fresh()
    markOffered(h, planOf([aTry({ where: blank(["night"]) })]))
    const later = planOf([aTry({ where: blank(["night"]) }), aTry({ feel: blank(["bored"]) })])
    expect(storyRows(h, later).find((r) => r.m.id === "bored")?.on).toBe(true)
  })

  it("keeps a typed moment once, and at most a few", () => {
    const h = fresh()
    expect(addHardOwn(h, "  a friend lights up  ")).toBe("a friend lights up")
    expect(addHardOwn(h, "A friend lights up")).toBe("")
    for (let i = 0; i < 10; i++) addHardOwn(h, `moment ${i}`)
    expect(h.own).toHaveLength(MAX_HARD_OWN)
    removeHardOwn(h, "a friend lights up")
    expect(h.own).not.toContain("a friend lights up")
  })

  it("trusts nothing read back", () => {
    expect(cleanHard("x")).toEqual(fresh())
    expect(cleanHard({ picks: ["ok", 3, "bad id!", "ok"], own: ["a", 5], offered: null })).toEqual({ picks: ["ok"], own: ["a"], offered: [] })
  })

  it("carries a smoker's old ticks over, only the ones it knows", () => {
    expect(hardFromOld(["coffee", "nope", 7]).picks).toEqual(["coffee"])
  })
})

describe("the tabs of the plan", () => {
  it("are what pulled him back first, then what he expects, then his own words", () => {
    const h = fresh()
    markOffered(h, HIS)
    toggleHard(h, "coffee")
    addHardOwn(h, "a friend lights up")
    const ms = planMoments("nicotine", h, HIS)
    expect(ms.map((m) => m.label)).toEqual(["A party or night out", "Seeing a friend take snus", "With a coffee", "A friend lights up"])
    expect(ms[0].tries).toEqual([1])
  })

  it("put his typed words after the 'If'", () => {
    expect(ownMoment("A friend lights up").iff).toBe("a friend lights up")
    expect(ownMoment("I see someone vape").iff).toBe("I see someone vape")
  })

  it("are the older moments until he has used the screen", () => {
    expect(planMoments("weed", fresh(), HIS)).toEqual(momentsFor("weed", [], HIS))
  })

  it("fall back to the older moments when he unticked everything", () => {
    const h = fresh()
    markOffered(h, HIS)
    h.picks = []
    expect(planMoments("weed", h, HIS)).toEqual(momentsFor("weed", [], HIS))
  })
})
