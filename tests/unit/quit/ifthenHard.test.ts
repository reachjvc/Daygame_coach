/**
 * THE SCREEN BEFORE THE IF-THEN PLAN: "Which moments will be hardest in your first weeks?" (src/quit/ifthen/core.ts).
 * His ask (21 Dec): not "when do you usually use it" (he uses it all the time, so every moment fits), but the hard moments
 * he expects, with what pulled him back in past tries (Your story) used first, and a plan for each.
 */
import { describe, expect, it } from "vitest"
import {
  MAX_HARD_OWN,
  STORY_TICKED,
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

/** Tom, 28, weed: the review's test user. Nothing repeats across his tries except what is typed. */
const TOM = planOf([
  aTry({ where: blank(["night", "friends"]), feel: blank(["good"]), think: blank(["one"]) }),
  aTry({ where: blank(["alone"]), feel: blank(["bored"]), think: blank(["deserve"]) }),
  aTry({ where: blank([], "awake in bed at 2am"), feel: blank([], "restless, couldn't sleep"), think: blank(["notbad"]) }),
])
/** a story where one place and one feeling came back in two tries */
const REPEAT = planOf([
  aTry({ where: blank(["alone"]), feel: blank(["bored"]), think: blank(["one"]) }),
  aTry({ where: blank(["alone"]), feel: blank(["bored"]), think: blank(["deserve"]) }),
  aTry({ where: blank(["night"]), feel: blank(["lonely"]), think: blank(["one"]) }),
])

describe("what he told himself", () => {
  it("is listed on the screen with the places and the feelings, in quotes", () => {
    const labels = storyRows(fresh(), TOM).map((r) => r.m.label)
    expect(labels).toEqual(expect.arrayContaining(["\u201cJust one\u201d", "\u201cI deserve it\u201d", "\u201cNot that bad\u201d"]))
  })

  it("lists every moment of his story, and ticks all of them while there are up to 6 (his note, 21 Dec: not everything he entered was ticked)", () => {
    const rows = storyRows(fresh(), REPEAT)
    expect(rows).toHaveLength(6)
    expect(rows.every((r) => r.on)).toBe(true)
  })

  it("ticks the 6 told most often when there are more, and he ticks the rest himself", () => {
    const rows = storyRows(fresh(), TOM)
    expect(rows.length).toBeGreaterThan(STORY_TICKED)
    expect(rows.filter((r) => r.on)).toHaveLength(STORY_TICKED)
  })

  it("lets him tick one that was not ticked, and the plan gets a tab for it", () => {
    const h = fresh()
    markOffered(h, TOM)
    const last = storyRows(h, TOM).find((r) => !r.on)!
    toggleHard(h, last.m.id)
    expect(planMoments("weed", h, TOM).map((m) => m.label)).toContain(last.m.label)
  })

  it("has no tab for a moment he did not tick", () => {
    const h = fresh()
    markOffered(h, TOM)
    expect(planMoments("weed", h, TOM).map((m) => m.id)).not.toContain("t-notbad")
  })
})

describe("the names of typed moments", () => {
  it("are whole, never cut off in the middle", () => {
    const names = storyRows(fresh(), TOM).map((r) => r.m.label)
    expect(names).toContain("Restless, can't sleep")
    expect(names.some((n) => n.includes("\u2026"))).toBe(false)
  })

  it("are short for a long typed sentence, and the whole sentence stays after the 'If'", () => {
    const long = "in the car park behind the office after a very long shift"
    const m = storyRows(fresh(), planOf([aTry({ where: blank([], long) })]))[0].m
    expect(m.label.length).toBeLessThanOrEqual(26)
    expect(m.iff).toBe(`I'm ${long}`)
  })

  it("are short for a long moment he types on the screen itself", () => {
    const m = ownMoment("when my flatmate leaves the house and I am on my own all evening")
    expect(m.tab.length).toBeLessThanOrEqual(26)
    expect(m.iff).toContain("on my own all evening")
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
