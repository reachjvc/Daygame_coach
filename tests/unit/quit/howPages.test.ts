/**
 * "HOW PEOPLE QUIT", one page per addiction (his ask, 2026-12-26: "it needs to be tailored to each addiction / sub
 * addiction chosen"). The words and studies are in `src/quit/page/data/how.json`; these tests read them as the page ships
 * them (`public/quit-tool.html`, its `qfdata` block). What a user sees is checked in `tests/e2e/quit/how-people-quit.spec.ts`.
 */
import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

interface Card { big: string; head: string; counted: string; row?: string; last?: boolean; for?: string[]; noSmoke?: string; refs: string[] }
interface HowPage { title: string; titleFor?: { for: string[]; title: string }; lead: string; sections: { id: string; h: string; cards: Card[] }[]; refs: Record<string, { short: string; title: string; link: string }> }

const html = readFileSync(path.join(process.cwd(), "public", "quit-tool.html"), "utf8")
const data = JSON.parse(/<script type="application\/json" id="qfdata">([\s\S]*?)<\/script>/.exec(html)![1]) as { add: Record<string, { prods?: { id: string }[] }>; how: Record<string, HowPage | string> }
const pages = Object.entries(data.how).filter((e): e is [string, HowPage] => typeof e[1] !== "string")
const kindsOf = (add: string) => (data.add[add].prods ?? []).map((p) => p.id)
const cardsOf = (p: HowPage) => p.sections.flatMap((s) => s.cards)

describe("How people quit: a page for every addiction and kind", () => {
  it("every addiction the tool offers has its own page", () => {
    expect(pages.map(([add]) => add).sort()).toEqual(Object.keys(data.add).sort())
  })
  it("every kind of nicotine and weed has at least one fact of its own", () => {
    const bare = ["nicotine", "weed"].flatMap((add) => kindsOf(add).filter((k) => !cardsOf(data.how[add] as HowPage).some((c) => c.for?.includes(k))).map((k) => `${add}/${k}`))
    expect(bare).toEqual([])
  })
  it("a fact is only ever tied to a kind the tool offers", () => {
    const unknown = pages.flatMap(([add, p]) => cardsOf(p).flatMap((c) => (c.for ?? []).filter((k) => !kindsOf(add).includes(k)).map((k) => `${add}/${k}`)))
    expect(unknown).toEqual([])
  })
  it("every question has a fact with a short line for the screen, whatever kind was picked", () => {
    const bad = pages.flatMap(([add, p]) => p.sections.flatMap((s) => [undefined, ...kindsOf(add)].filter((k) => {
      const first = s.cards.find((c) => k && c.for?.includes(k) && !c.last) ?? s.cards.find((c) => !c.for)
      return !first?.row
    }).map((k) => `${add}/${s.id}/${k ?? "-"}`)))
    expect(bad).toEqual([])
  })
})

describe("How people quit: every fact shows its basis", () => {
  it("every fact says who was counted and names a study with a link", () => {
    const bad = pages.flatMap(([add, p]) => cardsOf(p).filter((c) => !c.counted || !c.refs.length || c.refs.some((r) => !/^https:\/\//.test(p.refs[r]?.link ?? ""))).map((c) => `${add}: ${c.big}`))
    expect(bad).toEqual([])
  })
  it("no study is listed that no fact uses", () => {
    const unused = pages.flatMap(([add, p]) => Object.keys(p.refs).filter((r) => !cardsOf(p).some((c) => c.refs.includes(r))).map((r) => `${add}/${r}`))
    expect(unused).toEqual([])
  })
})

describe("How people quit: words that belong to another addiction", () => {
  const shown = (p: HowPage) => [p.title, p.lead, ...cardsOf(p).flatMap((c) => [c.big, c.head, c.row ?? ""])].join("\n")
  it("only the nicotine page and the page for anything else speak of nicotine, cigarettes or vaping nicotine", () => {
    const leaks = pages.filter(([add, p]) => !["nicotine", "other"].includes(add) && /nicotine|cigarette|snus/i.test(shown(p))).map(([add]) => add)
    expect(leaks).toEqual([])
  })
  // Stopping heavy drinking on the spot can be dangerous, so nicotine's "Don't taper" must never reach a drinker.
  it("a drinker is told to see a doctor first and never to stop on the spot", () => {
    const alcohol = data.how.alcohol as HowPage
    expect(alcohol.sections.find((s) => s.id === "easier")!.cards[0].row).toContain("see a doctor first")
    expect(shown(alcohol)).not.toMatch(/taper|on the day/i)
  })
})
