/**
 * His ask (25 Dec): the feedback flag is added to every page by itself. It is, as long as the two shells every page
 * is drawn in load public/feedback.js: the site's root layout and the quit page.
 */
import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const read = (p: string) => readFileSync(path.join(__dirname, "../../..", p), "utf8")

describe("the feedback flag is on every page", () => {
  it("the site's root layout loads it", () => {
    expect(read("app/layout.tsx")).toContain('s.src="/feedback.js"')
  })
  it("the quit page loads it", () => {
    expect(read("public/quit-tool.html")).toContain('<script src="/feedback.js" defer></script>')
  })
})
