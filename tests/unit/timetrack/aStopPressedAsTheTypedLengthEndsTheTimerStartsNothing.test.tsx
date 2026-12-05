// @vitest-environment jsdom
/**
 * PRESSING STOP WHILE A CORRECTED LENGTH IS STILL IN THE BOX STARTS NOTHING.
 *
 * The owner forgot a walk, so it read 45 minutes; he typed 35 over it, and
 * pressed Stop. Pressing the button takes the focus out of the length box, and
 * a shorter length ends the timer on the spot. The bar then redrew its one
 * button as Start, and the click that was meant as Stop landed on it: a new
 * timer with no name began, without his pressing Start.
 *
 * A click on Start that began as a press on Stop is never a decision. It does
 * nothing; the next press on Start starts one as always.
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { TimerBar } from "@/src/timetrack/components/TimerBar"
import { epochSeconds } from "@/src/timetrack/timetrackFormatService"
import { draftOf, entrySeconds, runningEntry, startTimer } from "@/src/timetrack/timetrackService"
import type { EntryDraft } from "@/src/timetrack/types"

import { baseState } from "./helpers"

const NOW = new Date(2026, 10, 5, 15, 0, 0, 0)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(NOW)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function bar() {
  const walk = startTimer(
    baseState({ entries: [] }),
    { description: "Walk", projectId: null, taskId: null, tagIds: [], billable: false },
    new Date(2026, 10, 5, 14, 15).toISOString(),
  ).state
  const started: string[] = []
  function Harness() {
    const [state, setState] = useState(walk)
    const running = runningEntry(state)
    const [draft, setDraft] = useState<EntryDraft>(() => draftOf(running!))
    const nowSec = epochSeconds(NOW.toISOString())
    return (
      <TimerBar
        state={state}
        setState={(updater) => setState((current) => updater(current))}
        draft={draft}
        setDraft={setDraft}
        mode="timer"
        setMode={() => {}}
        running={running}
        runningSeconds={running ? entrySeconds(running, nowSec) : 0}
        nowSec={nowSec}
        onStart={() => started.push("start")}
        onStop={() => {}}
        onEditEntry={() => {}}
        pushToast={() => {}}
      />
    )
  }
  render(<Harness />)
  return started
}

/** the length box corrected to 35 minutes, and the press on the button: focus leaves the box first, then the click lands */
function correctToThirtyFiveThenPressStop() {
  const duration = screen.getAllByLabelText("Duration")[0] as HTMLInputElement
  const button = screen.getByRole("button", { name: "Stop timer" })
  fireEvent.focus(duration)
  fireEvent.change(duration, { target: { value: "35" } })
  fireEvent.pointerDown(button)
  fireEvent.blur(duration)
  fireEvent.click(button)
}

test("a Stop press that ends the timer by taking the length box's focus does not start another timer", () => {
  const started = bar()
  correctToThirtyFiveThenPressStop()
  expect(started, "a timer was started by the press that meant Stop").toEqual([])
})

test("a press that begins on Start still starts the next timer", () => {
  const started = bar()
  correctToThirtyFiveThenPressStop()
  const start = screen.getByRole("button", { name: "Start timer" })
  fireEvent.pointerDown(start)
  fireEvent.click(start)
  expect(started).toEqual(["start"])
})
