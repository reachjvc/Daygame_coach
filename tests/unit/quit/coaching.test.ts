import { readFileSync } from "node:fs"
import { afterEach, describe, expect, it, vi } from "vitest"
import { addictionFromParam, catchText, formatUsd, priceText, stepsText, yearlyCost } from "@/src/quit/coaching"
import { getAddiction } from "@/src/quit/data"
import { visibleItems, privacyDoc } from "@/src/quit/privacyText"

afterEach(() => vi.resetModules())

describe("offer and page rules", () => {
  it("formats price from the offer and fills the days", () => {
    expect(priceText()).toBe("$200")
    expect(stepsText()[1]).toContain("30 days")
    expect(formatUsd(1234.6)).toBe("$1,235")
  })
  it("uses no countdown or scarcity words", () => {
    const text = JSON.stringify(stepsText()) + readFileSync("src/quit/data/tooltext.json", "utf8")
    expect(text).not.toMatch(/spots? left|countdown|hurry|only \d+ left/i)
  })
})

describe("cost line from the shared record", () => {
  it("reads quit-v1[a].record.unit: count a day x price x 365", () => {
    expect(yearlyCost({ unit: { id: "cigarettes", perDay: 10, priceUsd: 0.5, priceBasis: "typed" } })).toBe(1825)
  })
  it.each([[undefined], [null], ["x"], [{}], [{ unit: { id: "vape", perDay: null, priceUsd: 14.07, priceBasis: "default" } }]])("ignores %j", (v) => expect(yearlyCost(v)).toBeNull())
})

describe("catch paragraph", () => {
  it("treats TODO as absent", () => {
    expect(catchText("weed", true)).toBeNull()
  })
  it("returns the text once the file has it", () => {
    expect(catchText("nicotine")).toBe(getAddiction("nicotine")?.catch)
  })
  it("is absent for an addiction that is not viewable", () => {
    expect(catchText("gambling")).toBeNull()
  })
})

describe("route", () => {
  it("?a= falls back to nicotine", () => {
    expect(addictionFromParam(undefined)).toBe("nicotine")
    expect(addictionFromParam("coaching")).toBe("nicotine")
    expect(addictionFromParam("weed")).toBe("weed")
    expect(addictionFromParam(["porn", "weed"])).toBe("porn")
  })
})

describe("privacy text", () => {
  it("every sentence carries a factRef", () => {
    for (const s of privacyDoc.sections) for (const i of s.items) expect(i.factRef.length).toBeGreaterThan(5)
  })
  it("an item tied to an email shows only when the email is known, with the address filled in", () => {
    const items = [
      { text: "Write to {email}.", when: "email" as const, factRef: "test item" },
      { text: "Ask on the page.", when: "noEmail" as const, factRef: "test item" },
      { text: "Always.", factRef: "test item" },
    ]
    expect(visibleItems(items, null).map((i) => i.text)).toEqual(["Ask on the page.", "Always."])
    expect(visibleItems(items, "a@b.co").map((i) => i.text)).toEqual(["Write to a@b.co.", "Always."])
  })
  it("has the seven sections, with the phone app's after what stays on the phone", () => {
    expect(privacyDoc.sections.map((s) => s.id)).toEqual(["quit", "phone", "app", "account", "never", "processors", "delete"])
  })
  it("is no longer marked a draft", () => {
    expect(privacyDoc.draftLine).not.toMatch(/draft/i)
  })
  it("tells you to delete your account yourself, not that there is no delete button", () => {
    const items = privacyDoc.sections.find((s) => s.id === "delete")!.items
    const text = items.map((i) => i.text ?? "").join(" ")
    expect(text).toMatch(/delete it yourself/i)
    expect(text).not.toMatch(/no delete button/i)
  })
})
