/**
 * HER LINE IN THE SCENARIOS CHAT: WHAT IS SENT, AND WHAT HAPPENS WHEN AN ANSWER IS UNUSABLE.
 *
 * `generateAIResponse` (src/scenarios/keepitgoing/chat.ts) asks Claude for
 * her next line, and once more when the first answer broke a rule or came
 * back empty or cut off. Claude is replaced here: `askClaude` is a mock and
 * nothing is booked or called.
 */
import { describe, test, expect, vi, beforeEach, afterEach } from "vitest"

const guard = vi.hoisted(() => ({ askClaude: vi.fn() }))
vi.mock("@/src/api_ai/aiGuard", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/src/api_ai/aiGuard")>()),
  ...guard,
}))

import { ClaudeNoAnswerError } from "@/src/api_ai/aiGuard"
import { generateAIResponse } from "@/src/scenarios/keepitgoing/chat"
import { generateKeepItGoingScenario } from "@/src/scenarios/keepitgoing"
import { getBucketProfile, getInterestBucket } from "@/src/scenarios/keepitgoing/realisticProfiles"

const context = generateKeepItGoingScenario("test-seed", "en")
const maxWords = getBucketProfile(getInterestBucket(context.interestLevel)).wordCount.max
/** One sentence, far over every word limit. */
const tooLong = Array.from({ length: 60 }, (_, i) => `word${i}`).join(" ")

const respond = () =>
  generateAIResponse({ context, userMessage: "Nice coat.", quality: "neutral", conversationHistory: [], userId: "user-1" })

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubEnv("USE_CLAUDE_CODE", "")
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe("what her line is asked with", () => {
  test("the conversation starts with his opener, then her first line, and ends with his new line", async () => {
    guard.askClaude.mockResolvedValue("Thanks.")

    await respond()

    const messages = guard.askClaude.mock.calls[0][1].messages
    expect(messages[0]).toEqual({ role: "user", content: context.situation.yourOpener.en })
    expect(messages[1]).toEqual({ role: "assistant", content: context.situation.herFirstResponse.en })
    expect(messages.at(-1)).toEqual({ role: "user", content: "Nice coat." })
  })
})

describe("when an answer is unusable", () => {
  test.each(["refused", "cut off", "empty"] as const)(
    "a first answer that only broke the length rule is kept, trimmed, when the retry is %s",
    async (reason) => {
      guard.askClaude.mockResolvedValueOnce(tooLong).mockRejectedValueOnce(new ClaudeNoAnswerError(reason))

      const line = await respond()

      expect(tooLong.startsWith(line)).toBe(true)
      expect(line.split(/\s+/).length).toBeLessThanOrEqual(maxWords)
    }
  )

  test("an empty first answer gets one retry, and her line is the retry's", async () => {
    guard.askClaude.mockRejectedValueOnce(new ClaudeNoAnswerError("empty")).mockResolvedValueOnce("Thanks.")

    expect(await respond()).toBe("Thanks.")
    expect(guard.askClaude).toHaveBeenCalledTimes(2)
  })

  test("a cut-off first answer whose retry is also unusable ends in the no-answer error", async () => {
    guard.askClaude
      .mockRejectedValueOnce(new ClaudeNoAnswerError("cut off"))
      .mockRejectedValueOnce(new ClaudeNoAnswerError("empty"))

    await expect(respond()).rejects.toThrow(ClaudeNoAnswerError)
  })

  test("a refused first answer is passed on without a retry", async () => {
    guard.askClaude.mockRejectedValueOnce(new ClaudeNoAnswerError("refused"))

    await expect(respond()).rejects.toThrow(ClaudeNoAnswerError)
    expect(guard.askClaude).toHaveBeenCalledTimes(1)
  })
})
