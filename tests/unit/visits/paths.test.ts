import { describe, expect, it } from "vitest"

import { placeOfPath } from "@/src/visits/paths"

describe("page addresses in the visitor count", () => {
  it("replaces an id in the address, so it never points to one person", () => {
    expect(placeOfPath("/tracking/session/3f2c1a9e-8b7d-4c6e-9f10-2a3b4c5d6e7f")).toBe("/tracking/session/:id")
  })

  it("drops the query and the hash", () => {
    expect(placeOfPath("/auth/sign-up?email=a@b.c#top")).toBe("/auth/sign-up")
  })
})

describe("the words the count keeps", () => {
  it("has every word of every page's address", async () => {
    const { readdirSync } = await import("node:fs")
    const { resolve } = await import("node:path")
    const { PAGE_WORDS } = await import("@/src/visits/paths")
    const app = resolve(__dirname, "../../../app")
    const pages = readdirSync(app, { recursive: true, encoding: "utf8" }).filter((f) => /(^|\/)page\.tsx$/.test(f))
    const found = new Set(pages.flatMap((f) => f.split("/").slice(0, -1)).filter((w) => !/^[([]/.test(w)))
    expect([...found].filter((w) => !PAGE_WORDS.has(w))).toEqual([])
  })

  it("turns a word someone chose into :id", () => {
    expect(placeOfPath("/time/mysecretname")).toBe("/time/:id")
  })
})
