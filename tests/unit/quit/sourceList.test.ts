import { describe, expect, it } from "vitest"
import { papersOf } from "@/src/quit/components/kit"

const ref = (url: string, quote: string) => ({ cite: `Paper at ${url}`, url, quote })

describe("the source list", () => {
  it("four quotes from one paper make one entry holding all four quotes", () => {
    const list = papersOf([ref("https://a", "q1"), ref("https://a", "q2"), ref("https://a", "q3"), ref("https://a", "q4")])
    expect(list).toHaveLength(1)
    expect(list[0].quotes).toEqual(["q1", "q2", "q3", "q4"])
  })
  it("two different papers stay two entries, and a repeated quote shows once", () => {
    const list = papersOf([ref("https://a", "q1"), ref("https://b", "q2"), ref("https://a", "q1")])
    expect(list.map((p) => p.ref.url)).toEqual(["https://a", "https://b"])
    expect(list[0].quotes).toEqual(["q1"])
  })
})
