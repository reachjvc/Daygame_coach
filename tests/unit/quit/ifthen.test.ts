/** THE IF-THEN PLAN: WHICH MOMENTS IT SHOWS, WHAT IT OFFERS TO DO THERE, WHAT IT KEEPS (src/quit/ifthen/core.ts). */
import { describe, expect, it } from "vitest"
import {
  GOOD_MAX,
  MAX_OWN,
  MAX_PICKS,
  MAX_STORY_MOMENTS,
  MIN_MOMENTS,
  addOwn,
  bunchesFor,
  chosenMoment,
  cleanPlan,
  cleanText,
  helpedItems,
  meter,
  momentsFor,
  picksOf,
  pulledLine,
  removeOwn,
  seedFromOld,
  storyGlance,
  storyMoments,
  tilesFor,
  togglePick,
  type PlanBox,
} from "@/src/quit/ifthen/core"
import insteads from "@/src/quit/ifthen/insteads.json"
import { emptyStory, emptyTry, parseStory, storyForPlan, type Story, type StoryTry } from "@/src/quit/story/core"

const ADDICTIONS = ["nicotine", "alcohol", "weed", "porn", "phone", "gambling", "gaming", "other"]
const fresh = (): PlanBox => ({ picks: {}, own: [], old: [] })
const aTry = (over: Partial<StoryTry>): StoryTry => ({ ...emptyTry(), ...over })
const aStory = (tries: StoryTry[]): Story => ({ ...emptyStory(), tried: "2-5", tries })
const planOf = (tries: StoryTry[]) => storyForPlan(aStory(tries))
const blank = (ids: string[] = [], own = "") => ({ ids, own })

describe("the researched things to do instead", () => {
  it.each(ADDICTIONS)("%s has the six kinds, each with lines to pick", (add) => {
    const kinds = bunchesFor(add)
    expect(kinds.map((k) => k.id)).toEqual(["move", "mouth", "hands", "mind", "people", "scene"])
    expect(kinds.filter((k) => k.items.length >= 3).length).toBeGreaterThanOrEqual(4)
  })

  it("falls back to the general set for an addiction it does not know", () => {
    expect(bunchesFor("something-new")).toBe(bunchesFor("other"))
  })

  it("never offers a smoker's line to anyone but nicotine users", () => {
    for (const add of ADDICTIONS.filter((a) => a !== "nicotine")) {
      const words = bunchesFor(add).flatMap((k) => k.items.map((i) => i.t))
      expect(words.filter((t) => /cigar|smok/i.test(t)), add).toEqual([])
    }
  })

  it("keeps every line short enough to sit on a tab or a pick", () => {
    const all = Object.values(insteads as Record<string, { items: { t: string }[] }[]>).flatMap((g) => g.flatMap((k) => k.items.map((i) => i.t)))
    expect(all.length).toBeGreaterThan(150)
    expect(all.filter((t) => t.length > 60)).toEqual([])
  })
})

