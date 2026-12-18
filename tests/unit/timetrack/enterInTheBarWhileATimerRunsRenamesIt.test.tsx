// @vitest-environment jsdom
/**
 * ENTER IN THE PC TOP BAR WHILE A TIMER RUNS RENAMES IT; IT STARTS NOTHING
 * (time-log fixes, batch 3, find u3-r2-03).
 *
 * With a timer running the bar's name box is the running entry's. Enter in it
 * always started a new timer on top (stopping the one just renamed), so fixing
 * a name with the keyboard left a timer nobody wanted. Enter now keeps the
 * name; starting the next thing stays the Start button's job. With nothing
 * running Enter still starts.
 */

import { useCallback, useState } from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, test } from "vitest"

import { TimerBar } from "@/src/timetrack/components/TimerBar"
import { epochSeconds } from "@/src/timetrack/timetrackFormatService"
import { runningEntry, startTimer } from "@/src/timetrack/timetrackService"
import type { EntryDraft, TimetrackState } from "@/src/timetrack/types"

import { NOW_ISO, baseState } from "./helpers"

afterEach(cleanup)
Element.prototype.scrollIntoView = () => {}

const blankDraft: EntryDraft = { description: "", projectId: null, taskId: null, tagIds: [], billable: false }

function Harness({ latest, starts }: { latest: { current: TimetrackState }; starts: { count: number } }) {
  const [state, setState] = useState(latest.current)
  const [draft, setDraft] = useState<EntryDraft>(blankDraft)
  latest.current = state
  const update = useCallback((updater: (current: TimetrackState) => TimetrackState) => setState((current) => updater(current)), [])
  return (
    <TimerBar
      state={state}
      setState={update}
      draft={draft}
      setDraft={setDraft}
      mode="timer"
      setMode={() => {}}
      running={runningEntry(state)}
      runningSeconds={0}
      nowSec={epochSeconds(NOW_ISO)}
      onStart={() => {
        starts.count++
      }}
      onStop={() => {}}
      onEditEntry={() => {}}
      pushToast={() => {}}
    />
  )
}

const box = () => screen.getByPlaceholderText("What are you working on?") as HTMLInputElement
const type = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value, selectionStart: value.length, selectionEnd: value.length } })

describe("Enter in the bar's name box", () => {
  test("with a timer running keeps the new name on it and starts no other timer", async () => {
    const latest = { current: startTimer(baseState({ entries: [] }), { ...blankDraft, description: "Call" }, NOW_ISO).state }
    const starts = { count: 0 }
    render(<Harness latest={latest} starts={starts} />)
    type(box(), "Call with Ana")
    fireEvent.keyDown(box(), { key: "Enter" })

    await waitFor(() => expect(runningEntry(latest.current)!.description).toBe("Call with Ana"))
    expect(starts.count).toBe(0)
  })

  test("with nothing running starts the timer", () => {
    const latest = { current: baseState({ entries: [] }) }
    const starts = { count: 0 }
    render(<Harness latest={latest} starts={starts} />)
    type(box(), "Call")
    fireEvent.keyDown(box(), { key: "Enter" })
    expect(starts.count).toBe(1)
  })
})
