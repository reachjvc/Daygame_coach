/**
 * "WHAT YOU'LL FEEL, AND WHEN" (his note, 2026-12-21: "these you should bunch up. No reason to use red so much, if many
 * of them peak in week one. Also, as ive repeatedly said, lets not just cite one study").
 *
 * The screen's words live in the live page (`public/quit-tool.html`, its `qfdata` block, key `feel2`): per addiction,
 * a few groups of feelings, each claim with the sources behind it. These tests read that block as the page ships it.
 */
import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

interface Ref { short: string; cite: string; link: string; says: string }
interface Claim { text: string; refs: string[] }
interface Help { text: string; refs?: string[] }
interface Group { id: string; when: string; title: string; fade: string; span: [number, number | null] | null; weeks: (number | null)[] | null; feelings: string[]; claims: Claim[]; helps?: Help[] }
interface Feel { who: string; groups: Group[]; refs: Record<string, Ref>; safety?: { refs: string[] }; whoRefs?: string[] }

const html = readFileSync(path.join(process.cwd(), "public", "quit-tool.html"), "utf8")
const data = JSON.parse(/<script type="application\/json" id="qfdata">([\s\S]*?)<\/script>/.exec(html)![1]) as { add: Record<string, unknown>; feel2: Record<string, Feel> }
const feel = data.feel2
const entries = Object.entries(feel)
const screenCode = html.slice(html.indexOf("SCR.feel="), html.indexOf("SCR.hub="))

describe("What you'll feel: its own words for every addiction", () => {
  it("every addiction the page offers has an entry", () => {
    expect(Object.keys(feel).sort()).toEqual(Object.keys(data.add).sort())
  })
})

