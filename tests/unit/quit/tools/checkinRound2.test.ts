import { describe, expect, it } from "vitest"
import { backStepsHistory, dayLabel, flowRunOf } from "@/src/quit/tools/checkin/logic"
import { checkinText } from "@/src/quit/tools/checkin/text"
import menu from "@/src/quit/data/menu.json"

describe("check-in: Back after Done (rows 5 and 6)", () => {
  it("the number of flow screens behind an entry is read from its history state, and junk counts as none", () => {
    expect(flowRunOf({ qcf: 3 })).toBe(3)
    expect(flowRunOf(null)).toBe(0)
    expect(flowRunOf({ qcf: "3" })).toBe(0)
    expect(flowRunOf({ qcf: -1 })).toBe(0)
  })
  it("Back steps back in history whenever this visit has an earlier entry, and rewrites the entry when it has none", () => {
    expect(backStepsHistory(["a", "b"], 1, "x", true)).toBe(true)
    expect(backStepsHistory(["a"], 0, "a", true)).toBe(false)
  })
  it("without the any flag, Back steps back only onto the wanted screen", () => {
    expect(backStepsHistory(["a", "b"], 1, "a")).toBe(true)
    expect(backStepsHistory(["a", "b"], 1, "x")).toBe(false)
  })
})

describe("check-in: wording and format (rows 13, 14, 17)", () => {
  it("the intro under the title is the line the menu shows", () => {
    const line = JSON.stringify(menu).includes(checkinText.subtitle)
    expect(line).toBe(true)
  })
  it("a day reads like the other tools: 'Thu, Nov 19'", () => {
    expect(dayLabel("2026-11-19")).toBe("Thu, Nov 19")
  })
  it("with no quit date, the slip note says there is nothing to restart and does not call it a technical 'slip' save", () => {
    expect(checkinText.noSlipNever).toContain("nothing to restart")
    expect(checkinText.noSlipNever).not.toContain("isn't saved")
  })
})
