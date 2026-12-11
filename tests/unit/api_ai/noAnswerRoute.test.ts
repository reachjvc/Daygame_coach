/**
 * WHEN SHE GIVES NO USABLE ANSWER, THE CHAT GETS A SHORT LINE AND A CODE.
 *
 * Claude can answer with nothing usable (refused, cut off, or empty). The
 * Scenarios chat route then answers with the code "AI_NO_ANSWER" and a short
 * line, which the chat window shows as a coach line, not as hers. The service
 * is replaced; Claude is never called.
 */
import { describe, test, expect, vi } from "vitest"

const auth = vi.hoisted(() => ({
  requirePremium: vi.fn(async () => ({ success: true, userId: "user-1" })),
}))
const noAnswer = vi.hoisted(() => async () => {
  const { ClaudeNoAnswerError } = await import("@/src/api_ai/aiGuard")
  throw new ClaudeNoAnswerError("cut off")
})

vi.mock("@/src/db/auth", async (importOriginal) => ({ ...(await importOriginal<object>()), ...auth }))
vi.mock("@/src/scenarios", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  handleChatMessage: noAnswer,
}))

import { AI_NO_ANSWER_MESSAGE } from "@/src/api_ai/config"
import { POST as chatPOST } from "@/app/api/scenarios/chat/route"

const post = (body: unknown) =>
  new Request("http://localhost/api", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })

describe("the Scenarios chat, when Claude gives no usable answer", () => {
  test("answers with the no-answer code and its short line", async () => {
    const res = await chatPOST(post({ message: "hi", scenario_type: "keep-it-going" }))

    expect(res.status).toBe(502)
    expect(await res.json()).toEqual({ error: AI_NO_ANSWER_MESSAGE, code: "AI_NO_ANSWER" })
  })
})
