// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Chart, overflows } from "@/src/quit/tools/past/PastTool"
import { emptyTry, lengthBoxText, parseLength } from "@/src/quit/tools/past/logic"

vi.mock("next/navigation", () => ({ usePathname: () => "/quit/nicotine/past", useSearchParams: () => new URLSearchParams() }))

afterEach(() => vi.restoreAllMocks())

describe("past: editing a try's length (row 7)", () => {
  it("a saved 1.5 comes back in the box as 1.5, and the box reads it as 1.5", () => {
    expect(lengthBoxText(1.5)).toBe("1.5")
    expect(lengthBoxText(null)).toBe("")
    expect(parseLength(lengthBoxText(1.5))).toEqual({ kind: "ok", value: 1.5 })
  })
})

describe("past: the try chart (row 12)", () => {
  const tries = ["2026-01", "2026-02", "2026-03"].map((when, k) => ({ ...emptyTry(`t${k}`), when, len: 5 + k, unit: "days" as const }))
  it("knows when the bars are wider than the box", () => {
    expect(overflows({ scrollWidth: 400, clientWidth: 300 })).toBe(true)
    expect(overflows({ scrollWidth: 300, clientWidth: 300 })).toBe(false)
  })
  it("opens on the newest try and says to swipe when older tries are out of sight", () => {
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(600)
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300)
    render(<Chart tries={tries} />)
    expect((screen.getByTestId("chart-scroll") as HTMLElement).scrollLeft).toBe(600)
    expect(screen.getByTestId("chart-swipe")).toBeTruthy()
  })
  it("shows no swipe line when everything fits", () => {
    render(<Chart tries={tries} />)
    expect(screen.queryByTestId("chart-swipe")).toBeNull()
  })
})
