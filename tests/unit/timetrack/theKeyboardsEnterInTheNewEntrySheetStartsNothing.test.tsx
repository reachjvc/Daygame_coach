// @vitest-environment jsdom
/**
 * THE PHONE KEYBOARD'S ENTER KEY IN THE NEW-ENTRY SHEET DOES NOT START A TIMER.
 *
 * The owner types what he is doing on his phone, and the timer started before
 * he reached the Start button. The keyboard's Enter key ("Go") is right under
 * the thumb and was wired to Start. The sheet has a Start button of its own;
 * Enter now only puts the keyboard away.
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useRef, useState } from "react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { EntrySheet } from "@/src/timetrack/components/phone/EntrySheet"
import { runningEntry } from "@/src/timetrack/timetrackService"
import type { EntryDraft, TimetrackState } from "@/src/timetrack/types"

import { baseState } from "./helpers"

const at = (h: number, m = 0) => new Date(2026, 7, 10, h, m, 0, 0).toISOString()
const draft = (description: string): EntryDraft => ({ description, projectId: null, taskId: null, tagIds: [], billable: false })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(new Date(2026, 7, 10, 11, 50))
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function openStartSheet() {
  const ctl = { state: baseState({ entries: [] }) as TimetrackState, closed: false }
  function Shell() {
    const [state, set] = useState(ctl.state)
    const latest = useRef(state)
    latest.current = state
    const [open, setOpen] = useState(true)
    ctl.state = state
    ctl.closed = !open
    if (!open) return null
    return (
      <EntrySheet
        target={{ mode: "start", openedAt: at(11, 50), draft: draft("") }}
        state={state}
        setState={(updater) => set((current) => updater(current))}
        latestState={() => latest.current}
        nowSec={Math.floor(Date.now() / 1000)}
        pushToast={() => {}}
        afterCheck={(run) => run(latest.current, new Date().toISOString())}
        dirtyRef={{ current: false }}
        backedOut={false}
        onClose={() => setOpen(false)}
        onKeepEditing={() => {}}
        onMoment={() => {}}
      />
    )
  }
  render(<Shell />)
  return ctl
}

test("Enter after typing a name starts no timer and keeps the sheet open", () => {
  const ctl = openStartSheet()
  const name = screen.getByPlaceholderText("I’m working on…") as HTMLInputElement
  fireEvent.change(name, { target: { value: "Reading" } })
  fireEvent.keyDown(name, { key: "Enter" })
  expect(runningEntry(ctl.state), "Enter started a timer").toBeNull()
  expect(ctl.closed, "the sheet closed").toBe(false)
})

test("the sheet's own Start button still starts it", () => {
  const ctl = openStartSheet()
  fireEvent.change(screen.getByPlaceholderText("I’m working on…"), { target: { value: "Reading" } })
  fireEvent.click(screen.getByRole("button", { name: "Start" }))
  expect(runningEntry(ctl.state)?.description).toBe("Reading")
})
