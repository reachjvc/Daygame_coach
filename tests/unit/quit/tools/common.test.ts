import { describe, expect, it } from "vitest"
import frame from "@/src/quit/data/frame.json"
import menu from "@/src/quit/data/menu.json"
import tooltext from "@/src/quit/data/tooltext.json"
import { clampScreen } from "@/src/quit/tools/common"
import { CHEER, FORECAST, FOUNDER, HEDGE, NO_RESET, SCREEN } from "@/src/quit/validate"

describe("clampScreen", () => {
  it("lands on the first unanswered screen for a missing, bad or too-high s", () => {
    expect(clampScreen(null, 7, 15)).toBe(7)
    expect(clampScreen("abc", 7, 15)).toBe(7)
    expect(clampScreen("99", 7, 15)).toBe(7)
    expect(clampScreen("0", 7, 15)).toBe(7)
  })
  it("keeps a valid earlier screen and allows the result screen", () => {
    expect(clampScreen("3", 7, 15)).toBe(3)
    expect(clampScreen("16", 40, 15)).toBe(16)
    expect(clampScreen("17", 40, 15)).toBe(16)
  })
})

/** Every string of a JSON value. */
function strings(x: unknown, out: string[] = []): string[] {
  if (typeof x === "string") out.push(x)
  else if (Array.isArray(x)) x.forEach((v) => strings(v, out))
  else if (x && typeof x === "object") Object.values(x).forEach((v) => strings(v, out))
  return out
}

describe("reader text rules over the UI text files", () => {
  const files = { "tooltext.json": tooltext, "menu.json": menu, "frame.json": frame }
  const rules = { SCREEN, CHEER, FOUNDER, FORECAST, NO_RESET, HEDGE }
  // The brief of Tool 5 fixes this wording for the rating question (it asks how much, it does not screen).
  const allowed: Record<string, string[]> = { SCREEN: ["How much is this you?"] }

  for (const [file, json] of Object.entries(files)) {
    const all = strings(json)
    it(`${file} has text to check`, () => {
      expect(all.length).toBeGreaterThan(5)
    })
    for (const [name, re] of Object.entries(rules)) {
      it(`${file} passes ${name}`, () => {
        expect(all.filter((s) => re.test(s) && !(allowed[name] ?? []).includes(s))).toEqual([])
      })
    }
  }
})
