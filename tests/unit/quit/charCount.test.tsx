// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { CharCount } from "@/src/quit/components/kit"

describe("the character counter of a text box", () => {
  it("is silent while there is plenty of room", () => {
    render(<CharCount n={10} max={60} />)
    expect(screen.queryByTestId("char-count")).toBeNull()
  })
  it("says how many of the allowed characters are used when the box is nearly full", () => {
    render(<CharCount n={60} max={60} />)
    expect(screen.getByTestId("char-count").textContent).toBe("60 of 60 characters")
  })
})
