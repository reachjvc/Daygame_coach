// @vitest-environment node
import { describe, expect, it } from "vitest"
import { generateMetadata } from "@/app/quit/[addiction]/[tool]/page"
import { findMenuTool } from "@/src/quit/menu"

const meta = (tool: string) => generateMetadata({ params: Promise.resolve({ addiction: "nicotine", tool }), searchParams: Promise.resolve({}) })

describe("a quit tool page tells search engines what it is", () => {
  it("the cost tool gets its own line and its own address", async () => {
    const m = await meta("cost")
    expect(m.description).toBe(findMenuTool("cost")?.line)
    expect(m.alternates?.canonical).toBe("/quit/nicotine/cost")
  })
  it("two tools do not share one description", async () => {
    expect((await meta("cost")).description).not.toBe((await meta("slip")).description)
  })
})
