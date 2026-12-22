import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import { describe, expect, it } from "vitest"

import { TOOL_NAMES } from "@/src/visits/labels"

describe("the dashboard's names", () => {
  it("has a name for every tool on the quit page's map", () => {
    const src = readFileSync(resolve(__dirname, "../../../src/quit/page/js/20-screens.js"), "utf8")
    const line = src.split("\n").find((l) => l.startsWith("const GROUPS = "))!
    const ids = [...line.matchAll(/\{ id: "([a-z0-9]+)", name:/g)].map((m) => m[1]!)
    expect(ids.length).toBeGreaterThan(10)
    expect(ids.filter((id) => !TOOL_NAMES[id])).toEqual([])
  })
})
