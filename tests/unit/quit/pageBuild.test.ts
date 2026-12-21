// @vitest-environment node
/**
 * THE LIVE QUIT PAGE IS WHAT ITS ONE SOURCE BUILDS (scripts/quit/build-page.mjs, source src/quit/page/).
 *
 * `public/quit-tool.html` is a built file. Edit `src/quit/page/` (and `src/quit/story/`, `src/quit/ifthen/`), run
 * `npm run quit:build`, commit both. A page edited by hand, or a source change that was never built, fails here, so the
 * page and its source cannot drift apart again.
 */
import { readFileSync, readdirSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { PAGE, SRC, buildBasePage, buildData, buildPage } from "@/scripts/quit/build-page.mjs"
import { compactJsonText, parseJsonText, prettyJsonText } from "@/scripts/quit/lib-json-text.mjs"

const live = readFileSync(PAGE, "utf8")

describe("the live quit page and its source", () => {
  it("is exactly what the source builds (fix: npm run quit:build)", () => {
    expect(buildPage() === live).toBe(true)
  })

  it("carries Your story and the If-then plan once each, put in by their own builds", () => {
    expect(live.split("/*story:start*/")).toHaveLength(2)
    expect(live.split("/*ifthen:start*/")).toHaveLength(2)
    expect(buildBasePage()).not.toContain("/*story:start*/")
    expect(buildBasePage()).not.toContain("/*ifthen:start*/")
  })

  it("keeps the page data in one file per part, every part listed in order.json", () => {
    const order: string[] = JSON.parse(readFileSync(path.join(SRC, "data/order.json"), "utf8"))
    const files = readdirSync(path.join(SRC, "data")).filter((f) => f !== "order.json").map((f) => f.replace(/\.json$/, ""))
    expect([...files].sort()).toEqual([...order].sort())
    expect(Object.keys(JSON.parse(buildData()))).toEqual(order)
  })

  it("holds no other product's name and no private folder in its source or its page", () => {
    const BAD = /easy ?way|allen carr|quitsure|substack|icanquit|freecbt|brainbuddy|unchaind|daygame-research|\/research\//i
    const all: string[] = []
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name)
        if (e.isDirectory()) walk(p)
        else all.push(p)
      }
    }
    walk(SRC)
    const hits = all.filter((f) => BAD.test(readFileSync(f, "utf8"))).map((f) => path.relative(SRC, f))
    expect(hits).toEqual([])
    expect(BAD.test(live)).toBe(false)
  })
})

describe("the readable data form", () => {
  it("writes back to the same one-line text, numbers as first written", () => {
    const text = '{"a": [1, 2014.0, -0.5, 1e3], "b": {"c": "x \\" y", "d": null, "e": true, "f": {}, "g": []}}'
    const tree = parseJsonText(text)
    expect(compactJsonText(tree)).toBe(text)
    const pretty = prettyJsonText(tree, "", 20)
    expect(pretty).toContain("2014.0")
    expect(compactJsonText(parseJsonText(pretty))).toBe(text)
  })

  it("refuses text that is not JSON", () => {
    expect(() => parseJsonText('{"a": }')).toThrow(/json text/)
    expect(() => parseJsonText("[1] 2")).toThrow(/json text/)
  })
})
