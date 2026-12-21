/** WHAT "YOUR STORY" KEEPS, HOW IT IS READ BACK, AND WHAT THE IF-THEN PLAN GETS (src/quit/story/core.ts). */
import { describe, expect, it } from "vitest"
import { parseSaveRequest } from "@/src/quit/answers"
import options from "@/src/quit/story/options.json"
import {
  MAX_BLANK_OWN,
  MAX_DAYS,
  MAX_LIST,
  MAX_MADE,
  MAX_TRIES,
  STORY_KEY,
  agesFit,
  tryAgeFits,
  blankWords,
  emptyBlank,
  emptyStory,
  emptyTry,
  fmtDays,
  isFilled,
  learned,
  optionsFor,
  parseAge,
  parseDays,
  parseStories,
  parseStory,
  parseStoryText,
  parseTriedN,
  readStories,
  readStory,
  storyForPlan,
  storyText,
  triedTile,
  tryLessons,
  tryTag,
  type Story,
  type StoryTry,
} from "@/src/quit/story/core"

const aTry = (over: Partial<StoryTry>): StoryTry => ({ ...emptyTry(), ...over })
const aStory = (over: Partial<Story>): Story => ({ ...emptyStory(), ...over })

describe("parseStory: nothing from storage is trusted", () => {
  it.each([null, undefined, "x", 5, [], true])("reads %j as an empty story", (raw) => {
    expect(parseStory(raw)).toEqual(emptyStory())
  })

  it("keeps good values as they are", () => {
    const s = aStory({ tried: "2-5", first: 15, habit: 18, now: 29, tries: [aTry({ age: 19, days: 45, made: "a trip", madeIds: ["trip"], where: { ids: ["alone"], own: "at home" } })] })
    expect(parseStory(JSON.parse(JSON.stringify(s)))).toEqual(s)
  })

  it("drops an age outside 5 to 99 and a length outside 1 to 18250 days, and keeps only whole numbers", () => {
    const t = parseStory({ first: 4, habit: 100, now: 29.5, tries: [{ age: 4, days: 0 }, { age: 99, days: MAX_DAYS }, { age: 20, days: MAX_DAYS + 1 }, { days: 2.5 }] })
    expect([t.first, t.habit, t.now]).toEqual([null, null, null])
    expect(t.tries.map((x) => [x.age, x.days])).toEqual([[null, null], [99, MAX_DAYS], [20, null], [null, null]])
  })

  it("reads an unknown 'tried' answer as no answer", () => {
    expect(parseStory({ tried: "lots" }).tried).toBeNull()
    expect(parseStory({ tried: "10+" }).tried).toBe("10+")
  })

  it("keeps at most 30 tries", () => {
    expect(parseStory({ tries: Array.from({ length: MAX_TRIES + 5 }, () => ({ days: 3 })) }).tries).toHaveLength(MAX_TRIES)
  })

  it("cuts his own words to their limits, and a list of ids to 12 different ones", () => {
    const t = parseStory({ tries: [{ made: "x".repeat(MAX_MADE + 50), where: { own: "y".repeat(MAX_BLANK_OWN + 9) }, madeIds: Array.from({ length: 30 }, (_, i) => `id${i}`).concat("id0") }] }).tries[0]
    expect(t.made).toHaveLength(MAX_MADE)
    expect(t.where.own).toHaveLength(MAX_BLANK_OWN)
    expect(t.madeIds).toHaveLength(MAX_LIST)
    expect(new Set(t.madeIds).size).toBe(t.madeIds.length)
  })

  it("ignores ids that are not text", () => {
    expect(parseStory({ tries: [{ madeIds: ["trip", 7, null, "", { a: 1 }] }] }).tries[0].madeIds).toEqual(["trip"])
  })
})

