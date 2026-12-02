// @vitest-environment jsdom
/**
 * THE PROJECT IS STILL OFFERED ONCE THE WHOLE NAME IS TYPED.
 *
 * Found 2026-12-02: typing "business" offered the Business project for the first
 * few letters, then not for the whole word. The description field kept the last
 * text it was closed for (after a pick or Escape) and never let it go, so the
 * same word typed again was treated as already dismissed.
 */

import { useCallback, useState } from "react"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, test } from "vitest"

import { TimerBar } from "@/src/timetrack/components/TimerBar"
import { epochSeconds } from "@/src/timetrack/timetrackFormatService"
import { runningEntry } from "@/src/timetrack/timetrackService"
import type { EntryDraft, TimetrackState } from "@/src/timetrack/types"

import { NOW_ISO, baseState } from "./helpers"

const NOW_SEC = epochSeconds(NOW_ISO)

afterEach(cleanup)
// jsdom has no layout; the list scrolls its highlighted row into view
Element.prototype.scrollIntoView = () => {}

const blankDraft: EntryDraft = { description: "", projectId: null, taskId: null, tagIds: [], billable: false }

type Latest = { current: TimetrackState; draft: EntryDraft; setDraft?: (draft: EntryDraft) => void }

function Harness({ latest, starts }: { latest: Latest; starts: { count: number } }) {
  const [state, setState] = useState(latest.current)
  const [draft, setDraft] = useState<EntryDraft>(latest.draft)
  latest.current = state
  latest.draft = draft
  latest.setDraft = setDraft
  const update = useCallback((updater: (current: TimetrackState) => TimetrackState) => {
    setState((current) => updater(current))
  }, [])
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
      nowSec={NOW_SEC}
      onStart={() => {
        starts.count++
      }}
      onStop={() => {}}
      onEditEntry={() => {}}
      pushToast={() => {}}
    />
  )
}

function type(field: HTMLElement, value: string) {
  fireEvent.change(field, { target: { value, selectionStart: value.length, selectionEnd: value.length } })
}


const withBusiness = (): TimetrackState => {
  const state = baseState({ entries: [] })
  return { ...state, projects: [...state.projects, { ...state.projects[1], id: "40", name: "Business", clientId: null, at: NOW_ISO }] }
}

describe("typing a project's name in the description", () => {
  test.each(["bu", "bus", "busi", "busin", "busine", "busines", "business", "business ", "business call"])(
    "'%s' still offers Business",
    (typed) => {
      const latest = { current: withBusiness(), draft: blankDraft }
      render(<Harness latest={latest} starts={{ count: 0 }} />)
      const field = screen.getByPlaceholderText("What are you working on?") as HTMLInputElement
      type(field, typed)
      expect(screen.getByText("Set project to")).toBeTruthy()
      expect(screen.getByRole("button", { name: "Business" })).toBeTruthy()
    },
  )

  test("after picking the project once, typing the same word again offers it again", () => {
    const latest: Latest = { current: withBusiness(), draft: blankDraft }
    render(<Harness latest={latest} starts={{ count: 0 }} />)
    const field = screen.getByPlaceholderText("What are you working on?") as HTMLInputElement
    type(field, "business")
    fireEvent.click(screen.getByRole("button", { name: "Business" }))
    // the timer is stopped: the bar is empty again
    act(() => latest.setDraft?.(blankDraft))
    type(field, "")
    type(field, "business")
    expect(screen.queryByRole("button", { name: "Business" })).not.toBeNull()
  })

  test("after Escape closed the list, typing the same word again offers it again", () => {
    const latest: Latest = { current: withBusiness(), draft: blankDraft }
    render(<Harness latest={latest} starts={{ count: 0 }} />)
    const field = screen.getByPlaceholderText("What are you working on?") as HTMLInputElement
    type(field, "business")
    fireEvent.keyDown(field, { key: "Escape" })
    expect(screen.queryByRole("button", { name: "Business" })).toBeNull()
    type(field, "")
    type(field, "business")
    expect(screen.queryByRole("button", { name: "Business" })).not.toBeNull()
  })

  test("Escape still keeps the list closed while the text stays the same", () => {
    const latest: Latest = { current: withBusiness(), draft: blankDraft }
    render(<Harness latest={latest} starts={{ count: 0 }} />)
    const field = screen.getByPlaceholderText("What are you working on?") as HTMLInputElement
    type(field, "business")
    fireEvent.keyDown(field, { key: "Escape" })
    fireEvent.keyUp(field, { key: "Escape" })
    expect(screen.queryByRole("button", { name: "Business" })).toBeNull()
  })

  test("typed letter by letter, the offer never goes away on the way to the full word", () => {
    const latest = { current: withBusiness(), draft: blankDraft }
    render(<Harness latest={latest} starts={{ count: 0 }} />)
    const field = screen.getByPlaceholderText("What are you working on?") as HTMLInputElement
    for (const typed of ["bu", "bus", "busi", "busin", "busine", "busines", "business"]) {
      type(field, typed)
      fireEvent.keyUp(field, { key: typed.slice(-1) })
      expect(screen.queryByRole("button", { name: "Business" }), `after "${typed}"`).not.toBeNull()
    }
  })
})
