/**
 * The conversation the Scenarios chat sends with each new line: his lines and
 * hers, in order. The scene-setting introduction and every coach line (scores,
 * milestones, the spend-cap line, "she didn't answer") are left out, so the
 * model never reads them as something she said.
 */
export type ChatLine = {
  sender: "user" | "ai" | "coach"
  text: string
  isIntroduction?: boolean
}

export function conversationHistoryFor(lines: ChatLine[]): Array<{ role: "user" | "assistant"; content: string }> {
  return lines
    .filter((line) => !line.isIntroduction && line.sender !== "coach")
    .map((line) => ({
      role: line.sender === "user" ? "user" : "assistant",
      content: line.text,
    }))
}
