import { describe, expect, it } from "vitest"

import { placeOfPath } from "@/src/visits/paths"

describe("page addresses in the visitor count", () => {
  it("replaces an id in the address, so it never points to one person", () => {
    expect(placeOfPath("/time/3f2c1a9e-8b7d-4c6e-9f10-2a3b4c5d6e7f/edit")).toBe("/time/:id/edit")
  })

  it("drops the query and the hash", () => {
    expect(placeOfPath("/auth/sign-up?email=a@b.c#top")).toBe("/auth/sign-up")
  })
})
