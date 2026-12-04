import { ollamaBaseUrl } from "@/src/shared/ollama"

import type { QAConfig } from "./types"

/**
 * Q&A slice configuration.
 * Defaults can be overridden by environment variables.
 */
export const QA_CONFIG: QAConfig = {
  ollama: {
    // Read when used, so an unset OLLAMA_API_URL fails that request with
    // "not configured" rather than at import. See src/shared/ollama.ts.
    get baseUrl() {
      return ollamaBaseUrl()
    },
    chatModel: process.env.OLLAMA_MODEL || "llama3.1",
    embeddingModel: "nomic-embed-text",
    temperature: 0.5,
    topP: 0.95,
  },

  claude: {
    model: process.env.AI_MODEL || "claude-3-5-haiku-20241022",
    temperature: 0.7,
  },

  rag: {
    chunkSize: 1500,
    chunkOverlap: 150,
    maxContextChunks: 5,
    similarityThreshold: 0.5,
  },

  defaults: {
    provider: "ollama", // Only use local Ollama (no paid API calls)
    // Retrieve more examples when available so answers can show multiple real-conversation excerpts.
    topK: 8,
    minScore: 0.5,
    maxChunkChars: 8000,
    // Prefer longer, more complete answers (fuller examples + principles).
    maxOutputTokens: 2048,
    temperature: 0.7,
  },
}

/**
 * Rate limiting configuration.
 */
export const RATE_LIMITS = {
  perMinute: 10,
  perHour: 50,
  perDay: 200,
}

/**
 * Validation limits.
 */
export const VALIDATION_LIMITS = {
  maxQuestionChars: 2000,
  maxTopK: 20,
  maxOutputTokens: 4096,
}

/**
 * Timeout configuration.
 */
export const TIMEOUT_CONFIG = {
  /** Maximum time to wait for QA API response (ms) */
  qaRequestTimeoutMs: 30000,
}
