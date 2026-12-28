/** WHAT COUNTS AS ASKING, AND WHAT THE BOT SAYS (his ask, 2026-12-28). */

export const DM_TEXT = `Hey, good on you for taking the first step. Here are the free quit tools I built: https://10kdaysclub.com/quit

What are you quitting? Reply here, I read every one.`

export const PUBLIC_REPLY = "Sent, check your DMs (or message requests)."

/** A comment this short that holds the word is an ask; a longer one may only be talking about quitting. */
const SHORT = 4

/**
 * Does this comment ask for the tools? "QUIT", "Quit!", "quit please", "quuuit" do. In a longer comment the word must
 * come first or be in capitals, so "I quit smoking three years ago" is left alone.
 */
export function asksForTools(text: string): boolean {
  const words = text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) ?? []
  const isQuit = (w: string) => /^qu+i+t+$/i.test(w)
  if (!words.some(isQuit)) return false
  return words.length <= SHORT || isQuit(words[0]!) || words.some((w) => isQuit(w) && w === w.toUpperCase())
}