describe("the moments on the tabs", () => {
  it.each(ADDICTIONS)("gives %s the least number of moments with no story and no choice", (add) => {
    const ms = momentsFor(add, [], null)
    expect(ms).toHaveLength(MIN_MOMENTS)
    expect(ms.every((m) => m.from === "default" && m.iff && m.tab)).toBe(true)
  })

  it("does not add defaults when the smoker ticked enough moments himself", () => {
    const chosen = ["after-food", "coffee", "stress"].map((id) => chosenMoment(id, id, `I am ${id}`))
    expect(momentsFor("nicotine", chosen, null).map((m) => m.id)).toEqual(["after-food", "coffee", "stress"])
  })

  it("puts the smoker's own moments first, then what pulled him back", () => {
    const chosen = [chosenMoment("coffee", "With coffee", "I'm having a coffee")]
    const fp = planOf([aTry({ where: blank(["alone"]), feel: blank(["lonely"]) })])
    expect(momentsFor("nicotine", chosen, fp).map((m) => m.id)).toEqual(["coffee", "alone-home", "lonely"])
  })

  it("makes a moment of each thing that pulled him back, the one in most tries first", () => {
    const fp = planOf([aTry({ where: blank(["alone"]), feel: blank(["bored"]) }), aTry({ feel: blank(["bored"]) })])
    const ms = momentsFor("weed", [], fp)
    expect(ms[0]).toMatchObject({ id: "bored", from: "story", tries: [1, 2] })
    expect(ms[1]).toMatchObject({ id: "alone-home", from: "story", tries: [1] })
  })

  it("shows a moment once when his story and his own pick name the same one", () => {
    const chosen = [chosenMoment("stress", "Stressed", "I'm stressed")]
    const fp = planOf([aTry({ feel: blank(["stressed"]) })])
    const ms = momentsFor("nicotine", chosen, fp)
    expect(ms.filter((m) => m.id === "stress")).toHaveLength(1)
    expect(ms.find((m) => m.id === "stress")).toMatchObject({ from: "chosen", tries: [1] })
  })

  it("counts several lines that mean one moment as one, with every try that named it", () => {
    const fp = planOf([aTry({ where: blank(["friends"]) }), aTry({ where: blank(["night"]) })])
    const social = storyMoments(fp).filter((m) => m.id === "social")
    expect(social).toHaveLength(1)
    expect(social[0].tries).toEqual([1, 2])
  })

  it(`adds at most ${MAX_STORY_MOMENTS} moments from the story`, () => {
    const fp = planOf([aTry({ where: blank(["alone", "work", "late", "fight", "near"]), feel: blank(["stressed", "bored", "angry"]) })])
    expect(momentsFor("alcohol", [], fp).filter((m) => m.from === "story")).toHaveLength(MAX_STORY_MOMENTS)
  })

  it("words a moment he typed himself, with his own words after the 'If'", () => {
    const fp = planOf([aTry({ where: blank([], "at my sister's place"), feel: blank([], "like a failure"), think: blank([], "it's only one") })])
    const iffs = storyMoments(fp).map((m) => m.iff)
    expect(iffs).toContain("I'm at my sister's place")
    expect(iffs).toContain("I feel like a failure")
    expect(iffs).toContain("I tell myself it's only one")
  })

  it("shortens a long typed line on its tab but keeps the whole line after the 'If'", () => {
    const own = "in the car park behind the office after a very long shift"
    const m = storyMoments(planOf([aTry({ where: blank([], own) })]))[0]
    expect(m.tab.length).toBeLessThanOrEqual(22)
    expect(m.iff).toContain(own)
  })

  it("gives two typed lines in other letters two moments, not one", () => {
    const ms = storyMoments(planOf([aTry({ where: blank([], "ストレス"), feel: blank([], "Ärger") })]))
    expect(new Set(ms.map((m) => m.id)).size).toBe(2)
    expect(ms.every((m) => /^[A-Za-z0-9_-]{1,40}$/.test(m.id))).toBe(true)
  })

  it("makes no moment from 'didn't think, just did it'", () => {
    expect(storyMoments(planOf([aTry({ think: blank(["none"]) })]))).toEqual([])
  })

  it("is the same as no story for a story with no try told", () => {
    expect(momentsFor("porn", [], planOf([]))).toEqual(momentsFor("porn", [], null))
  })

  it("says how often a moment pulled him back, and nothing for any other", () => {
    const m = storyMoments(planOf([aTry({ feel: blank(["bored"]) }), aTry({ feel: blank(["bored"]) }), aTry({})]))[0]
    expect(pulledLine(m, 3)).toBe("This pulled you back in 2 of your 3 tries.")
    expect(pulledLine({ ...m, tries: [1, 2, 3] }, 3)).toBe("This pulled you back in all 3 of your tries.")
    expect(pulledLine({ ...m, tries: [] }, 3)).toBe("")
  })
})