describe("stories of several kinds of user", () => {
  it("keeps each kind of user's story apart", () => {
    const all = parseStories({ weed: { tried: "once" }, nicotine: { tried: "no" } })
    expect([all.weed.tried, all.nicotine.tried]).toEqual(["once", "no"])
  })

  it("ignores a key that is not a kind of user", () => {
    expect(Object.keys(parseStories({ weed: {}, "../x": {}, Weed: {}, "": {} }))).toEqual(["weed"])
  })

  it("keeps at most 12 kinds of user", () => {
    const many = Object.fromEntries("abcdefghijklmnop".split("").map((c) => [c + c, {}]))
    expect(Object.keys(parseStories(many))).toHaveLength(12)
  })

  it("saves and reads back the same stories", () => {
    const all = { weed: aStory({ tried: "2-5", tries: [aTry({ days: 7 })] }), alcohol: aStory({ first: 16 }) }
    expect(parseStoryText(storyText(all))).toEqual(all)
  })

  it("reads no stories from text that is missing or broken", () => {
    expect(parseStoryText(null)).toEqual({})
    expect(parseStoryText("{not json")).toEqual({})
    expect(parseStoryText('{"stories":[1]}')).toEqual({})
  })
})

describe("reading the answers the server holds (for the next tool)", () => {
  const answers = { qf4: '{"add":"weed"}', [STORY_KEY]: storyText({ weed: aStory({ tried: "once", tries: [aTry({ days: 30 })] }) }) }

  it("finds a story by kind of user", () => {
    expect(readStory(answers, "weed").tries[0].days).toBe(30)
    expect(Object.keys(readStories(answers))).toEqual(["weed"])
  })

  it("gives an empty story for a kind of user with none, and for no answers at all", () => {
    expect(readStory(answers, "porn")).toEqual(emptyStory())
    expect(readStory(null, "weed")).toEqual(emptyStory())
    expect(readStory({ qf4: "{}" }, "weed")).toEqual(emptyStory())
  })

  it("is a key the server accepts, with its text as a plain string", () => {
    const body = { answers, account: null, base: null }
    expect(parseSaveRequest(body)?.answers[STORY_KEY]).toBe(answers[STORY_KEY])
  })
})

describe("an age typed in a box", () => {
  it.each([["19", 19], [" 5 ", 5], ["99", 99]])("reads %j as %j", (text, age) => {
    expect(parseAge(text)).toBe(age)
  })
  it.each(["", "4", "100", "19abc", "12.7", "1e3", "-20"])("refuses %j", (text) => {
    expect(parseAge(text)).toBeNull()
  })
})

describe("the number of days a try lasted", () => {
  it("reads a blank box as empty", () => {
    expect(parseDays("")).toEqual({ kind: "empty" })
    expect(parseDays("   ")).toEqual({ kind: "empty" })
  })

  it.each(["45", " 45 ", "1", String(MAX_DAYS)])("reads %j as whole days", (text) => {
    expect(parseDays(text)).toEqual({ kind: "ok", days: Number(text.trim()) })
  })

  it.each(["0", "-3", "1.5", "1,5", "abc", "4 5", String(MAX_DAYS + 1), "123456"])("refuses %j", (text) => {
    expect(parseDays(text)).toEqual({ kind: "bad" })
  })

  it.each([
    [1, "1 day"],
    [6, "6 days"],
    [7, "1 week"],
    [21, "3 weeks"],
    [10, "10 days"],
    [30, "1 month"],
    [90, "3 months"],
    [45, "45 days"],
    [365, "1 year"],
    [730, "2 years"],
    [548, "1.5 years"],
  ])("writes %i days as %s", (days, words) => {
    expect(fmtDays(days)).toBe(words)
  })

  it("writes nothing when no length was given", () => {
    expect(fmtDays(null)).toBe("")
  })
})

