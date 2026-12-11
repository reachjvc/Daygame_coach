/**
 * API AI Configuration
 *
 * Model pricing, user budgets, and warning thresholds.
 */

import type { ModelName, WarningLevel } from "./types"

// ─────────────────────────────────────────────────────────────────────────────
// The model
// ─────────────────────────────────────────────────────────────────────────────

/**
 * THE CLAUDE MODEL THE SITE'S API CALLS USE WHEN `AI_MODEL` IS NOT SET.
 *
 * Claude Haiku 5.5, the current small, fast model. How each model is asked
 * for an answer is in CLAUDE_REQUEST_SETTINGS below; a model in `AI_MODEL`
 * without a row there gets the conservative settings.
 * tests/unit/api_ai/noRetiredModel.test.ts fails if this names a retired model.
 */
export const DEFAULT_CLAUDE_MODEL = "claude-haiku-5-5" satisfies ModelName

/** The model for the Scenarios chat and the Q&A: `AI_MODEL` when set, else the default. */
export function claudeModel(): string {
  return process.env.AI_MODEL || DEFAULT_CLAUDE_MODEL
}

// ─────────────────────────────────────────────────────────────────────────────
// Model Pricing (USD per million tokens)
// Source: https://www.anthropic.com/pricing
// ─────────────────────────────────────────────────────────────────────────────

/** One price card, USD per million tokens. */
export type ModelRates = {
  input: number // USD per 1M input tokens
  output: number // USD per 1M output tokens
  cacheWrite: number // USD per 1M cache write tokens (5-minute cache)
  cacheRead: number // USD per 1M cache read tokens
}

/**
 * A model's prices. `longPrompt`: a second card for prompts longer than
 * `aboveTokens` (every input token counts, cached ones included).
 */
export type ModelPrice = ModelRates & { longPrompt?: ModelRates & { aboveTokens: number } }

