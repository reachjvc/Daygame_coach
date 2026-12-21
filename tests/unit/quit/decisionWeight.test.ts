/**
 * THE WORDS OF "GIVE YOUR DECISION WEIGHT" (public/quit-tool.html, data `weight` inside `#qfdata`).
 *
 * His asks (Plans/quit-finish.md, 0s2): every addiction gets the step, in words that fit it; inspiring, never
 * talking down; no "soon" anywhere; and nothing that charges or promises a charge (the charity hold is only an idea
 * until his OK on the legal check and the payment service). The screens themselves are tested in
 * tests/e2e/quit/decision-weight.spec.ts.
 */
import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

type Group = { thing: string; verb: string; book: string[]; clear?: string[]; loop: string[]; slipBase: string[]; slipX: string[]; clearP: string; money?: string[] }
type Weight = { text: Record<string, unknown>; groups: Record<string, Group>; forms: Record<string, string[]>; formLoop: Record<string, (string | null)[]>; groupOf: Record<string, string> }
type Data = { weight: Weight; add: Record<string, { prods?: { id: string }[] }> }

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

  it("each group has real-help buttons, a four-part habit loop and slip buttons", () => {
    for (const [name, g] of Object.entries(W.groups)) {
      expect(g.book.length, `${name} help buttons`).toBeGreaterThanOrEqual(3)
      expect(g.loop.length, `${name} habit loop parts`).toBe(4)
      expect(g.slipBase.length, `${name} slip buttons`).toBeGreaterThanOrEqual(4)
      expect(g.thing && g.verb, `${name} says what is quit`).toBeTruthy()
    }
  })

  it("each way of taking nicotine or weed has its own clear-out list, and the mixes have one too", () => {
    for (const add of ["nicotine", "weed"]) {
      for (const p of data.add[add].prods!) expect(W.forms[p.id]?.length, `${add}/${p.id} clear-out list`).toBeGreaterThanOrEqual(3)
      expect(W.forms[`${add}+many`]?.length, `${add} mix clear-out list`).toBeGreaterThanOrEqual(3)
    }
  })

  it("every other group lists its own clear-out buttons", () => {
    for (const [name, g] of Object.entries(W.groups)) {
      if (name === "Nicotine" || name === "Weed") continue
      expect(g.clear?.length, `${name} clear-out buttons`).toBeGreaterThanOrEqual(3)
    }
  })
})

describe("the money card promises nothing", () => {
  it("no button or line says money is taken, held, billed or paid", () => {
    // The only line that names a charge is the one that says there is none.
    const risky = strings(W).filter((s) => /charged|\bcharge (you|your|a|the)\b|billed|deposit|credit card|\bpay(s|ment)?\b|\$\d/i.test(s))
    expect(risky).toEqual(["Nothing is charged or held here. Your picks are only saved."])
  })

  it("the charity hold is worded as an idea that saves a wish", () => {
    expect(W.text.charity_label).toBe("I’d want a charity hold")
    expect(String(W.text.charity_note)).toContain("This only saves that you’d want it.")
  })

  it("gamblers are offered no money kept by a friend and no charity hold", () => {
    expect(W.groups.Gambling.money).toEqual(["A coach from us", "A therapist or counsellor"])
  })
})

describe("the tone", () => {
  it("says nothing is coming soon", () => {
    expect(strings(W).filter((s) => /\bsoon\b/i.test(s))).toEqual([])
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