describe("What you'll feel: more than one source for every claim", () => {
  const claims = entries.flatMap(([add, f]) =>
    f.groups.flatMap((g) => [
      ...g.claims.map((c) => ({ where: `${add}/${g.id}: ${c.text.slice(0, 40)}`, f, refs: c.refs })),
      ...(g.helps ?? []).filter((h) => h.refs).map((h) => ({ where: `${add}/${g.id} help: ${h.text.slice(0, 40)}`, f, refs: h.refs! })),
    ]),
  )
  it("there are claims to check", () => {
    expect(claims.length).toBeGreaterThan(30)
  })
  it("every claim names at least two different studies (two parts of one paper count once)", () => {
    const bad = claims.filter((c) => new Set(c.refs.map((r) => c.f.refs[r]?.link)).size < 2).map((c) => c.where)
    expect(bad).toEqual([])
  })
  it("every source a claim names exists in its addiction's list", () => {
    const missing = claims.flatMap((c) => c.refs.filter((r) => !c.f.refs[r]).map((r) => `${c.where} -> ${r}`))
    expect(missing).toEqual([])
  })
  it("the doctor line for drinkers names at least two sources", () => {
    expect(new Set(feel.alcohol.safety!.refs.map((r) => feel.alcohol.refs[r].link)).size).toBeGreaterThanOrEqual(2)
  })
  it("every source has a full citation, an https link and a line saying what it found", () => {
    const bad = entries.flatMap(([add, f]) => Object.entries(f.refs).filter(([, r]) => !r.cite || !r.says || !r.short || !/^https:\/\//.test(r.link)).map(([k]) => `${add}/${k}`))
    expect(bad).toEqual([])
  })
  it("no source is listed that no claim uses", () => {
    const unused = entries.flatMap(([add, f]) => {
      const used = new Set([...f.groups.flatMap((g) => [...g.claims.flatMap((c) => c.refs), ...(g.helps ?? []).flatMap((h) => h.refs ?? [])]), ...(f.safety?.refs ?? []), ...(f.whoRefs ?? [])])
      return Object.keys(f.refs).filter((k) => !used.has(k)).map((k) => `${add}/${k}`)
    })
    expect(unused).toEqual([])
  })
})

describe("What you'll feel: feelings that peak together share one group", () => {
  const peakWeek = (w: (number | null)[]) => w.indexOf(Math.max(...w.map((v) => v ?? 0))) + 1
  it("no two groups of one addiction peak in the same week", () => {
    const clashes = entries.flatMap(([add, f]) => {
      const peaks = f.groups.filter((g) => g.weeks).map((g) => peakWeek(g.weeks!))
      return peaks.length === new Set(peaks).size ? [] : [add]
    })
    expect(clashes).toEqual([])
  })
  it("nicotine's six withdrawal feelings all sit in the first four weeks", () => {
    const first = feel.nicotine.groups.filter((g) => (g.span?.[1] ?? 999) <= 28).flatMap((g) => g.feelings)
    for (const name of ["Short temper", "Anxiety", "Low mood", "Hard to focus", "Restlessness", "Bad sleep"]) expect(first).toContain(name)
  })
  // His note (28 Dec 2026): "should be more granular ... the first few days, the first few weeks, and then the months to come".
  it("every addiction has the same four stages: first days, first weeks, months 2 to 3, month 4 and on", () => {
    for (const [add, f] of entries) expect(f.groups.map((g) => g.span), add).toEqual([[1, 3], [4, 28], [29, 90], [91, null]])
  })
  it("every group has a feelings line and at least one claim for the screen to show", () => {
    const empty = entries.flatMap(([add, f]) => f.groups.filter((g) => !g.claims.length || !g.feelings.length).map((g) => `${add}/${g.id}`))
    expect(empty).toEqual([])
  })
  it("every feeling belongs to one group only", () => {
    const twice = entries.flatMap(([add, f]) => {
      const all = f.groups.flatMap((g) => g.feelings)
      return all.length === new Set(all).size ? [] : [add]
    })
    expect(twice).toEqual([])
  })
})

describe("What you'll feel: calm colours", () => {
  it("the week bars use no orange-red", () => {
    expect(screenCode).not.toContain("255,107,53")
    expect(screenCode).not.toContain("255, 107, 53")
  })
  it("the screen's own style names no red", () => {
    const css = /<style id="feelgroups">([\s\S]*?)<\/style>/.exec(html)![1]
    expect(css).not.toMatch(/ff6b35|255,\s*107,\s*53|\bred\b/i)
  })
})

// His note (2026-12-21, later): no tabs, the things to expect shown visually. Every stage sits on one timeline with a
// short "how long" line under its feelings, and the stage the user is in (by day) is marked.
describe("What you'll feel: one timeline", () => {
  it("every stage has a short how-long line (one line on a phone)", () => {
    const bad = entries.flatMap(([add, f]) => f.groups.filter((g) => !g.fade || g.fade.length > 70).map((g) => `${add}/${g.id}`))
    expect(bad).toEqual([])
  })
  it("the day ranges of one addiction run in order and never overlap, so only one stage is marked", () => {
    const bad = entries.flatMap(([add, f]) => {
      const spans = f.groups.map((g) => g.span).filter((s): s is [number, number | null] => !!s)
      return spans.some((s, i) => i > 0 && (spans[i - 1][1] == null || spans[i - 1][1]! >= s[0])) ? [add] : []
    })
    expect(bad).toEqual([])
  })
  it("the screen has no tabs", () => {
    expect(screenCode).not.toContain('"tablist"')
  })
})

// His note (2026-12-26): "people will still have an urge a long time ahead ... We do not need to mention studies ... Check
// these for all addictions".
describe("What you'll feel: the long tail", () => {
  it("every addiction's stages cover every day from day 1 with no end", () => {
    const bad = entries.filter(([, f]) => {
      const spans = f.groups.map((g) => g.span)
      return !spans.length || spans[0]?.[0] !== 1 || spans.at(-1)?.[1] !== null || spans.some((s, i) => i > 0 && s?.[0] !== (spans[i - 1]?.[1] ?? 0) + 1)
    }).map(([add]) => add)
    expect(bad).toEqual([])
  })
  it("no line the user reads talks about studies", () => {
    const talk = /\b(stud(y|ies)|trials?|survey|researchers?|reviews?)\b/i
    const bad = entries.flatMap(([add, f]) => f.groups.flatMap((g) => [g.title, g.fade, ...g.claims.map((c) => c.text), ...(g.helps ?? []).map((h) => h.text)].filter((t) => talk.test(t)).map((t) => `${add}/${g.id}: ${t}`)))
    expect(bad).toEqual([])
  })
})