export const MODEL_PRICING: Record<ModelName, ModelPrice> = {
  // Claude Haiku 5.5: $0.10 / $0.50 for prompts up to 100K tokens, $0.50 /
  // $2.50 above. Cache reads are 0.1x and 5-minute cache writes 1.25x the
  // input rate of the card in use.
  "claude-haiku-5-5": {
    input: 0.1,
    output: 0.5,
    cacheWrite: 0.125,
    cacheRead: 0.01,
    longPrompt: {
      aboveTokens: 100_000,
      input: 0.5,
      output: 2.5,
      cacheWrite: 0.625,
      cacheRead: 0.05,
    },
  },
  "claude-haiku-4-5-20251001": {
    input: 1.0,
    output: 5.0,
    cacheWrite: 1.25,
    cacheRead: 0.1,
  },
  "claude-opus-4-5-20251101": {
    input: 5.0,
    output: 25.0,
    cacheWrite: 6.25,
    cacheRead: 0.5,
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// Request settings per model (src/api_ai/aiGuard.ts)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * How a model is asked for a short answer without thinking.
 * `effort`: send the call's effort level. Claude Haiku 4.5 and older models
 * answer an effort level with an error.
 * `thinking`: "send-disabled" sends `thinking: disabled`, for a model that
 * thinks unless told not to; "omit" sends no thinking field, for a model that
 * thinks only when asked. No model is ever sent a temperature.
 */
export type ClaudeRequestSettings = { effort: boolean; thinking: "send-disabled" | "omit" }

/** Every model with a price row has settings its API accepts. */
export const CLAUDE_REQUEST_SETTINGS: Record<ModelName, ClaudeRequestSettings> = {
  "claude-haiku-5-5": { effort: true, thinking: "send-disabled" },
  "claude-haiku-4-5-20251001": { effort: false, thinking: "omit" },
  "claude-opus-4-5-20251101": { effort: false, thinking: "omit" },
}

/**
 * The settings for a model with no row: no effort, no thinking field. Every
 * Claude model Anthropic serves accepts this shape (Claude Sonnet 5.5 and
 * Claude Opus 5.5 refuse `thinking: disabled`, so it is never sent to them).
 * The newer models then think by default, which can use up a short output
 * limit: give a model its own row before relying on it.
 */
export const CONSERVATIVE_REQUEST_SETTINGS: ClaudeRequestSettings = { effort: false, thinking: "omit" }

export function requestSettingsFor(model: string): ClaudeRequestSettings {
  return CLAUDE_REQUEST_SETTINGS[model as ModelName] ?? CONSERVATIVE_REQUEST_SETTINGS
}

// ─────────────────────────────────────────────────────────────────────────────
// User Budget Limits
// ─────────────────────────────────────────────────────────────────────────────

// User budget: $0.20 (1/50 of $10)
export const USER_BUDGET_CENTS = 20

/**
 * EVERY FEATURE THAT CALLS CLAUDE, AND ITS PER-USER SPEND CAP (USD CENTS, ALL TIME).
 *
 * The owner sets these numbers. Each starts at the Scenarios chat's 20 cents.
 * A person's calls in one feature stop once that feature's spend would pass
 * its cap. Every call goes through src/api_ai/aiGuard.ts, which checks this
 * list; a new AI feature needs its own line here before it can call Claude.
 *
 * "scenario-lab" and "vision-plan" run on the Claude program (Max
 * subscription), which bills no tokens: their spend is the price the program
 * reports for the tokens it used, and its own hidden instructions make each
 * call cost several cents.
 */
export const AI_SPEND_CAPS_CENTS = {
  "keep-it-going": USER_BUDGET_CENTS, // Scenarios chat
  "scenario-lab": USER_BUDGET_CENTS, // Scenario Lab (test page)
  "vision-plan": USER_BUDGET_CENTS, // Vision plan (test pages only, off on the live site)
} as const satisfies Record<string, number>

export type CappedAIFeature = keyof typeof AI_SPEND_CAPS_CENTS

/** What a person sees when a feature's cap is reached. */
export const AI_CAP_REACHED_MESSAGE =
  "You've used all your AI practice for now. Message us if you'd like more."

/**
 * What a person sees in the Scenarios chat (the one feature on the API) when
 * Claude answered but gave nothing usable: refused, cut off, or empty.
 */
export const AI_NO_ANSWER_MESSAGE = "She didn't answer that one. Try again."

// ─────────────────────────────────────────────────────────────────────────────
// Booking a call before it runs (src/api_ai/aiGuard.ts)
//
// A call books its expected cost first, so calls fired together cannot all
// slip under the cap. The guess is meant to be high; the real price replaces it
// the moment the call returns.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Prompt characters per token when guessing a call's cost. On Claude Haiku 5.5
 * real English text runs about 3 characters per token (its tokenizer counts
 * about 30% more tokens than the older models' 4), and Danish runs fewer. 2
 * keeps the guess above the real count for both; at these prices the extra
 * booking is a fraction of a cent.
 */
export const ESTIMATE_CHARS_PER_TOKEN = 2

/** The Claude program adds its own instructions to every prompt: tokens to add to the guess. */
export const CLI_OVERHEAD_TOKENS = 30_000

/** The Claude program has no output limit to read: output tokens to assume for the guess. */
export const CLI_OUTPUT_TOKENS_GUESS = 1_500

/**
 * Prices the guess for a Claude program call assumes (its model is not
 * reported up front). Its real spend is the price the program reports, so
 * this only sets how much each call books while it runs; at the unknown-model
 * ceiling below, one call would book most of a 20-cent cap.
 */
export const CLI_PRICE_GUESS: ModelRates = {
  input: 5.0,
  output: 25.0,
  cacheWrite: 6.25,
  cacheRead: 0.5,
}

/**
 * THE PRICES FOR A MODEL THE PRICE TABLE DOES NOT LIST: a ceiling at least as high
 * as the dearest Claude model Anthropic serves, so a guess or a count is never
 * too low. As of December 2026 that is Claude Fable 5.1 and Claude Fable 5
 * ($10 in / $50 out per million tokens; cache reads up to $1). Raise it if a
 * dearer model comes out.
 */
export const UNKNOWN_MODEL_PRICE_CEILING: ModelRates = {
  input: 10.0,
  output: 50.0,
  cacheWrite: 12.5,
  cacheRead: 1.0,
}

/**
 * The prices for one call: the model's card for a prompt of `promptTokens`
 * (its long-prompt card above that card's threshold), or the ceiling for a
 * model the table does not list.
 */
export function pricingFor(model: string, promptTokens = 0): ModelRates {
  const known = MODEL_PRICING[model as ModelName]
  if (!known) return UNKNOWN_MODEL_PRICE_CEILING
  const card = known.longPrompt && promptTokens > known.longPrompt.aboveTokens ? known.longPrompt : known
  return { input: card.input, output: card.output, cacheWrite: card.cacheWrite, cacheRead: card.cacheRead }
}

// ─────────────────────────────────────────────────────────────────────────────
// Warning Thresholds
// ─────────────────────────────────────────────────────────────────────────────

export const WARNING_THRESHOLDS = {
  low: 0.2, // 20% of budget used
  medium: 0.4, // 40% of budget used
  high: 0.6, // 60% of budget used
  critical: 0.8, // 80% of budget used
  exceeded: 0.9, // 90% of budget used
} as const

/**
 * Determine warning level based on usage percentage
 */
export function getWarningLevel(usagePercentage: number): WarningLevel {
  if (usagePercentage >= 1.0) return "exceeded"
  if (usagePercentage >= WARNING_THRESHOLDS.exceeded) return "critical"
  if (usagePercentage >= WARNING_THRESHOLDS.critical) return "high"
  if (usagePercentage >= WARNING_THRESHOLDS.high) return "medium"
  if (usagePercentage >= WARNING_THRESHOLDS.medium) return "low"
  return "none"
}