describe("what the screen offers to do at a moment", () => {
  const moment = momentsFor("porn", [], null).find((m) => m.id === "late-night")!
  const base = { add: "porn", moment, helped: [] as string[], fit: [] as string[], own: [] as string[], noSmoke: false }

  it("lists the kinds, then his own last", () => {
    const ids = tilesFor(base).map((t) => t.id)
    expect(ids[ids.length - 1]).toBe("own")
    expect(ids.slice(0, -1).every((id) => ["move", "mouth", "hands", "mind", "people", "scene"].includes(id))).toBe(true)
  })

  it("puts what helped him before first and the smoker's lines for this moment second", () => {
    const ids = tilesFor({ ...base, helped: ["Go for a walk"], fit: ["Brush your teeth."] }).map((t) => t.id)
    expect(ids.slice(0, 2)).toEqual(["helped", "fit"])
  })

  it("shows no tile for what helped him before when nothing did", () => {
    expect(tilesFor(base).some((t) => t.id === "helped" || t.id === "fit")).toBe(false)
  })

  it("puts the lines that fit this moment first inside a kind", () => {
    const night = tilesFor(base).find((t) => t.id === "scene")!.items
    const sorted = bunchesFor("porn").find((k) => k.id === "scene")!.items.filter((i) => i.m.includes("late-night")).map((i) => i.t)
    expect(night.slice(0, 2).every((t) => sorted.includes(t))).toBe(true)
  })

  it("shows at most 8 lines of a kind", () => {
    expect(tilesFor(base).every((t) => t.items.length <= 8)).toBe(true)
  })

  it("hides a kind with fewer than 3 lines", () => {
    // porn has only two "eat or drink" lines
    expect(tilesFor(base).some((t) => t.id === "mouth")).toBe(false)
  })

  it("leaves out lines about smoke for someone who vapes", () => {
    const nic = { ...base, add: "nicotine", noSmoke: true, fit: ["Skip the cigarette after a meal."] }
    const lines = tilesFor(nic).flatMap((t) => t.items)
    expect(lines.filter((t) => /smok|cigar/i.test(t))).toEqual([])
    expect(tilesFor({ ...nic, noSmoke: false }).flatMap((t) => t.items).some((t) => /smok|cigar/i.test(t))).toBe(true)
  })

  it("hands over his own lines in the last tile", () => {
    expect(tilesFor({ ...base, own: ["Call my brother"] }).pop()!.items).toEqual(["Call my brother"])
  })
})

describe("what helped him before, as lines to tap", () => {
  it("turns what he tapped into what to do, with a capital letter, most repeated first", () => {
    const fp = planOf([aTry({ madeIds: ["told", "exercise"] }), aTry({ madeIds: ["exercise"] })])
    expect(helpedItems(fp)).toEqual(["Go for a walk or a run", "Text someone who knows"])
  })

  it("keeps his own words as he wrote them", () => {
    expect(helpedItems(planOf([aTry({ made: "Counting my days every morning" })]))).toEqual(["Counting my days every morning"])
  })

  it("leaves out what is no line to follow, such as deleting a dealer's number", () => {
    expect(helpedItems(planOf([aTry({ madeIds: ["dealer"] })]))).toEqual([])
  })

  it("is empty with no story", () => {
    expect(helpedItems(null)).toEqual([])
  })

  it("shortens his own long words so they fit a pick", () => {
    const long = "I told my whole family and my boss and we made a big plan together about the first two weeks ".repeat(2).trim()
    const [line] = helpedItems(planOf([aTry({ made: long })]))
    expect(line.length).toBeLessThanOrEqual(80)
  })
})

