// @vitest-environment jsdom
/**
 * A PHONE WITH NOTHING STORED DOES NOT SAY "NO TIME ENTRIES YET" WHILE THE ACCOUNT HAS NOT ANSWERED.
 *
 * Time Log QA x3-r5-01 (the empty card showed for the whole wait) and x3-r5-02 (it stayed for ever
 * when the first answer failed). A returning user believed his history was gone.
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest"

import { PhoneEntryList } from "@/src/timetrack/components/phone/PhoneEntryList"
import { describeBadge } from "@/src/timetrack/components/SyncBadge"
import { firstLoadOf } from "@/src/timetrack/phoneListService"

import { baseState } from "./helpers"

afterEach(cleanup)
beforeAll(() => {
  Element.prototype.scrollIntoView = () => {}
})

const NOW_SEC = Math.floor(new Date(2026, 7, 10, 15, 0, 0).getTime() / 1000)

function listWith(extra: Record<string, unknown>) {
  const props = {
    state: baseState(),
    setState: () => {},
    nowSec: NOW_SEC,
    pushToast: () => {},
    afterCheck: () => {},
    onEditEntry: () => {},
    onGoToProject: () => {},
    selected: null,
    onSelect: () => {},
    onSeeInCalendar: () => {},
    ...extra,
  }
  return render(<PhoneEntryList {...props} />)
}

describe("the empty phone list", () => {
  test("says it is loading while the first answer is on its way", () => {
    listWith({ firstLoad: "loading" })
    expect(screen.getByText(/Loading your entries/)).toBeTruthy()
    expect(screen.queryByText("No time entries yet")).toBeNull()
  })

  test("says it could not load, and Try again asks the account again", () => {
    const tryAgain = vi.fn()
    listWith({ firstLoad: "failed", onTryAgain: tryAgain })
    expect(screen.getByText(/Could not load your time/)).toBeTruthy()
    expect(screen.queryByText("No time entries yet")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Try again" }))
    expect(tryAgain).toHaveBeenCalledTimes(1)
  })

  test("says no entries yet when the account really has none", () => {
    listWith({ firstLoad: null })
    expect(screen.getByText("No time entries yet")).toBeTruthy()
  })
})

describe("what the first answer's state means", () => {
  const waiting = { lastCheckedAt: null, failed: false }
  test("starting, nothing heard: loading", () => expect(firstLoadOf("starting", waiting)).toBe("loading"))
  test("starting, the wait ran out: failed", () => expect(firstLoadOf("starting", { ...waiting, failed: true })).toBe("failed"))
  test("an error before any answer: failed", () => expect(firstLoadOf("error", waiting)).toBe("failed"))
  test("offline before any answer: failed", () => expect(firstLoadOf("offline", waiting)).toBe("failed"))
  test("an error after the account has answered is not a failed first load", () =>
    expect(firstLoadOf("error", { lastCheckedAt: 1, failed: true })).toBeNull())
  test("never signed in: the list is really empty", () => expect(firstLoadOf("local-only", waiting)).toBeNull())
})

describe("the sync pill when the first load failed", () => {
  const never = { checking: false, lastCheckedAt: null, failed: true }
  test("says Not loaded, not Not saved, when nothing was being sent", () => {
    expect(describeBadge("error", 0, never, 0)?.short).toBe("Not loaded")
  })
  test("still says Not saved when changes are waiting", () => {
    expect(describeBadge("error", 2, never, 0)?.short).toBe("Not saved")
  })
  test("still says Not saved when the account had answered before", () => {
    expect(describeBadge("error", 0, { ...never, lastCheckedAt: 5 }, 10)?.short).toBe("Not saved")
  })
})
