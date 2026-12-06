// @vitest-environment jsdom
/**
 * While the screen draws the account's timer in place of an old copy
 * (`showAccountTimer`), the saved copy does not hold that entry yet. An edit
 * made then would find nothing to change and vanish. It waits instead, and goes
 * onto the saved copy, in order, the moment the account's answer has arrived.
 */

import { act, renderHook } from "@testing-library/react"
import { expect, test, vi } from "vitest"

import { useHeldEdits } from "@/src/timetrack/hooks/useHeldEdits"

type Edit = (current: string) => string

test("an edit made while held is not applied yet", () => {
  const apply = vi.fn()
  const { result } = renderHook(() => useHeldEdits<string>(apply, true))
  act(() => result.current((s) => s + "!"))
  expect(apply).not.toHaveBeenCalled()
})

test("when the hold lifts, the waiting edits are applied in the order they were made", () => {
  const applied: Edit[] = []
  const { result, rerender } = renderHook(({ holding }) => useHeldEdits<string>((u) => applied.push(u), holding), { initialProps: { holding: true } })
  act(() => {
    result.current((s) => s + "1")
    result.current((s) => s + "2")
  })
  rerender({ holding: false })
  expect(applied.reduce((text, edit) => edit(text), "")).toBe("12")
})

test("with no hold, an edit goes straight through", () => {
  const apply = vi.fn()
  const { result } = renderHook(() => useHeldEdits<string>(apply, false))
  act(() => result.current((s) => s + "!"))
  expect(apply).toHaveBeenCalledTimes(1)
})

test("an edit is applied once, not again at the next change of hold", () => {
  const apply = vi.fn()
  const { result, rerender } = renderHook(({ holding }) => useHeldEdits<string>(apply, holding), { initialProps: { holding: true } })
  act(() => result.current((s) => s + "!"))
  rerender({ holding: false })
  rerender({ holding: true })
  rerender({ holding: false })
  expect(apply).toHaveBeenCalledTimes(1)
})
