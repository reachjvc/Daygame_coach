/**
 * WHAT A CLAUDE HAIKU 5.5 CALL COSTS, AS THE SPEND CAP COUNTS IT.
 *
 * Claude Haiku 5.5 has two price cards, picked by the prompt's length:
 * $0.10 in / $0.50 out per million tokens up to 100K prompt tokens,
 * $0.50 / $2.50 above. Cache reads are 0.1x and 5-minute cache writes 1.25x
 * the card's input price. Pure arithmetic: nothing is called, nothing is written.
 */
import { describe, test, expect, vi } from "vitest"

vi.mock("@/src/db/server", () => ({ createAdminSupabaseClient: vi.fn() }))

import { calculateCost } from "@/src/api_ai/apiAiService"
import { MODEL_PRICING, UNKNOWN_MODEL_PRICE_CEILING } from "@/src/api_ai/config"

const HAIKU = "claude-haiku-5-5"

describe("Claude Haiku 5.5 prices", () => {
  test("a prompt of 100K tokens or fewer is priced at $0.10 in and $0.50 out per million", () => {
    const cost = calculateCost(HAIKU, { inputTokens: 100_000, outputTokens: 1_000_000 })

    // 100,000 x $0.10 + 1,000,000 x $0.50, per million, in cents.
    expect(cost.totalCostCents).toBeCloseTo(1 + 50, 6)
  })

  test("a prompt over 100K tokens is priced at $0.50 in and $2.50 out per million", () => {
    const cost = calculateCost(HAIKU, { inputTokens: 100_001, outputTokens: 1_000_000 })

    // 100,001 x $0.50 + 1,000,000 x $2.50, per million, in cents.
    expect(cost.totalCostCents).toBeCloseTo(5.00005 + 250, 6)
  })

  test("cached prompt tokens count toward the 100K line", () => {
    const cost = calculateCost(HAIKU, { inputTokens: 1_000, outputTokens: 0, cacheReadTokens: 200_000 })

    // Above the line: 1,000 x $0.50 + 200,000 x $0.05, per million, in cents.
    expect(cost.totalCostCents).toBeCloseTo(0.05 + 1, 6)
  })

  test("cache reads cost a tenth, and 5-minute cache writes 1.25 times, the input price", () => {
    const cost = calculateCost(HAIKU, {
      inputTokens: 0,
      outputTokens: 0,
      cacheReadTokens: 10_000,
      cacheCreationTokens: 10_000,
    })

    expect(cost.cacheReadCostCents).toBeCloseTo((10_000 * 0.01 * 100) / 1_000_000, 9)
    expect(cost.cacheCreationCostCents).toBeCloseTo((10_000 * 0.125 * 100) / 1_000_000, 9)
  })
})

describe("a model the price table does not list", () => {
  test("is priced at the ceiling, never at a cheaper row", () => {
    const cost = calculateCost("claude-sonnet-5-5", { inputTokens: 1_000_000, outputTokens: 1_000_000 })

    expect(cost.totalCostCents).toBeCloseTo((UNKNOWN_MODEL_PRICE_CEILING.input + UNKNOWN_MODEL_PRICE_CEILING.output) * 100, 6)
  })

  test("the ceiling is no lower than the dearest Claude model served in Dec 2026 ($10 in, $50 out per million)", () => {
    expect(UNKNOWN_MODEL_PRICE_CEILING.input).toBeGreaterThanOrEqual(10)
    expect(UNKNOWN_MODEL_PRICE_CEILING.output).toBeGreaterThanOrEqual(50)
  })

  test("the ceiling is no lower than any row in the price table", () => {
    for (const [model, row] of Object.entries(MODEL_PRICING)) {
      for (const card of row.longPrompt ? [row, row.longPrompt] : [row]) {
        expect(UNKNOWN_MODEL_PRICE_CEILING.input, model).toBeGreaterThanOrEqual(card.input)
        expect(UNKNOWN_MODEL_PRICE_CEILING.output, model).toBeGreaterThanOrEqual(card.output)
        expect(UNKNOWN_MODEL_PRICE_CEILING.cacheWrite, model).toBeGreaterThanOrEqual(card.cacheWrite)
        expect(UNKNOWN_MODEL_PRICE_CEILING.cacheRead, model).toBeGreaterThanOrEqual(card.cacheRead)
      }
    }
  })
})
