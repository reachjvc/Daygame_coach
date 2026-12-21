/**
 * THE BELIEFS PICK (public/quit-picks.js): after the rating screens he picks up to 5 of the beliefs he rated 4 or 5, and
 * they go first in the book (his notes, 2026-12-20). The rules, one thing per test.
 */
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { describe, expect, it } from "vitest"

type Item = { key: string; n: number; own?: boolean }
type Chapter = { name: string; items: { id: string; q: string }[]; unsure?: boolean }
const { MAX_PICKS, parsePicks, togglePick, pickable, putPickedFirst } = createRequire(import.meta.url)(
  path.join(process.cwd(), "public", "quit-picks.js"),
) as {
  MAX_PICKS: number
  parsePicks: (raw: unknown, valid?: string[]) => string[]
  togglePick: (picks: string[], key: string) => { picks: string[]; result: "added" | "removed" | "full" }
  pickable: (items: Item[]) => Item[]
  putPickedFirst: (chapters: Chapter[], picks: string[], keyOf: (it: { id: string }) => string | null, title: string) => Chapter[]
}

describe("reading the saved picks", () => {
  it("an older save without picks gives an empty list", () => {
    expect(parsePicks(undefined)).toEqual([])
    expect(parsePicks(null)).toEqual([])
  })

  it("something that is not a list gives an empty list", () => {
    expect(parsePicks("a,b")).toEqual([])
    expect(parsePicks({ 0: "a" })).toEqual([])
  })

  it("keeps the order he picked them in", () => {
    expect(parsePicks(["c", "a", "b"])).toEqual(["c", "a", "b"])
  })

  it("drops what is not text, empty text, and very long text", () => {
    expect(parsePicks([1, null, "", "a", { k: 1 }, "x".repeat(201)])).toEqual(["a"])
  })

  it("drops a repeat", () => {
    expect(parsePicks(["a", "b", "a"])).toEqual(["a", "b"])
  })

  it("keeps the first five of a longer list", () => {
    expect(parsePicks(["a", "b", "c", "d", "e", "f", "g"])).toEqual(["a", "b", "c", "d", "e"])
  })

  it("drops a belief he can no longer pick (its rating changed)", () => {
    expect(parsePicks(["a", "b", "c"], ["c", "a"])).toEqual(["a", "c"])
  })
})

describe("one tap on a belief", () => {
  it("picks it, at the end of the picks", () => {
    expect(togglePick(["a"], "b")).toEqual({ picks: ["a", "b"], result: "added" })
  })

  it("takes it off when it was picked, and the others keep their order", () => {
    expect(togglePick(["a", "b", "c"], "b")).toEqual({ picks: ["a", "c"], result: "removed" })
  })

  it("refuses a sixth and leaves the five as they were", () => {
    const five = ["a", "b", "c", "d", "e"]
    expect(MAX_PICKS).toBe(5)
    expect(togglePick(five, "f")).toEqual({ picks: five, result: "full" })
  })

  it("with five picked, a tap on one of them still takes it off", () => {
    expect(togglePick(["a", "b", "c", "d", "e"], "c").result).toBe("removed")
  })

  it("does not change the list it was given", () => {
    const before = ["a"]
    togglePick(before, "b")
    expect(before).toEqual(["a"])
  })
})

describe("the beliefs he can pick from", () => {
  it("lists only those rated 4 or 5", () => {
    const items: Item[] = [{ key: "a", n: 3 }, { key: "b", n: 4 }, { key: "c", n: 1 }, { key: "d", n: 5 }]
    expect(pickable(items).map((x) => x.key)).toEqual(["d", "b"])
  })

  it("puts the strongest first, his own words first within a rating, then the page's order", () => {
    const items: Item[] = [
      { key: "a", n: 4 },
      { key: "b", n: 5 },
      { key: "w:mine", n: 4, own: true },
      { key: "c", n: 5 },
      { key: "w:mine5", n: 5, own: true },
    ]
    expect(pickable(items).map((x) => x.key)).toEqual(["w:mine5", "b", "c", "w:mine", "a"])
  })

  it("is empty when nothing was rated 4 or 5", () => {
    expect(pickable([{ key: "a", n: 3 }, { key: "b", n: 2 }])).toEqual([])
  })
})

describe("the book with the picks first", () => {
  const id = (it: { id: string }) => it.id
  const book = (): Chapter[] => [
    { name: "One", items: [{ id: "a", q: "A" }, { id: "b", q: "B" }] },
    { name: "Two", items: [{ id: "c", q: "C" }] },
    { name: "Three", items: [{ id: "d", q: "D" }, { id: "e", q: "E" }] },
  ]

  it("opens with one chapter of the picks, in the order picked", () => {
    const out = putPickedFirst(book(), ["e", "a"], id, "Picked")
    expect(out[0].name).toBe("Picked")
    expect(out[0].items.map((x) => x.id)).toEqual(["e", "a"])
  })

  it("keeps the rest in their old order, without the picks", () => {
    const out = putPickedFirst(book(), ["e", "a"], id, "Picked")
    expect(out.slice(1).map((c) => [c.name, c.items.map((x) => x.id)])).toEqual([
      ["One", ["b"]],
      ["Two", ["c"]],
      ["Three", ["d"]],
    ])
  })

  it("drops a chapter whose beliefs were all picked", () => {
    const out = putPickedFirst(book(), ["c"], id, "Picked")
    expect(out.map((c) => c.name)).toEqual(["Picked", "One", "Three"])
  })

  it("shows every belief once: nothing lost, nothing twice", () => {
    const out = putPickedFirst(book(), ["d", "a", "c"], id, "Picked")
    expect(out.flatMap((c) => c.items.map((x) => x.id)).sort()).toEqual(["a", "b", "c", "d", "e"])
  })

  it("leaves the book as it is with no picks", () => {
    const b = book()
    expect(putPickedFirst(b, [], id, "Picked")).toBe(b)
  })

  it("skips a pick that is not in the book", () => {
    const out = putPickedFirst(book(), ["zzz", "b"], id, "Picked")
    expect(out[0].items.map((x) => x.id)).toEqual(["b"])
  })

  it("two beliefs with the same key (his own words typed twice): only the picked one moves, the other stays", () => {
    const twice: Chapter[] = [
      { name: "One", items: [{ id: "a", q: "A" }] },
      { name: "Two", items: [{ id: "a", q: "A again" }] },
    ]
    const out = putPickedFirst(twice, ["a"], id, "Picked")
    expect(out.map((c) => [c.name, c.items.map((x) => x.q)])).toEqual([["Picked", ["A"]], ["Two", ["A again"]]])
  })

  it("a pick named like a built-in word (constructor) is not found by mistake", () => {
    const out = putPickedFirst(book(), ["constructor", "a"], id, "Picked")
    expect(out[0].items.map((x) => x.id)).toEqual(["a"])
  })

  it("keeps the page's own flags on the chapters it keeps", () => {
    const b = book()
    b[2].unsure = true
    const out = putPickedFirst(b, ["a"], id, "Picked")
    expect(out.find((c) => c.name === "Three")?.unsure).toBe(true)
  })
})

describe("where the site loads the script", () => {
  it("the quit page carries the script tag, so a rebuild that drops it fails here", () => {
    const html = readFileSync(path.join(process.cwd(), "public", "quit-tool.html"), "utf8")
    expect(html).toContain('<script src="/quit-picks.js"></script>')
  })
})