describe("ages", () => {
  it("fit when started, habit and now come in that order", () => {
    expect(agesFit({ first: 15, habit: 18, now: 29 })).toBe(true)
    expect(agesFit({ first: null, habit: null, now: null })).toBe(true)
    expect(agesFit({ first: 15, habit: null, now: 29 })).toBe(true)
  })

  it.each([
    { first: 30, habit: null, now: 29 },
    { first: 18, habit: 15, now: 29 },
    { first: 15, habit: 40, now: 29 },
  ])("do not fit as %j", (ages) => {
    expect(agesFit(ages)).toBe(false)
  })

  it("a try's age fits between when he started and now, and is refused outside it", () => {
    const s = { first: 24, now: 31 }
    expect([23, 24, 30, 31, 32].map((a) => tryAgeFits(s, a))).toEqual([false, true, true, true, false])
    expect(tryAgeFits({ first: null, now: null }, 50)).toBe(true)
  })
})

describe("the lists he taps from", () => {
  const ids = (list: "made" | "where" | "feel" | "think", add: string) => optionsFor(list, add).map((o) => o.id)

  it("offers nicotine aids only to people quitting nicotine", () => {
    expect(ids("made", "nicotine")).toContain("nrt")
    for (const add of ["weed", "alcohol", "porn", "gaming", "phone", "gambling"]) expect(ids("made", add)).not.toContain("nrt")
  })

  it("offers each addiction its own aids", () => {
    expect(ids("made", "weed")).toContain("dealer")
    expect(ids("made", "alcohol")).toContain("af")
    expect(ids("made", "gambling")).toContain("selfex")
    expect(ids("made", "gaming")).toContain("deleted")
  })

  it("has unique ids in every list, and plan words for every tappable line", () => {
    for (const list of ["made", "where", "feel", "think"] as const) {
      const rows = (options as Record<string, { id: string }[]>)[list]
      expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length)
    }
    for (const list of ["where", "feel", "think"] as const) {
      for (const o of optionsFor(list, "nicotine")) if (o.id !== "none") expect(o.iff, `${list}.${o.id}`).toBeTruthy()
    }
  })
})

describe("the words of a story", () => {
  it("tags a try by his age then, or its number when he gave none", () => {
    expect(tryTag(aTry({ age: 19, days: 45 }), 0)).toBe("At 19 · 45 days")
    expect(tryTag(aTry({ days: 1 }), 1)).toBe("Try 2 · 1 day")
  })

  it("writes a gap: his own words as typed, then what he tapped in lowercase", () => {
    expect(blankWords("where", { own: "My sister's wedding", ids: ["night", "alone"] })).toBe("My sister's wedding, a party or night out, home alone")
    expect(blankWords("think", { own: "", ids: ["blown"] })).toBe("I've blown it anyway")
    expect(blankWords("feel", emptyBlank())).toBe("")
  })

  it("counts a try as filled when he gave anything for it", () => {
    expect(isFilled(emptyTry())).toBe(false)
    expect(isFilled(aTry({ days: 3 }))).toBe(true)
    expect(isFilled(aTry({ think: { ids: [], own: "  " } }))).toBe(false)
    expect(isFilled(aTry({ think: { ids: ["one"], own: "" } }))).toBe(true)
  })
})

