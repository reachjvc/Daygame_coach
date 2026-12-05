// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { DaySummary } from "@/src/quit/tools/checkin/Views"
import { checkinText } from "@/src/quit/tools/checkin/text"

describe("the check-in done screen", () => {
  it("a clean day with nothing else says no 'Nothing saved' (the day is saved)", () => {
    render(<DaySummary date="2026-11-27" day={{ slipped: false }} verb="smoke" testId="s" hideDate hideOutcome />)
    expect(screen.queryByText(checkinText.sumEmpty)).toBeNull()
  })
  it("a slip whose outcome is hidden because it is in the record says no 'Nothing saved'", () => {
    render(<DaySummary date="2026-11-27" day={{ slipped: true }} verb="smoke" testId="s" hideDate hideOutcome />)
    expect(screen.queryByText(checkinText.sumEmpty)).toBeNull()
  })
  it("a day with nothing in it still says so", () => {
    render(<DaySummary date="2026-11-27" day={undefined} verb="smoke" testId="s" />)
    expect(screen.getByText(checkinText.sumEmpty)).toBeTruthy()
  })
})
