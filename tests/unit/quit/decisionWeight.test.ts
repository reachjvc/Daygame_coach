/**
 * THE WORDS OF "GIVE YOUR DECISION WEIGHT" (public/quit-tool.html, data `weight` inside `#qfdata`).
 *
 * His asks (Plans/quit-finish.md, 0s2): every addiction gets the step, in words that fit it; inspiring, never
 * talking down; no "soon" anywhere; and nothing that charges or promises a charge (his pick, 25 Dec: we never hold
 * money for a charity, someone who slips gives it on the charity's own page). The screens themselves are tested in
 * tests/e2e/quit/decision-weight.spec.ts.
 */
import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

type Group = { thing: string; verb: string; book: string[]; slipBase: string[]; slipX: string[]; slipHelp: { label: string; url?: string }[]; noMoney?: boolean }
type Env = { out: string[]; hard: string[]; way: string[] }
type Weight = { text: Record<string, unknown>; groups: Record<string, Group>; env: Record<string, Env>; envWhy: Record<string, string>; groupOf: Record<string, string> }
type Prep = { tabs: { wait: { fact: Record<string, { t: string; src: string }> } }; by: Record<string, Record<string, unknown>> }
type Data = { weight: Weight; prep: Prep; add: Record<string, { prods?: { id: string }[] }> }

const html = readFileSync(path.join(process.cwd(), "public", "quit-tool.html"), "utf8")
const data = JSON.parse(/<script type="application\/json" id="qfdata">([\s\S]*?)<\/script>/.exec(html)![1]) as Data
const { weight: W } = data

/** Every string in the weight data (the words a user can read). */
function strings(x: unknown): string[] {
  if (typeof x === "string") return [x]
  if (Array.isArray(x)) return x.flatMap(strings)
  if (x && typeof x === "object") return Object.values(x).flatMap(strings)
  return []
}

describe("every addiction the page knows has its words", () => {
  it("each addiction points at a group of words", () => {
    for (const add of Object.keys(data.add)) expect(W.groups[W.groupOf[add]], `${add} has a group`).toBeDefined()
  })

  it("each group has real-help buttons and slip buttons", () => {
    for (const [name, g] of Object.entries(W.groups)) {
      expect(g.book.length, `${name} help buttons`).toBeGreaterThanOrEqual(3)
      expect(g.slipBase.length + g.slipX.length, `${name} slip buttons`).toBeGreaterThanOrEqual(2)
      expect(g.slipHelp.map((h) => h.label), `${name} help menu`).toContain("Start therapy")
      expect(g.slipHelp.length, `${name} help menu`).toBeGreaterThanOrEqual(2)
      expect(g.thing && g.verb, `${name} says what is quit`).toBeTruthy()
    }
  })
})

const envItems = (e: Env) => [...e.out, ...e.hard, ...e.way]

describe("the surroundings card changes things a person can actually take out or change", () => {
  it("each way of taking nicotine or weed has its own list, and the mixes have one too", () => {
    for (const add of ["nicotine", "weed"]) {
      for (const p of data.add[add].prods!) expect(W.env[p.id], `${add}/${p.id} list`).toBeDefined()
      expect(W.env[`${add}+many`], `${add} mix list`).toBeDefined()
    }
  })

  it("every other group has its own list", () => {
    for (const name of Object.keys(W.groups)) {
      if (name === "Nicotine" || name === "Weed") continue
      expect(W.env[name], `${name} list`).toBeDefined()
    }
  })

  it("every list has something to take out, something to make harder to get, and a path to change", () => {
    for (const [name, e] of Object.entries(W.env)) {
      expect(e.out.length, `${name} take out`).toBeGreaterThanOrEqual(1)
      expect(e.hard.length, `${name} harder to get`).toBeGreaterThanOrEqual(1)
      expect(e.way.length, `${name} path`).toBeGreaterThanOrEqual(1)
      expect(envItems(e).length, `${name} count`).toBeLessThanOrEqual(8)
    }
  })

  it("never offers to clear out a feeling or a moment, which cannot be taken away (his note, 21 Dec)", () => {
    const feelings = Object.values(W.env).flatMap(envItems).filter((x) => /stress|bored|lonely|\bfeeling|coffee|payday/i.test(x))
    expect(feelings).toEqual([])
  })

  it("a weed list names weed things and no packs or vapes", () => {
    for (const k of ["joint", "edible", "weed+many"]) expect(envItems(W.env[k]).join(" ")).not.toMatch(/\bpacks?\b|nicotine/i)
  })

  it("the reason line under the card names its study and year: the general one, and a smoker's, a phone user's and a gambler's", () => {
    for (const k of ["default", "Nicotine", "Phone", "Gambling"]) expect(W.envWhy[k], k).toMatch(/\b(19|20)\d\d\b/)
  })
})