describe("what his tries teach him", () => {
  const story = aStory({
    tries: [
      aTry({ days: 7, made: "Told my sister", madeIds: ["told", "exercise"], where: { ids: ["alone"], own: "" }, feel: { ids: ["bored"], own: "" } }),
      aTry({ days: 30, made: "told my sister", madeIds: ["told"], where: { ids: ["alone", "work"], own: "" }, think: { ids: ["one", "none"], own: "" } }),
      aTry({ days: 3, where: { ids: [], own: "A wedding" } }),
    ],
  })

  it("puts what was named in more tries first, with the tries that named it", () => {
    const l = learned(story)
    expect(l.where.map((x) => [x.text, x.tries])).toEqual([["Home alone", [0, 1]], ["After work", [1]], ["A wedding", [2]]])
  })

  it("counts the same words typed twice (any capital letters) as one line", () => {
    const own = learned(story).worked.filter((x) => x.own)
    expect(own).toHaveLength(1)
    expect(own[0].tries).toEqual([0, 1])
  })

  it("leaves out 'Didn't think, just did it' as something he told himself", () => {
    expect(learned(story).think.map((x) => x.id)).toEqual(["one"])
  })

  it("shows each try on its own, in order, with what helped and what pulled him back", () => {
    expect(tryLessons(story)).toEqual([
      { index: 0, tag: "Try 1 · 1 week", worked: ["Told my sister", "Told someone", "Exercise"], back: ["Home alone", "Feeling bored"] },
      { index: 1, tag: "Try 2 · 1 month", worked: ["told my sister", "Told someone"], back: ["Home alone", "After work", "\u201cJust one\u201d"] },
      { index: 2, tag: "Try 3 · 3 days", worked: [], back: ["A wedding"] },
    ])
  })

  it("leaves out a try with only when and how long", () => {
    expect(tryLessons(aStory({ tries: [aTry({ days: 3 }), aTry({ where: { ids: [], own: "A wedding" } })] })).map((x) => x.index)).toEqual([1])
  })
})

describe("what the If-then plan reads", () => {
  const story = aStory({
    tries: [
      aTry({ days: 7, madeIds: ["rid", "dealer"], where: { ids: ["alone"], own: "" }, think: { ids: ["deserve"], own: "" } }),
      aTry({ days: 90, made: "A clear decision", madeIds: ["rid"], where: { ids: ["alone"], own: "" }, feel: { ids: [], own: "fed up" } }),
    ],
  })
  const plan = storyForPlan(story)

  it("gives what to do for what helped, and nothing for what has no plan words", () => {
    const rid = plan.helped.find((x) => x.id === "rid")
    expect(rid).toMatchObject({ then: "keep none at home", tries: [1, 2] })
    expect(plan.helped.find((x) => x.id === "dealer")?.then).toBeNull()
  })

  it("keeps his own words as they are, with no plan words", () => {
    expect(plan.helped.find((x) => x.own)).toMatchObject({ text: "A clear decision", then: null, iff: null, pool: null })
    expect(plan.feel[0]).toMatchObject({ text: "fed up", iff: null })
  })

  it("gives the 'if' words and the suggestion list for what pulled him back", () => {
    expect(plan.where[0]).toMatchObject({ id: "alone", iff: "I'm home alone", pool: "bored", tries: [1, 2] })
    expect(plan.think[0]).toMatchObject({ id: "deserve", iff: 'I think "I deserve it"' })
  })

  it("counts his filled tries and finds the longest", () => {
    expect(plan.tries).toBe(2)
    expect(plan.longestDays).toBe(90)
  })

  it("is empty for an empty story", () => {
    expect(storyForPlan(emptyStory())).toEqual({ tries: 0, longestDays: null, helped: [], where: [], feel: [], think: [] })
  })
})

describe("the typed number of tries", () => {
  it("reads whole numbers from 0 to 999 and nothing else", () => {
    expect(["0", " 7 ", "999", "", "1000", "3.5", "-2", "7x"].map(parseTriedN)).toEqual([0, 7, 999, null, null, null, null, null])
  })

  it("puts a number on the tile it belongs to", () => {
    expect([0, 1, 2, 5, 6, 10, 11, 500].map(triedTile)).toEqual(["no", "once", "2-5", "2-5", "5-10", "5-10", "10+", "10+"])
  })

  it("keeps a saved number only when it fits the saved tile", () => {
    expect(parseStory({ tried: "5-10", triedN: 7 }).triedN).toBe(7)
    expect(parseStory({ tried: "once", triedN: 7 }).triedN).toBeNull()
    expect(parseStory({ tried: "10+", triedN: 5000 }).triedN).toBeNull()
  })
})
