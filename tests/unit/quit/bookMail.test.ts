/** The book by email: which books are accepted, and what the email says (src/quit/bookMail.ts). */
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

import { RATING_WORDS, bookEmail, parseBook, type Book } from "@/src/quit/bookMail"

const book: Book = {
  title: "What nicotine really gives you",
  chapters: [{ name: "Feelings", items: [{ q: "Smoking helps me relax", n: 5, text: ["First answer.", "Second answer."] }] }],
  no: [{ q: "I like the smell", n: 1, text: ["You're right."] }],
}

describe("parseBook", () => {
  it("accepts a book as the page sends it", () => {
    expect(parseBook(structuredClone(book))).toEqual(book)
  })

  it.each([
    ["no belief at all", { ...book, chapters: [], no: [] }],
    ["a rating over 5", { ...book, no: [{ q: "x", n: 6, text: [] }] }],
    ["words that are not text", { ...book, no: [{ q: "x", n: 1, text: [5] }] }],
    ["no title", { ...book, title: "" }],
    ["nothing", null],
  ])("refuses %s", (_, body) => {
    expect(parseBook(body)).toBeNull()
  })
})

describe("bookEmail", () => {
  const mail = bookEmail("sam@example.com", book, "k")

  it("holds every belief, its rating and its answer, in both versions", () => {
    for (const version of [mail.text, mail.html!.replace(/&#39;/g, "'")]) {
      for (const words of ["Smoking helps me relax", "You said: Agree strongly (5 of 5)", "First answer.", "Second answer.", "I like the smell", "You said: Disagree strongly (1 of 5)"]) {
        expect(version).toContain(words)
      }
    }
  })

  it("names no habit in the subject or the first line, which a phone shows on its lock screen", () => {
    expect(`${mail.subject} ${mail.text.split("\n")[0]}`).not.toMatch(/nicotine|smok|quit/i)
  })

  it("shows the person's own words as text, never as part of the page", () => {
    const own = bookEmail("sam@example.com", { ...book, no: [{ q: '<img src="x">', n: 1, text: [] }] }, "k")
    expect(own.html).toContain("&lt;img src=&quot;x&quot;&gt;")
  })
})

it("the rating words are the page's own", () => {
  expect(readFileSync("src/quit/page/js/41-cost6-beliefs.js", "utf8")).toContain(`const SCALE7 = ${JSON.stringify(RATING_WORDS).replaceAll(",", ", ")};`)
})
