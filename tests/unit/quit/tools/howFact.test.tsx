// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { FactCard } from "@/src/quit/tools/how/HowTool"
import { tooltext } from "@/src/quit/tooltext"
import type { QuitFact } from "@/src/quit/types"

const fact: QuitFact = { id: "f", statement: "A statement.", answer: true, explain: "Because.", severity: "light", counted: null, refs: [] } as unknown as QuitFact

describe("how: true or not", () => {
  it("the first guess stands: a second tap after the answer shows does not change the verdict", () => {
    render(<FactCard f={fact} />)
    fireEvent.click(screen.getByTestId("guess-false"))
    expect(screen.getByTestId("answer").textContent).toContain(tooltext.how.notQuite)
    fireEvent.click(screen.getByTestId("guess-true"))
    expect(screen.getByTestId("answer").textContent).toContain(tooltext.how.notQuite)
    expect(screen.getByTestId("guess-false").getAttribute("aria-pressed")).toBe("true")
  })
})