describe("his story in one glance", () => {
  it("is nothing when he told no try", () => {
    expect(storyGlance(null)).toBeNull()
    expect(storyGlance(planOf([]))).toBeNull()
  })

  it("holds the tries, the longest one, what helped and what pulled him back", () => {
    const g = storyGlance(planOf([aTry({ days: 14, madeIds: ["told"], where: blank(["alone"]) }), aTry({ days: 60 })]))!
    expect(g).toMatchObject({ tries: 2, longest: "2 months", helped: ["Told someone"], back: ["Home alone"] })
  })

  it("reads a story saved by Your story", () => {
    const saved = parseStory({ tried: "once", tries: [{ days: 7, madeIds: ["exercise"], where: { ids: ["late"], own: "" } }] })
    expect(storyGlance(storyForPlan(saved))).toMatchObject({ tries: 1, longest: "1 week" })
  })
})

describe("what he picked", () => {
  it("picks a line, puts it first, and takes it off again", () => {
    const box = fresh()
    togglePick(box, "bored", "Take a walk")
    togglePick(box, "bored", "Drink water")
    expect(picksOf(box, "bored")).toEqual(["Drink water", "Take a walk"])
    togglePick(box, "bored", "take a walk")
    expect(picksOf(box, "bored")).toEqual(["Drink water"])
  })

  it("keeps the picks of one moment apart from another", () => {
    const box = fresh()
    togglePick(box, "bored", "Take a walk")
    expect(picksOf(box, "stress")).toEqual([])
  })

  it(`refuses a pick past ${MAX_PICKS} and says so`, () => {
    const box = fresh()
    for (let i = 0; i < MAX_PICKS; i++) togglePick(box, "m", `line ${i}`)
    expect(togglePick(box, "m", "one more")).toBe(false)
    expect(picksOf(box, "m")).toHaveLength(MAX_PICKS)
  })

  it("keeps a line he typed for his other moments, and picks it for this one", () => {
    const box = fresh()
    expect(addOwn(box, "bored", "  Call my   brother ")).toBe("Call my brother")
    expect(box.own).toEqual(["Call my brother"])
    expect(picksOf(box, "bored")).toEqual(["Call my brother"])
    expect(picksOf(box, "stress")).toEqual([])
  })

  it("does not keep the same typed line twice, whatever the capitals", () => {
    const box = fresh()
    addOwn(box, "a", "Call my brother")
    addOwn(box, "b", "call my BROTHER")
    expect(box.own).toEqual(["Call my brother"])
    expect(picksOf(box, "b")).toEqual(["Call my brother"])
  })

  it("keeps nothing for an empty line", () => {
    const box = fresh()
    expect(addOwn(box, "a", "   ")).toBe("")
    expect(box.own).toEqual([])
  })

  it(`keeps at most ${MAX_OWN} typed lines`, () => {
    const box = fresh()
    for (let i = 0; i < MAX_OWN; i++) addOwn(box, "a", `line ${i}`)
    expect(addOwn(box, "a", "one too many")).toBe("")
    expect(box.own).toHaveLength(MAX_OWN)
  })

  it("deletes a typed line from the list and from every moment", () => {
    const box = fresh()
    addOwn(box, "a", "Call my brother")
    togglePick(box, "b", "Call my brother")
    removeOwn(box, "call my brother")
    expect(box.own).toEqual([])
    expect(picksOf(box, "a")).toEqual([])
    expect(picksOf(box, "b")).toEqual([])
  })

  it(`says 2-${GOOD_MAX} is great, ticks it from two picks, and says more is harder to remember`, () => {
    expect(meter(0).good).toBe(false)
    expect(meter(1).good).toBe(false)
    expect(meter(2).good).toBe(true)
    expect(meter(GOOD_MAX).good).toBe(true)
    expect(meter(GOOD_MAX + 1)).toEqual({ good: false, text: "2-5 is easier to remember when it counts." })
    expect(meter(0).text).toContain("2-5 alternatives is great")
  })
})