describe("real help is not gum, patches or lozenges (his note, 21 Dec: \"that is not the vibe\")", () => {
  it("none of the weight words, nor the until-day-1 help lines, offer them", () => {
    const all = [...strings(W), ...strings(data.prep.by)]
    expect(all.filter((s) => /\bgum\b|lozenge|patches|\bpatch\b/i.test(s))).toEqual([])
  })

  it("each addiction has the support that exists for it", () => {
    expect(W.groups.Alcohol.book.join(" ")).toMatch(/AA/)
    const menu = (name: string) => W.groups[name].slipHelp.map((h) => h.label)
    expect(menu("Alcohol")).toContain("Start AA")
    expect(menu("Weed")).toEqual(expect.arrayContaining(["Start Marijuana Anonymous", "Start NA"]))
    expect(menu("Gambling")).toContain("Start Gamblers Anonymous")
    expect(menu("Porn").join(" ")).not.toMatch(/\b(AA|NA)\b/)
    expect(W.groups.Weed.book.join(" ")).toMatch(/Marijuana Anonymous/)
    expect(W.groups.Gambling.book.join(" ")).toMatch(/Gamblers Anonymous/)
    expect(W.groups.Nicotine.book.join(" ")).toMatch(/quitline/)
    expect(menu("Nicotine")).toContain("Call a quitline")
  })

  it("no slip button takes for granted something he may not have: a card, a console, a blocker (his note, 26 Dec)", () => {
    const slips = Object.values(W.groups).flatMap((g) => [...g.slipBase, ...g.slipX])
    expect(slips.filter((x) => /one more|console|stricter/i.test(x))).toEqual([])
  })

  it("no slip button says meetings twice a week for three months, whatever the addiction", () => {
    expect(Object.values(W.groups).flatMap((g) => [...g.slipBase, ...g.slipX]).filter((x) => /twice a week|3 months/i.test(x))).toEqual([])
  })
})

describe("what studies found, before day 1", () => {
  it("every fact comes with its source", () => {
    for (const [add, f] of Object.entries(data.prep.tabs.wait.fact)) {
      expect(f.t, `${add} text`).toBeTruthy()
      expect(f.src, `${add} source`).toMatch(/\b(19|20)\d\d\b/)
    }
  })

  // His note, 22 Dec: only findings that point one way stay; weed and porn had none, so only drinkers join smokers here.
  it("is not only about smokers", () => {
    expect(Object.keys(data.prep.tabs.wait.fact).filter((k) => k !== "nicotine")).toContain("alcohol")
  })
})

describe("the money card promises nothing", () => {
  it("no button or line says money is taken, held, billed or paid", () => {
    // The only line that names a charge is the one that says there is none.
    const risky = strings(W).filter((s) => /charged|\bcharge (you|your|a|the)\b|billed|deposit|credit card|\bpay(s|ment)?\b|\$\d/i.test(s))
    expect(risky).toEqual(["Nothing is charged or held here. Your picks are only saved."])
  })

  it("money to a charity is given by the person, on the charity's own page", () => {
    expect(String(W.text.charity_note)).toContain("you give it yourself, on the charity’s own page")
    const links = W.text.charity_links as { label: string; url: string }[]
    expect(links.map((l) => l.label)).toEqual(["Ukraine", "Gaza"])
    for (const l of links) expect(l.url).toMatch(/^https:\/\/www\.icrc\.org\/en\/donate\//)
  })

  it("gamblers are offered no money kept by a friend and no charity", () => {
    expect(W.groups.Gambling.noMoney).toBe(true)
    expect(Object.entries(W.groups).filter(([, g]) => g.noMoney).map(([n]) => n)).toEqual(["Gambling"])
  })
})

describe("the tone", () => {
  it("says nothing is coming soon", () => {
    expect(strings(W).filter((s) => /\bsoon\b/i.test(s))).toEqual([])
  })

  it("puts no deadline on getting help, and does not tell the user what to do before day 1", () => {
    expect(strings(W).filter((s) => /before day 1|booked|\bmust\b|\bshould\b/i.test(s))).toEqual([])
  })

  it("never tells the user to add something they have never done, nor names their past tries", () => {
    expect(strings(W).filter((s) => /never done|your (past |earlier |last )?tries|you tried/i.test(s))).toEqual([])
  })

  it("the opening line is his, from the book", () => {
    expect(W.text.lead).toBe("We have to make a decision to change, and we can make that decision stronger. It has to stand against the echoes of your past.")
  })

  it("the slip plan carries his line (21 Dec: \"Choose ahead of time, while you're clear-headed\")", () => {
    expect(W.text.slip_lead).toMatch(/ahead of time, while you’re clear-headed/)
  })
})

describe("the decision is the user's own", () => {
  it("offers lines to start from, each with a gap for what is quit and none with a date or a name", () => {
    const starts = W.text.starts as string[]
    expect(starts.length).toBeGreaterThanOrEqual(3)
    for (const s of starts) expect(s, s).toMatch(/\{verb\}|\{thing\}/)
  })

  it("has no ready-made decision text to put in the box for the user", () => {
    expect(W.text).not.toHaveProperty("dec_prefill")
    expect(W.text.dec_ph).toBe("I decide that…")
  })
})
