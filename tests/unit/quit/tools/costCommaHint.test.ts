import { describe, expect, it } from "vitest"
import { thousands } from "@/src/quit/tools/cost/logic"
import { costText } from "@/src/quit/tools/cost/text"

describe("cost: a thousands comma in the count box", () => {
  it("is spotted for 1,000 but not for 1000 or a decimal comma", () => {
    expect(thousands("1,000")).toBe(true)
    expect(thousands(" 1,000 ")).toBe(true)
    expect(thousands("1000")).toBe(false)
    expect(thousands("1,5")).toBe(false)
  })
  it("the reason tells him the number to type", () => {
    expect(costText.needNoComma("1000")).toContain("1000")
  })
})
