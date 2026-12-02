import { describe, expect, it } from "vitest"
import { getAddiction } from "@/src/quit/data"
import { LAB } from "@/src/quit/lab/registry"
import { allItems, buildItems, parseMarks, readMinutes, savedItems, searchItems, sortByEvidence, toggleMark, wordCount, type LibItem } from "@/src/quit/lab/library/best/logic"
import { bestText } from "@/src/quit/lab/library/best/text"

const item = (id: string, words: number, extra: Partial<LibItem> = {}): LibItem => ({ id, section: "helps", title: "t", text: Array(words).fill("w").join(" "), refs: [], ...extra })

describe("registry", () => {
  it("registers best as the improved variant", () => {
    expect(LAB.library.variants.best.kind).toBe("best")
    expect(LAB.library.variants.best.label).toBe("Improved")
    expect(LAB.library.variants.best.addiction).toBe("nicotine")
  })
  it("has no cheering or exclamation marks", () => {
    expect(JSON.stringify(bestText)).not.toContain("!")
  })
})

describe("evidence sorting", () => {
  it("puts strong first, then moderate, weak, quit-service tip; stable inside a rank", () => {
    const out = sortByEvidence([
      { id: "a", evidence: "weak" as const },
      { id: "b", evidence: "strong" as const },
      { id: "c", evidence: "advice" as const },
      { id: "d", evidence: "moderate" as const },
      { id: "e", evidence: "strong" as const },
    ])
    expect(out.map((x) => x.id)).toEqual(["b", "e", "d", "a", "c"])
  })
})

describe("read time", () => {
  it("counts words", () => {
    expect(wordCount("  a b\n c ")).toBe(3)
  })
  it("rounds words / 200 up, minimum 1", () => {
    expect(readMinutes(item("a", 5))).toBe(1)
    expect(readMinutes(item("a", 199))).toBe(1)
    expect(readMinutes(item("a", 200))).toBe(2)
    expect(readMinutes(item("a", 399))).toBe(2)
    expect(readMinutes(item("a", 401))).toBe(3)
  })
  it("says it plainly", () => {
    expect(bestText.readTime(2)).toBe("about 2 min read")
  })
})

describe("search", () => {
  const items = [item("1", 0, { title: "Walk", text: "A short walk helps" }), item("2", 0, { title: "Gum", text: "Chew gum", need: "Reward" })]
  it("matches words in title or text, case-insensitive", () => {
    expect(searchItems(items, "WALK").map((i) => i.id)).toEqual(["1"])
    expect(searchItems(items, "reward").map((i) => i.id)).toEqual(["2"])
  })
  it("needs every word; empty matches nothing", () => {
    expect(searchItems(items, "short gum")).toEqual([])
    expect(searchItems(items, "  ")).toEqual([])
  })
})

describe("saved and read marks", () => {
  it("toggles", () => {
    expect(toggleMark([], "a")).toEqual(["a"])
    expect(toggleMark(["a", "b"], "a")).toEqual(["b"])
  })
  it("trusts nothing from storage", () => {
    expect(parseMarks([1, "a", "a", null])).toEqual(["a"])
    expect(parseMarks("x")).toEqual([])
  })
  it("lists saved items in saved order, dropping stale ids", () => {
    const items = [item("1", 1), item("2", 1)]
    expect(savedItems(items, ["2", "gone", "1"]).map((i) => i.id)).toEqual(["2", "1"])
  })
})

describe("built from the data files", () => {
  const nic = getAddiction("nicotine")!
  const built = buildItems(nic)
  it("nicotine fills every section; every fact-like item has sources", () => {
    for (const s of ["helps", "true", "expect", "outside", "numbers"] as const) expect(built[s]).not.toBeNull()
    for (const i of allItems(built).filter((x) => !x.idea)) expect(i.refs.length).toBeGreaterThan(0)
  })
  it("what helps: strong first, quit-service tips last", () => {
    const h = built.helps!
    expect(h[0].evidence).toBe("strong")
    const firstTip = h.findIndex((x) => x.evidence === "advice")
    expect(firstTip).toBeGreaterThan(0)
    expect(h.slice(firstTip).every((x) => x.evidence === "advice")).toBe(true)
  })
  it("other addictions: only numbers so far, the rest content coming", () => {
    for (const id of ["alcohol", "weed", "porn"] as const) {
      const b = buildItems(getAddiction(id)!)
      expect([b.helps, b.true, b.expect, b.outside]).toEqual([null, null, null, null])
      expect(b.numbers!.length).toBeGreaterThan(0)
    }
  })
  it("numbers: hope first, each with a source and its number card data", () => {
    const n = built.numbers!
    expect(n[0].number).toEqual(nic.hope)
    expect(n.every((x) => x.refs.length > 0 && x.number)).toBe(true)
    expect(new Set(n.map((x) => x.id)).size).toBe(n.length)
  })
  it("numbers are searchable by their headline", () => {
    const first = built.numbers![1]
    const word = first.title.split(/\s+/).find((w) => w.length > 5)!
    expect(searchItems(allItems(built), word).map((i) => i.id)).toContain(first.id)
  })
})
