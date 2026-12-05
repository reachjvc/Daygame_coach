// @vitest-environment node
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join, resolve } from "node:path"
import { describe, expect, it } from "vitest"

const TOOLS = resolve(__dirname, "../../../src/quit/tools")
const textFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    return statSync(p).isDirectory() ? textFiles(p) : n === "text.ts" ? [p] : []
  })

describe("where the tools say answers are kept", () => {
  it("no tool text says 'this phone' or 'this device': the page may be open on a computer", () => {
    const files = [...textFiles(TOOLS), resolve(__dirname, "../../../src/quit/data/tooltext.json")]
    expect(files.length).toBeGreaterThan(5)
    for (const f of files) expect({ f, hit: /this (phone|device)\b/i.test(readFileSync(f, "utf8")) }).toEqual({ f, hit: false })
  })
})
