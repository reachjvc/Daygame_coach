/**
 * THE SITE NEVER FALLS BACK TO A CLAUDE MODEL ANTHROPIC HAS RETIRED.
 *
 * The Scenarios chat and the Q&A use `AI_MODEL` when it is set, else
 * DEFAULT_CLAUDE_MODEL (src/api_ai/config.ts). A retired model answers every
 * call with an error, so a retired name as the default, or typed anywhere in
 * the site's code, silently turns a feature off. This list holds the retired
 * ids from Anthropic's model list (retired on or before 30 Nov 2026); add new
 * retirements here when Anthropic announces them.
 */
import { describe, test, expect, afterEach, vi } from "vitest"
import * as fs from "fs"
import * as path from "path"

import { DEFAULT_CLAUDE_MODEL, MODEL_PRICING, claudeModel } from "@/src/api_ai/config"
import type { ModelName } from "@/src/api_ai/types"

const RETIRED_MODEL_IDS = [
  "claude-sonnet-4-5-20250929", // retired 30 Nov 2026
  "claude-opus-4-1-20250805",
  "claude-sonnet-4-20250514",
  "claude-opus-4-20250514",
  "claude-3-haiku-20240307",
  "claude-3-7-sonnet-20250219",
  "claude-3-5-haiku-20241022",
  "claude-3-opus-20240229",
  "claude-3-5-sonnet-20241022",
  "claude-3-5-sonnet-20240620",
  "claude-3-sonnet-20240229",
  "claude-2.1",
  "claude-2.0",
]

const root = path.resolve(__dirname, "../../..")

function sourceFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules" && !entry.name.startsWith(".")) out.push(...sourceFiles(full))
    } else if (/\.(ts|tsx|js|mjs|cjs)$/.test(entry.name)) {
      out.push(full)
    }
  }
  return out
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe("the Claude model the site falls back to", () => {
  test("is not a retired model", () => {
    expect(RETIRED_MODEL_IDS).not.toContain(DEFAULT_CLAUDE_MODEL)
  })

  test("has its own row in the price table, so spend is counted at its real price", () => {
    expect(MODEL_PRICING[DEFAULT_CLAUDE_MODEL as ModelName]).toBeDefined()
  })

  test("is what the chat and the Q&A use when AI_MODEL is not set", () => {
    vi.stubEnv("AI_MODEL", "")

    expect(claudeModel()).toBe(DEFAULT_CLAUDE_MODEL)
  })

  test("no file under src/ or app/ names a retired model", () => {
    const offenders: string[] = []
    for (const dir of ["src", "app"]) {
      for (const file of sourceFiles(path.join(root, dir))) {
        const text = fs.readFileSync(file, "utf-8")
        for (const id of RETIRED_MODEL_IDS) {
          if (text.includes(id)) offenders.push(`${path.relative(root, file)}: ${id}`)
        }
      }
    }
    expect(offenders, "use DEFAULT_CLAUDE_MODEL from src/api_ai/config.ts").toEqual([])
  })
})
