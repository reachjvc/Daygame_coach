/** THE IF-THEN PLAN: WHICH MOMENTS IT SHOWS, WHAT IT OFFERS TO DO THERE, WHAT IT KEEPS (src/quit/ifthen/core.ts). */
import { describe, expect, it } from "vitest"
import {
  GOOD_MAX,
  MAX_OWN,
  MAX_TEXT,
  MAX_PICKS,
  MAX_STORY_MOMENTS,
  MIN_MOMENTS,
  addOwn,
  bunchesFor,
  chosenMoment,
  cleanPlan,
  cleanText,
  helpedFor,
  helpedItems,
  inferTags,
  shortName,
  ACTION_WORDS,
  expectedFor,
  fitLines,
  forward,
  momentLines,
  sameKey,
  usingWord,
  meter,
  momentsFor,
  nextMoment,
  picksOf,
  pulledLine,
  removeOwn,
  seedFromOld,
  storyGlance,
  storyMoments,
  tilesFor,
  togglePick,
  type Moment,
  type PlanBox,
} from "@/src/quit/ifthen/core"
import insteads from "@/src/quit/ifthen/insteads.json"
import options from "@/src/quit/story/options.json"
import { emptyStory, emptyTry, parseStory, storyForPlan, type Story, type StoryTry } from "@/src/quit/story/core"

