// @vitest-environment jsdom
/**
 * A PROJECT FORM REFUSED FOR A MISSING NAME SAYS SO INSIDE THE FORM
 * (time-log fixes, batch 3, find y1-r6-05).
 *
 * Create project with the name empty did nothing he could see: the message
 * went to the page's toast bar, which sits under the full-screen form, and
 * showed up on the project list after Cancel. The reason is now written in the
 * form itself, the name box takes the focus, and typing clears it.
 */

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { useState } from "react"
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest"

import { ProjectsView } from "@/src/timetrack/components/ProjectsView"
import { epochSeconds } from "@/src/timetrack/timetrackFormatService"

import { NOW_ISO, baseState } from "./helpers"

afterEach(cleanup)
beforeAll(() => {
  Element.prototype.scrollIntoView = () => {}
})

function openNewProjectForm() {
  function Harness() {
    const [state, setState] = useState(baseState())
    return (
      <ProjectsView
        state={state}
        setState={(updater) => setState((current) => updater(current))}
        nowSec={epochSeconds(NOW_ISO)}
        pushToast={vi.fn()}
        focusProjectId={null}
        onFocusProject={vi.fn()}
      />
    )
  }
  render(<Harness />)
  fireEvent.click(screen.getByRole("button", { name: /New project/ }))
  return within(screen.getByRole("dialog", { name: "New project" }))
}

describe("Create project with no name", () => {
  test("says in the form that a project needs a name", () => {
    const form = openNewProjectForm()
    fireEvent.click(form.getByRole("button", { name: "Create project" }))
    expect(form.getByRole("alert").textContent).toBe("A project needs a name.")
  })

  test("says it for spaces only, and stays open", () => {
    const form = openNewProjectForm()
    fireEvent.change(form.getByRole("textbox", { name: "Name" }), { target: { value: "   " } })
    fireEvent.click(form.getByRole("button", { name: "Create project" }))
    expect(form.getByRole("alert").textContent).toBe("A project needs a name.")
    expect(screen.queryByRole("dialog", { name: "New project" })).not.toBeNull()
  })

  test("the message goes as soon as a name is typed", () => {
    const form = openNewProjectForm()
    fireEvent.click(form.getByRole("button", { name: "Create project" }))
    fireEvent.change(form.getByRole("textbox", { name: "Name" }), { target: { value: "G" } })
    expect(form.queryByRole("alert")).toBeNull()
  })
})
