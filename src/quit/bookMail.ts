/**
 * THE BOOK BY EMAIL (his ask, 2026-12-26: "we need to send the book to them on email with their answers, once they
 * have those").
 *
 * The quit page builds the book from the person's own ratings (src/quit/page/js/10-core.js, `bookParts2`), so the page
 * sends the book's words and this file checks them and writes the email. It goes only to the account's own confirmed
 * address (app/api/quit/book/route.ts), so a made-up book can only ever reach the person who made it up.
 *
 * The subject and the first line never name the habit: a phone shows both on its lock screen.
 */
import type { Email } from "@/src/email/sendEmail"
import { BRAND } from "@/src/shared/brand"

/** Largest book the route reads. The longest real one is about 60 KB. */
export const BOOK_MAX_BYTES = 200_000

/** One belief: the words, how much they believed it (1 to 5; 0: not rated) and the book's answer. */
export type BookBelief = { q: string; n: number; text: string[] }
export type BookChapter = { name: string; items: BookBelief[] }
/** `chapters`: what they believe, with the answers. `no`: the beliefs they rated 1 or 2. */
export type Book = { title: string; chapters: BookChapter[]; no: BookBelief[] }

const MAX_ITEMS = 150
const MAX_PARAS = 40

/** The page's five words for a rating (SCALE7 in src/quit/page/js); a unit test keeps the two the same. */
export const RATING_WORDS = ["Disagree strongly", "Disagree", "Neither", "Agree", "Agree strongly"] as const

const words = (v: unknown, max: number): string | null =>
  typeof v === "string" && v.trim() !== "" && v.length <= max && !v.includes("\u0000") ? v.trim() : null

function beliefs(v: unknown): BookBelief[] | null {
  if (!Array.isArray(v) || v.length > MAX_ITEMS) return null
  const out: BookBelief[] = []
  for (const item of v as unknown[]) {
    if (typeof item !== "object" || item === null) return null
    const { q, n, text } = item as Record<string, unknown>
    const question = words(q, 600)
    if (!question || !Number.isInteger(n) || (n as number) < 0 || (n as number) > 5) return null
    if (!Array.isArray(text) || text.length > MAX_PARAS) return null
    const paras = (text as unknown[]).map((p) => words(p, 6000))
    if (paras.some((p) => p === null)) return null
    out.push({ q: question, n: n as number, text: paras as string[] })
  }
  return out
}

/** The book in a request's body, or null when it is not one. A book with no belief in it is not a book. */
export function parseBook(body: unknown): Book | null {
  if (typeof body !== "object" || body === null) return null
  const b = body as Record<string, unknown>
  const title = words(b.title, 120)
  const no = beliefs(b.no)
  if (!title || !no || !Array.isArray(b.chapters) || b.chapters.length > 40) return null
  const chapters: BookChapter[] = []
  for (const c of b.chapters as unknown[]) {
    if (typeof c !== "object" || c === null) return null
    const name = words((c as Record<string, unknown>).name, 120)
    const items = beliefs((c as Record<string, unknown>).items)
    if (!name || !items) return null
    chapters.push({ name, items })
  }
  const total = no.length + chapters.reduce((s, c) => s + c.items.length, 0)
  return total > 0 && total <= MAX_ITEMS ? { title, chapters, no } : null
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const said = (n: number) => (n > 0 ? `You said: ${RATING_WORDS[n - 1]} (${n} of 5)` : null)

const LINK = `https://${BRAND.domain}/quit`
const FIRST = "Here is your book, with your own answers in it. Keep it for a hard day."
const NO_TITLE = "The ones you don't believe"
const NO_LEAD = "You rated these 1 or 2. You're right about them."
const WHY = `You get this because you made a free account at ${BRAND.domain}. Your answers are private: think before you forward it.`

function asText(book: Book): string {
  const belief = (b: BookBelief) => [b.q, said(b.n), "", b.text.join("\n\n")].filter((l) => l !== null).join("\n")
  const parts = [FIRST, book.title.toUpperCase()]
  book.chapters.forEach((c, i) => parts.push(`CHAPTER ${i + 1}: ${c.name}`, ...c.items.map(belief)))
  if (book.no.length) parts.push(NO_TITLE.toUpperCase(), NO_LEAD, ...book.no.map(belief))
  parts.push(`Open your book and the other tools: ${LINK}`, WHY)
  return parts.join("\n\n")
}

function asHtml(book: Book): string {
  const p = (s: string, style = "") => `<p style="margin:0 0 14px;font-size:16px;line-height:1.6;${style}">${esc(s)}</p>`
  const belief = (b: BookBelief) => {
    const rating = said(b.n)
    return (
      `<h3 style="margin:26px 0 6px;font-size:18px;line-height:1.35;">${esc(b.q)}</h3>` +
      (rating ? p(rating, "font-size:14px;color:#b4430f;font-weight:600;") : "") +
      b.text.map((t) => p(t)).join("")
    )
  }
  const chapter = (small: string, name: string, inside: string) =>
    `<div style="border-top:1px solid #e3e5ea;margin-top:30px;padding-top:24px;"><p style="margin:0 0 4px;font-size:13px;color:#666;">${esc(small)}</p>` +
    `<h2 style="margin:0;font-size:22px;line-height:1.3;">${esc(name)}</h2>${inside}</div>`
  return (
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Your book</title></head>` +
    `<body style="margin:0;padding:16px;background:#f6f7f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1a1a1a;">` +
    `<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px 20px;">` +
    p(FIRST) +
    `<h1 style="margin:18px 0 0;font-size:27px;line-height:1.25;">${esc(book.title)}</h1>` +
    book.chapters.map((c, i) => chapter(`Chapter ${i + 1}`, c.name, c.items.map(belief).join(""))).join("") +
    (book.no.length ? chapter("Last", NO_TITLE, p(NO_LEAD, "margin-top:10px;") + book.no.map(belief).join("")) : "") +
    `<p style="margin:32px 0 0;"><a href="${LINK}" style="display:inline-block;background:#1a1a1a;color:#ffffff;text-decoration:none;padding:13px 24px;border-radius:8px;font-size:16px;font-weight:600;">Open your tools</a></p>` +
    `</div><p style="max-width:520px;margin:16px auto;font-size:12.5px;line-height:1.5;color:#666;text-align:center;">${esc(WHY)}</p></body></html>`
  )
}

export function bookEmail(to: string, book: Book, key: string): Email {
  return { to, subject: `Your book from ${BRAND.name}`, text: asText(book), html: asHtml(book), key }
}