const ADDICTIONS = ["nicotine", "alcohol", "weed", "porn", "phone", "gambling", "gaming", "other"]
const fresh = (): PlanBox => ({ picks: {}, own: [], old: [] })
const aTry = (over: Partial<StoryTry>): StoryTry => ({ ...emptyTry(), ...over })
const aStory = (tries: StoryTry[]): Story => ({ ...emptyStory(), tried: "2-5", tries })
const planOf = (tries: StoryTry[]) => storyForPlan(aStory(tries))
const blank = (ids: string[] = [], own = "") => ({ ids, own })
/** Tom, 28, weed: three tries (the review's test user) */
const TOM = planOf([
  aTry({ age: 24, days: 21, made: "Holiday with my parents for 3 weeks, there was none there", madeIds: ["trip"], where: blank(["night", "friends"]), feel: blank(["good"]), think: blank(["one"]) }),
  aTry({ age: 26, days: 60, made: "Deleted my dealer's number and went to the gym every day", madeIds: ["decided"], where: blank(["alone"]), feel: blank(["bored"]), think: blank(["deserve"]) }),
  aTry({ age: 27, days: 9, made: "Told my girlfriend Lisa", madeIds: ["told"], where: blank([], "awake in bed at 2am"), feel: blank([], "restless, couldn't sleep"), think: blank(["notbad"]) }),
])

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
    expect(m.tab.length).toBeLessThanOrEqual(26)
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

  it("never offers his own words as a thing to do, only as the reminder", () => {
    expect(helpedItems(TOM)).not.toContain("Holiday with my parents for 3 weeks, there was none there")
    expect(helpedItems(planOf([aTry({ made: "Counting my days every morning" })]))).toEqual([])
    expect(storyGlance(TOM)!.helped).toContain("Holiday with my parents")
  })

  it("offers the action that his own words name", () => {
    const mark = planOf([aTry({ made: "Charged my phone in the kitchen and ran every morning" })])
    expect(helpedItems(mark, "porn")).toEqual(["Go for a walk or a run", "Put my phone in another room"])
  })

  it("offers no action that does not fit his addiction", () => {
    const patch = planOf([aTry({ made: "I used patches for a month" })])
    expect(helpedItems(patch, "nicotine")).toEqual(["Use a gum or lozenge"])
    expect(helpedItems(patch, "porn")).toEqual([])
  })

  it("has a plan action for every action word", () => {
    const thens = new Set(options.made.map((o: { id: string; then?: string }) => (o.then ? o.id : "")))
    expect(ACTION_WORDS.filter(([, id]) => !thens.has(id))).toEqual([])
  })

  it("leaves out what is no line to follow, such as deleting a dealer's number", () => {
    expect(helpedItems(planOf([aTry({ madeIds: ["dealer"] })]))).toEqual([])
  })

  it("leaves out what got him started, a trip or getting it out of the house: no moment is a time to do that (his note, 21 Dec)", () => {
    const start = planOf([aTry({ made: "Parents trip, I decided on it", madeIds: ["trip", "rid"] }), aTry({ made: "I threw it all out and went on holiday" })])
    expect(helpedItems(start, "weed")).toEqual(["Remind myself I've decided"])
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

describe("what helped him, only the ones that fit this moment", () => {
  const tom = helpedItems(TOM, "weed")
  const night = storyMoments(TOM).find((m) => m.id === "social")!
  const bed = storyMoments(TOM).find((m) => m.tab === "Awake in bed at 2am")!

  it("never offers the trip, which is how he started, at a night out", () => {
    expect(tom).not.toContain("Plan a trip or a stay where I can't")
    expect(helpedFor(tom, night)).not.toContain("Plan a trip or a stay where I can't")
  })

  it("offers texting someone when he is awake in bed, and the walk a night out has no room for is left out of it", () => {
    expect(helpedFor(tom, bed)).toContain("Text someone who knows")
    expect(helpedFor(tom, bed)).not.toContain("Go for a walk or a run")
  })

  it("drops what does not fit the moment, and keeps the order of the rest by how well they fit", () => {
    const list = helpedFor(["Go for a walk or a run", "Text someone who knows", "Put my phone in another room"], bed)
    expect(list).toEqual(["Text someone who knows", "Put my phone in another room"])
  })

  it("keeps everything for a moment he typed that has no tags", () => {
    const own = { ...night, tags: [] }
    expect([...helpedFor(tom, own)].sort()).toEqual([...tom].sort())
  })

  it("is the order he repeated them with no moment", () => {
    expect(helpedFor(tom, null)).toEqual(tom)
  })
})

describe("the order of the things to do in a kind", () => {
  const move = (m: Moment) => tilesFor({ add: "weed", moment: m, helped: [], fit: [], own: [], noSmoke: false }).find((t) => t.id === "move")!.items
  const night = storyMoments(TOM).find((m) => m.id === "social")!
  const bed = storyMoments(TOM).find((m) => m.tab === "Awake in bed at 2am")!

  it("starts with going outside for a night out, not stretching before bed", () => {
    expect(move(night).slice(0, 2)).toEqual(["Go for a walk", "Go for a run"])
    expect(move(night).slice(0, 3)).not.toContain("Stretch before bed")
  })

  it("starts with winding down for awake in bed", () => {
    expect(move(bed)[0]).toBe("Stretch before bed")
  })
})

describe("what a typed moment is about", () => {
  it("knows awake in bed at 2am is about sleep and the night", () => {
    expect(inferTags("awake in bed at 2am")).toEqual(expect.arrayContaining(["sleep", "late-night"]))
  })

  it("knows nothing about words it has no rule for", () => {
    expect(inferTags("zzz qqq")).toEqual([])
  })
})

describe("a short name for a typed line", () => {
  it("keeps a short line whole", () => {
    expect(shortName("Restless, couldn't sleep")).toBe("Restless, couldn't sleep")
  })

  it("cuts a long sentence at the first part, never in the middle of a word", () => {
    expect(shortName("Holiday with my parents for 3 weeks, there was none there")).toBe("Holiday with my parents")
  })

  it("never ends with a dangling word or three dots", () => {
    const name = shortName("in the car park behind the office after a very long shift")
    expect(name).not.toMatch(/\u2026|\.\.\.|\b(the|of|at|and)$/i)
    expect(name.length).toBeLessThanOrEqual(26)
  })

  it("does not end on a word like 'every'", () => {
    expect(shortName("Counting my days every morning")).toBe("Counting my days")
  })

  it("keeps one very long word whole", () => {
    expect(shortName("Supercalifragilisticexpialidocious")).toBe("Supercalifragilisticexpialidocious")
  })

  it("drops the bracket part of a tapped line", () => {
    expect(shortName("Somewhere I couldn't (a trip, family)")).toBe("Somewhere I couldn't")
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

  it("keeps a line typed under a kind with that kind, also after a reload, until he deletes it", () => {
    const box = fresh()
    addOwn(box, "bored", "Fix my bike", "hands")
    const again = cleanPlan(JSON.parse(JSON.stringify(box)))
    const hands = (b: PlanBox) => tilesFor({ add: "weed", moment: null, helped: [], fit: [], own: b.own, ownIn: b.ownIn, noSmoke: false }).filter((t) => t.items.includes("Fix my bike")).map((t) => t.id)
    expect(hands(again)).toEqual(["hands", "own"])
    removeOwn(again, "Fix my bike")
    expect(hands(again)).toEqual([])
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
    expect(box.own).toEqual(["ok", "x".repeat(MAX_TEXT)])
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

/* ---------- his notes of 21 Dec: forward-looking moments, merged, a longer line, good lines for every moment ---------- */

/** His own story: typed lines that read like the past, and one he tapped that says the same thing. */
const HIS_NOTE = planOf([
  aTry({ where: blank([], "at a party"), feel: blank([], "too much work"), think: blank(["deserve"], "i would just stop") }),
  aTry({ where: blank(["friends"], "that i deserved it"), feel: blank([], "Too much work!") }),
])

describe("the moments pulled in from his past tries look ahead", () => {
  it("says a typed line in the present: 'that i deserved it' is 'I deserve it'", () => {
    expect(forward("that i deserved it")).toBe("I deserve it")
    expect(forward("i was stressed")).toBe("I am stressed")
  })

  it("makes 'that i deserved it' and the tapped 'I deserve it' one moment (merged, not two)", () => {
    const labels = storyMoments(HIS_NOTE).map((m) => m.label)
    expect(labels.filter((l) => /deserve/i.test(l))).toEqual(["\u201cI deserve it\u201d"])
  })

  it("makes 'too much work' and 'Too much work!' one moment, told in 2 tries", () => {
    const work = storyMoments(HIS_NOTE).filter((m) => /too much work/i.test(m.label))
    expect(work).toHaveLength(1)
    expect(work[0].tries).toEqual([1, 2])
  })

  it("keeps a moment he typed whole, with a capital, and nothing in the past tense that the page can change", () => {
    const labels = storyMoments(HIS_NOTE).map((m) => m.label)
    expect(labels).toContain("At a party")
    expect(labels).toContain("Friends who use")
    expect(labels.join(" ")).not.toMatch(/\bwere\b|\bdeserved\b/)
  })

  it("treats the same words in a different order, or with filler, as the same", () => {
    expect(sameKey("home alone")).toBe(sameKey("Alone at home!"))
    expect(sameKey("friends were using")).toBe(sameKey("friends using"))
    expect(sameKey("too much work")).not.toBe(sameKey("work"))
  })
})

describe("good lines for every moment, for every addiction", () => {
  const MOMENTS = [...ADDICTIONS.flatMap((a) => expectedFor(a)), ...storyMoments(TOM)]

  it.each(ADDICTIONS)("%s gets at least 4 lines for every moment it can have", (add) => {
    for (const m of MOMENTS) expect(momentLines(add, m).length, `${add} / ${m.id}`).toBeGreaterThanOrEqual(4)
  })

  it("gives even a moment he typed, with no tags, lines for any craving", () => {
    expect(momentLines("weed", { id: "o-x", tab: "x", label: "x", iff: "x", tags: [], from: "chosen", tries: [] }).length).toBeGreaterThanOrEqual(4)
  })

  it("has the line from his note first at a party, for a vaper: tell the people there I'm not vaping", () => {
    const party = storyMoments(planOf([aTry({ where: blank(["night"]) })]))[0]
    expect(momentLines("nicotine", party, ["vape"])[0]).toBe("Tell the people there that I'm not vaping tonight")
  })

  it("says what he is not doing in the words of his addiction", () => {
    expect(usingWord("nicotine", ["vape"])).toBe("vaping")
    expect(usingWord("nicotine", ["cigarettes"])).toBe("smoking")
    expect(usingWord("nicotine", ["vape", "cigarettes"])).toBe("using nicotine")
    expect(usingWord("alcohol")).toBe("drinking")
    expect(usingWord("something-new")).toBe("doing it")
  })

  it.each(ADDICTIONS.filter((a) => a !== "nicotine"))("%s is never offered a line about smoke or nicotine", (add) => {
    for (const m of MOMENTS) expect(momentLines(add, m).join(" "), `${add} / ${m.id}`).not.toMatch(/smok|vap|nicotine|cigar/i)
  })

  it("has no line over the most a pick can hold, and no left-over {placeholder}", () => {
    for (const add of ADDICTIONS) for (const m of MOMENTS) for (const t of momentLines(add, m)) {
      expect(t.length).toBeLessThanOrEqual(MAX_TEXT)
      expect(t).not.toMatch(/[{}]/)
    }
  })

  it("puts a smoker's researched lines for the moment first, then ours, each once", () => {
    const m = expectedFor("nicotine").find((x) => x.id === "coffee")!
    const lines = fitLines("nicotine", m, ["cigarettes"], ["Drink it somewhere else."])
    expect(lines[0]).toBe("Drink it somewhere else")
    expect(new Set(lines.map((l) => l.toLowerCase())).size).toBe(lines.length)
    expect(lines.length).toBeGreaterThan(3)
  })
})

describe("a line he types for his plan", () => {
  it("can be long enough for 'then I will tell the people at the party that I will not be vaping any more' (his note: it ran out)", () => {
    const line = "tell the people at the party that I will not be vaping any more tonight, thanks"
    expect(line.length).toBeGreaterThan(60)
    const box = fresh()
    expect(addOwn(box, "social", line)).toBe(line)
    expect(cleanPlan(JSON.parse(JSON.stringify(box))).picks.social).toEqual([line])
  })

  it("still cuts a line at the most", () => {
    expect(cleanText("x".repeat(500), MAX_TEXT)).toHaveLength(MAX_TEXT)
    expect(addOwn(fresh(), "social", "y".repeat(500))).toHaveLength(MAX_TEXT)
  })
})

describe("the moment Next goes to", () => {
  const ms = [{ id: "a" }, { id: "b" }, { id: "c" }]
  const none = new Set<string>()

  it("is the next one without picks", () => {
    expect(nextMoment({ ...fresh(), picks: { b: ["Walk"] } }, ms, 0, none)?.id).toBe("c")
  })

  it("comes back to an earlier one he has not seen", () => {
    expect(nextMoment(fresh(), ms, 2, new Set(["c"]))?.id).toBe("a")
  })

  it("is nothing once the others were shown, even when he left them empty", () => {
    expect(nextMoment(fresh(), ms, 2, new Set(["a", "b", "c"]))).toBeNull()
  })
})
