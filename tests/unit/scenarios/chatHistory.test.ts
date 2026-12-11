/**
 * THE CHAT SENDS ONLY HIS LINES AND HERS AS THE CONVERSATION.
 *
 * Coach lines (scores, the spend-cap line, "she didn't answer") and the
 * scene-setting introduction must never reach the model as something she said.
 */
import { describe, test, expect } from "vitest"

import { conversationHistoryFor, type ChatLine } from "@/src/scenarios/chatHistory"

describe("the conversation the chat sends", () => {
  test("leaves out coach lines, such as the no-answer line", () => {
    const lines: ChatLine[] = [
      { sender: "user", text: "Nice coat." },
      { sender: "coach", text: "She didn't answer that one. Try again." },
    ]

    expect(conversationHistoryFor(lines)).toEqual([{ role: "user", content: "Nice coat." }])
  })

  test("leaves out the introduction", () => {
    const lines: ChatLine[] = [
      { sender: "ai", text: "*A woman appears on the street ahead of you.*", isIntroduction: true },
      { sender: "user", text: "Hi." },
    ]

    expect(conversationHistoryFor(lines)).toEqual([{ role: "user", content: "Hi." }])
  })

  test("keeps his lines and hers in order, his as the user and hers as the assistant", () => {
    const lines: ChatLine[] = [
      { sender: "user", text: "Hi." },
      { sender: "ai", text: "*smiles* Hey." },
      { sender: "coach", text: "Score 6/10" },
      { sender: "user", text: "Where are you headed?" },
    ]

    expect(conversationHistoryFor(lines)).toEqual([
      { role: "user", content: "Hi." },
      { role: "assistant", content: "*smiles* Hey." },
      { role: "user", content: "Where are you headed?" },
    ])
  })
})
