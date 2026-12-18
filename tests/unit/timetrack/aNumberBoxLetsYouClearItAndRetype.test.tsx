// @vitest-environment jsdom
/**
 * Time Log fixes, batch 1 (2026-12-18, v3-r3-03): clearing a settings number and typing a new one
 * gives the new number, not "1" glued in front of it. One thing per test.
 */

import { useState } from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, test } from "vitest"

import { NumberBox } from "@/src/timetrack/components/NumberBox"

afterEach(cleanup)

function Harness({ start = 25, min = 1, max = 480 }: { start?: number; min?: number; max?: number }) {
  const [value, setValue] = useState(start)
  return (
    <div>
      <NumberBox ariaLabel="Focus" value={value} min={min} max={max} onCommit={setValue} />
      <p data-testid="saved">{value}</p>
    </div>
  )
}

const box = () => screen.getByLabelText("Focus") as HTMLInputElement
const type = (text: string) => fireEvent.change(box(), { target: { value: text } })

describe("a settings number box", () => {
  test("clearing it leaves it empty, it does not refill with the smallest number", () => {
    render(<Harness />)
    type("")
    expect(box().value).toBe("")
  })

  test("clearing it and typing 45 saves 45", () => {
    render(<Harness />)
    type("")
    type("4")
    type("45")
    expect(screen.getByTestId("saved").textContent).toBe("45")
    expect(box().value).toBe("45")
  })

  test("leaving it empty puts the old number back", () => {
    render(<Harness />)
    type("")
    fireEvent.blur(box())
    expect(box().value).toBe("25")
  })

  test("a number over the top is pulled back to the top when the box is left", () => {
    render(<Harness />)
    type("999")
    fireEvent.blur(box())
    expect(screen.getByTestId("saved").textContent).toBe("480")
    expect(box().value).toBe("480")
  })

  test("the allowed range is written under the box", () => {
    render(<Harness />)
    expect(screen.getByTestId("tt-number-range").textContent).toBe("1 to 480")
  })
})