describe("reading back what was kept: nothing is trusted", () => {
  it.each([null, undefined, "x", 5, [], true])("reads %j as an empty plan", (raw) => {
    expect(cleanPlan(raw)).toEqual({ picks: {}, own: [], old: [] })
  })

  it("drops what is not text, empty, or twice, and cuts what is too long", () => {
    const box = cleanPlan({ own: ["ok", "OK", 5, "", "x".repeat(200)], picks: { bored: ["a", "A", null, "b"], "bad id!": ["z"] } })
    expect(box.own).toEqual(["ok", "x".repeat(60)])
    expect(box.picks).toEqual({ bored: ["a", "b"] })
    expect(box.old).toEqual([])
  })

  it("does not let a stored moment named __proto__ change how picks behave", () => {
    const box = cleanPlan(JSON.parse('{"picks":{"__proto__":["x"],"ok":["y"]}}'))
    expect(Object.keys(box.picks)).toEqual(["ok"])
    expect(Object.getPrototypeOf(box.picks)).toBe(Object.prototype)
  })

  it("keeps every line of a tile whole, so a pick of it is found again", () => {
    const long = ["Change the first ten minutes: shower first, or step outside without your nicotine and stay out for a while."]
    const t = tilesFor({ add: "nicotine", moment: null, helped: [], fit: long, own: [], noSmoke: false }).find((x) => x.id === "fit")!
    const box = fresh()
    togglePick(box, "m", t.items[0])
    expect(picksOf(box, "m")).toEqual(t.items)
  })

  it("keeps at most the allowed number of picks and typed lines", () => {
    const many = Array.from({ length: 100 }, (_, i) => `line ${i}`)
    const box = cleanPlan({ own: many, picks: { m: many } })
    expect(box.own).toHaveLength(MAX_OWN)
    expect(box.picks.m).toHaveLength(MAX_PICKS)
  })

  it("strips control letters and runs of spaces from a line", () => {
    expect(cleanText("a\u0000b \n\t c")).toBe("a b c")
  })
})

describe("the old one-pick-per-moment answers", () => {
  const old = { "m-stress": "Walk or take the stairs for a few minutes.", "s-stress": "Ten slow breaths before you decide anything.", "c-relax": "x" }

  it("become picks of the new screen for a smoker's moment", () => {
    const box = fresh()
    seedFromOld(box, "nicotine", "stress", old)
    expect(picksOf(box, "stress")).toEqual(["Walk or take the stairs for a few minutes.", "Ten slow breaths before you decide anything."])
  })

  it("are carried over once: not again after he took them off", () => {
    const box = fresh()
    seedFromOld(box, "nicotine", "stress", old)
    box.picks.stress = []
    seedFromOld(box, "nicotine", "stress", old)
    expect(picksOf(box, "stress")).toEqual([])
  })

  it("join what he already picked, and do not take his picks away", () => {
    const box = fresh()
    togglePick(box, "stress", "Take a walk")
    seedFromOld(box, "nicotine", "stress", old)
    expect(picksOf(box, "stress")).toContain("Take a walk")
    expect(picksOf(box, "stress")).toHaveLength(3)
  })

  it("bring in a line the slip screen adds later, once", () => {
    const box = fresh()
    seedFromOld(box, "nicotine", "stress", { "m-stress": "Take a walk" })
    seedFromOld(box, "nicotine", "stress", { "m-stress": "Take a walk", "s-stress": "Call a friend" })
    seedFromOld(box, "nicotine", "stress", { "m-stress": "Take a walk", "s-stress": "Call a friend" })
    expect(picksOf(box, "stress")).toEqual(["Take a walk", "Call a friend"])
  })

  it("are not used for anyone but smokers, whose moments they were", () => {
    const box = fresh()
    seedFromOld(box, "weed", "stress", old)
    expect(picksOf(box, "stress")).toEqual([])
  })

  it("are skipped when they cannot be read", () => {
    const box = fresh()
    seedFromOld(box, "nicotine", "stress", "nonsense")
    expect(box.picks).toEqual({})
  })
})
