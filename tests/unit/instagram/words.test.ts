/** Which Instagram comments ask for the tools (src/instagram/words.ts). */
import { describe, expect, it } from "vitest"

import { asksForTools, DM_TEXT } from "@/src/instagram/words"

describe("which comments ask for the tools", () => {
  it.each(["QUIT", "quit", "Quit!", "quit please", "QUITTT", "“Quit” 🙏", "Quit, I have tried this for ten years now", "ok man I really need this one QUIT"])("answers %s", (text) => {
    expect(asksForTools(text)).toBe(true)
  })
  it.each(["", "🔥🔥", "quite good", "quitting is hard", "never been a quitter", "I quit smoking three years ago and feel great"])("leaves %s alone", (text) => {
    expect(asksForTools(text)).toBe(false)
  })
  it("sends the link, within the 1,000 bytes Instagram takes", () => {
    expect(DM_TEXT).toContain("https://10kdaysclub.com/quit")
    expect(Buffer.byteLength(DM_TEXT)).toBeLessThan(1000)
  })
})
