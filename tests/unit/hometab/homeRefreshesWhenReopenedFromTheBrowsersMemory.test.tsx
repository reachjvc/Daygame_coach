// @vitest-environment jsdom
/**
 * HOME DOES NOT SHOW AN OLD TIMER AFTER YOU COME BACK FROM THE TIME LOG.
 *
 * Time Log QA v2-r3-01: the Time Log's back arrow steps back in the browser's history, and the
 * browser hands Home back as it was drawn before (Next reuses a page on back and forward). So the
 * card said "No timer running" over a running timer, or the old start after a restart. A page
 * that was drawn long before it appears on screen asks the server for a fresh one, once.
 */

import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, test, vi } from "vitest"

const refresh = vi.hoisted(() => vi.fn())
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }))

import { RefreshWhenReopened } from "@/src/hometab/components/RefreshWhenReopened"

afterEach(() => {
  cleanup()
  refresh.mockClear()
  vi.useRealTimers()
})

const NOW = Date.parse("2026-08-10T12:00:00.000Z")

describe("Home when it appears", () => {
  test("asks for a fresh page when it was drawn a minute ago", () => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    render(<RefreshWhenReopened renderedAt={NOW - 60_000} />)
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  test("does not ask when it was just drawn", () => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    render(<RefreshWhenReopened renderedAt={NOW - 800} />)
    expect(refresh).not.toHaveBeenCalled()
  })
})
