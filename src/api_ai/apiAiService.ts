/**
 * API AI Service - Business Logic Layer
 *
 * This service provides the public API for AI usage tracking and budget management.
 * API routes and scenarios should import from this service, not directly from apiAiRepo.
 */

import { USER_BUDGET_CENTS, getWarningLevel, pricingFor } from "./config"
import {
  logAIUsage as repoLogAIUsage,
  getUserAIUsage as repoGetUserAIUsage,
  getAllUsersSpending as repoGetAllUsersSpending,
} from "./apiAiRepo"
import type {
  AIUsageInsert,
  ModelName,
  UserSpendingSummary,
  AIFeature,
  TokenUsage,
  CostBreakdown,
  WarningLevel,
} from "./types"

// ─────────────────────────────────────────────────────────────────────────────
// Cost Calculation
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Calculate cost in cents from token usage
 * @param model Model name (determines pricing)
 * @param usage Token usage from AI SDK
 * @returns Cost breakdown in cents
 */
export function calculateCost(model: string, usage: TokenUsage): CostBreakdown {
  const pricing = pricingFor(model)

  // Convert per-million-token pricing to per-token, then to cents
  const inputCostCents = (usage.inputTokens / 1_000_000) * pricing.input * 100
  const outputCostCents = (usage.outputTokens / 1_000_000) * pricing.output * 100
  const cacheCreationCostCents =
    ((usage.cacheCreationTokens || 0) / 1_000_000) * pricing.cacheWrite * 100
  const cacheReadCostCents = ((usage.cacheReadTokens || 0) / 1_000_000) * pricing.cacheRead * 100

  return {
    inputCostCents,
    outputCostCents,
    cacheCreationCostCents,
    cacheReadCostCents,
    totalCostCents:
      inputCostCents + outputCostCents + cacheCreationCostCents + cacheReadCostCents,
  }
}

// Budget checks live in the AI guard (src/api_ai/aiGuard.ts): every call books
// its cost against the cap in the database before it runs.

// ─────────────────────────────────────────────────────────────────────────────
// Usage Logging
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Log AI usage with automatic cost calculation
 * @param params AI call details
 */
export async function logAIUsage(params: {
  userId: string
  feature: AIFeature
  scenarioId?: string
  model: ModelName
  operation: string
  usage: TokenUsage
  responseTimeMs?: number
  error?: string
}): Promise<void> {
  const costs = calculateCost(params.model, params.usage)

  const insert: AIUsageInsert = {
    user_id: params.userId,
    feature: params.feature,
    scenario_id: params.scenarioId,
    operation: params.operation as any,
    model: params.model,
    input_tokens: params.usage.inputTokens,
    output_tokens: params.usage.outputTokens,
    cache_creation_tokens: params.usage.cacheCreationTokens || 0,
    cache_read_tokens: params.usage.cacheReadTokens || 0,
    input_cost_cents: costs.inputCostCents,
    output_cost_cents: costs.outputCostCents,
    cache_creation_cost_cents: costs.cacheCreationCostCents,
    cache_read_cost_cents: costs.cacheReadCostCents,
    total_cost_cents: costs.totalCostCents,
    response_time_ms: params.responseTimeMs,
    error: params.error,
  }

  await repoLogAIUsage(insert)
}

// ─────────────────────────────────────────────────────────────────────────────
// User Spending Summary
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Get comprehensive spending summary for a user
 * @param userId User ID
 * @returns Spending summary with budget info and breakdown by feature
 */
export async function getUserSpendingSummary(userId: string): Promise<UserSpendingSummary> {
  const usage = await repoGetUserAIUsage(userId, 30)

  const totalCostCents = usage.reduce((sum, log) => sum + Number(log.total_cost_cents), 0)
  const byFeature: Record<AIFeature, number> = {} as any

  for (const log of usage) {
    byFeature[log.feature] = (byFeature[log.feature] || 0) + Number(log.total_cost_cents)
  }

  const remainingCents = USER_BUDGET_CENTS - totalCostCents
  const usagePercentage = totalCostCents / USER_BUDGET_CENTS
  const warningLevel = getWarningLevel(usagePercentage)

  return {
    user_id: userId,
    total_cost_cents: totalCostCents,
    total_cost_dollars: totalCostCents / 100,
    total_calls: usage.length,
    by_feature: byFeature,
    budget_limit_cents: USER_BUDGET_CENTS,
    remaining_cents: Math.max(0, remainingCents),
    usage_percentage: usagePercentage,
    warning_level: warningLevel,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Admin Analytics
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Get spending summary for all users (admin only)
 * @returns Array of user spending summaries
 */
export async function getAllUsersSpendingSummary() {
  return repoGetAllUsersSpending()
}

// ─────────────────────────────────────────────────────────────────────────────
// Re-export types for convenience
// ─────────────────────────────────────────────────────────────────────────────

export type { UserSpendingSummary, AIFeature, AIOperation, ModelName, WarningLevel } from "./types"
