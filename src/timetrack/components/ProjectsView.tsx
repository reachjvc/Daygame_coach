"use client"

/**
 * Projects: list, full project editor (color, client, privacy, billable rate
 * with history, estimates, auto-estimates, fixed fee, recurrence, alerts,
 * tasks, template flag) and the project dashboard with forecast.
 */

import { useEffect, useMemo, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { newId } from "../idService"
import { ALERT_THRESHOLDS, CURRENCIES, PROJECT_COLORS, RECURRING_PERIODS } from "../config"
import { useAddField } from "../hooks/useAddField"
import { IconAdd, IconAlert, IconArchive, IconDelete, IconEdit, IconTrend } from "../icons"
import { buildProjectDashboard, paceVerdict, periodDaysRemaining } from "../projectDashboardService"
import {
  addDays,
  dateKey,
  dateKeyToDate,
  formatCompact,
  formatDate,
  formatDuration,
  formatMoney,
  monthStartOf,
  parseDurationInput,
  plural,
} from "../timetrackFormatService"
import { useBackCloses } from "../hooks/useBackCloses"
import { useIsMobile } from "../hooks/useIsMobile"

/** The first of the month `months` from the one `key` is in */
function addMonthsTo(key: string, months: number): string {
  const d = dateKeyToDate(key)
  return dateKey(new Date(d.getFullYear(), d.getMonth() + months, 1))
}
import { layOnto } from "../tabMergeService"
import {
  addClient,
  createProject,
  createProjectFromTemplate,
  createTask,
  deleteProject,
  deleteTask,
  secondsInRangeOf,
  liveEntries,
  nextProjectColor,
  projectEstimateSeconds,
  projectTrackedRange,
  projectPeriodAt,
  updateProject,
  updateTask,
  validateProject,
} from "../timetrackService"
import type { AlertThreshold, Id, Project, RecurringPeriod, TimetrackState } from "../types"
import { NameField } from "./NameField"
import { ClientPicker, MiniSelect } from "./pickers"
import {
  BurnUpChart,
  ColorDot,
  ConfirmButton,
  EmptyState,
  Field,
  Modal,
  ProgressBar,
  SectionCard,
  Segmented,
  StatTile,
  ToggleRow,
  useTapShield,
} from "./primitives"


/**
 * WHAT TO SAY WHEN THE PROJECT LIST IS EMPTY, WHICH IS FOUR DIFFERENT THINGS.
 *
 * One hardcoded sentence covered all of them: "Create one, or switch the filter above
 * to see archived projects and templates." On the Archived tab that offers to show you
 * archived projects while you are standing on them, and after a search that matched
 * nothing it never mentions the search — which is the only reason the list is empty and
 * the only thing the person can do about it. A brand-new workspace got the same
 * sentence as a filtered one.
 *
 * Exported and pure so `projectsEmptyState.test.ts` can walk every combination; the
 * component only spreads the result.
 */
export type ProjectTab = "active" | "archived" | "templates"

/** How many projects each tab holds, so a hint only names a tab with something in it. */
export interface ProjectTabCounts {
  active: number
  archived: number
  templates: number
}

const TAB_LABEL: Record<ProjectTab, string> = { active: "Active", archived: "Archived", templates: "Templates" }

export function projectsEmptyState(
  query: string,
  filter: ProjectTab,
  counts: ProjectTabCounts,
): { title: string; hint: string } {
  /**
   * ONLY THE TABS THAT HOLD SOMETHING. The first version took a single TOTAL, so it
   * could not tell the difference between "there is nothing anywhere" and "everything
   * is on another tab" — a workspace whose only projects are templates, viewed on
   * Active, was sent to Archived, where there is nothing. A reviewer found it, and the
   * test written with the fix had pinned the wrong sentence in place.
   */
  const total = counts.active + counts.archived + counts.templates
  if (total === 0) {
    return { title: "No projects yet", hint: "Create your first one with New project, above." }
  }

  const others = (["active", "archived", "templates"] as ProjectTab[])
    .filter((tab) => tab !== filter && counts[tab] > 0)
    .map((tab) => TAB_LABEL[tab])
  const lookUnder =
    others.length === 0
      ? null
      : others.length === 1
        ? `look under ${others[0]}`
        : `look under ${others.slice(0, -1).join(", ")} or ${others.at(-1)}`

  if (query.trim()) {
    return {
      title: `Nothing here matches “${query.trim()}”`,
      hint: lookUnder ? `Clear the search, or ${lookUnder}.` : "Clear the search — nothing anywhere matches it.",
    }
  }
  if (filter === "archived") {
    return { title: "No archived projects", hint: "Archive a project from its own page and it will appear here." }
  }
  if (filter === "templates") {
    return { title: "No templates", hint: "Tick Template while creating a project to reuse its settings later." }
  }
  return {
    title: "No active projects",
    hint: lookUnder ? `Create one with New project, or ${lookUnder}.` : "Create one with New project, above.",
  }
}

export function ProjectsView({
  state,
  setState,
  nowSec,
  pushToast,
  focusProjectId,
  onFocusProject,
}: {
  state: TimetrackState
  setState: (updater: (current: TimetrackState) => TimetrackState) => void
  nowSec: number
  pushToast: (text: string, tone?: "info" | "error") => void
  focusProjectId: Id | null
  onFocusProject: (id: Id | null) => void
}) {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<ProjectTab>("active")
  const [editing, setEditing] = useState<Project | "new" | null>(null)
  // a second tap on Create project must not reach the tab bar under the form (y1-r6-02)
  const { shield } = useTapShield(editing !== null)
  // Back closes the form, not Projects too (time-log fixes, t4-r1-19)
  useBackCloses(editing !== null, () => setEditing(null))
  const todayKey = dateKey(new Date(nowSec * 1000))

  const projects = useMemo(() => {
    const text = query.trim().toLowerCase()
    return state.projects
      .filter((project) => {
        if (filter === "templates") return project.template
        if (filter === "archived") return !project.active && !project.template
        return project.active && !project.template
      })
      .filter((project) => !text || project.name.toLowerCase().includes(text))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [state.projects, query, filter])

  /**
   * Counted with the SAME predicates the tabs use, off the same `state.projects`, so a
   * hint cannot offer a tab that is empty. Ignores the search on purpose: the point of
   * the hint is where to look when the current view has nothing.
   */
  const tabCounts = useMemo(
    () => ({
      active: state.projects.filter((p) => p.active && !p.template).length,
      archived: state.projects.filter((p) => !p.active && !p.template).length,
      templates: state.projects.filter((p) => p.template).length,
    }),
    [state.projects],
  )

  const focused = focusProjectId ? state.projects.find((p) => p.id === focusProjectId) ?? null : null

  if (focused) {
    return (
      <>
        <ProjectDashboardPanel
          state={state}
          setState={setState}
          project={focused}
          nowSec={nowSec}
          onBack={() => onFocusProject(null)}
          onEdit={() => setEditing(focused)}
          editing={editing}
          setEditing={setEditing}
          pushToast={pushToast}
        />
        {shield}
      </>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search projects…"
          className="h-11 w-full sm:h-9 sm:w-[220px]"
        />
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { id: "active", label: "Active" },
            { id: "archived", label: "Archived" },
            { id: "templates", label: "Templates" },
          ]}
        />
        <Button size="sm" className="w-full sm:ml-auto sm:w-auto" onClick={() => setEditing("new")}>
          <IconAdd className="size-4" /> New project
        </Button>
      </div>

      {projects.length === 0 ? (
        <EmptyState {...projectsEmptyState(query, filter, tabCounts)} />
      ) : (
        <>
        {/* phones: one card per project */}
        {/* COMPACT ROWS: dot, name, this month's hours (Plans/time-log-phone.md 6.3) */}
        <p className="flex justify-between px-1 text-xs text-muted-foreground sm:hidden">
          <span>Project</span>
          <span>This month</span>
        </p>
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card sm:hidden">
          {projects.map((project) => {
            const thisMonth = monthStartOf(todayKey)
            const tracked = secondsInRangeOf(
              liveEntries(state).filter((e) => e.projectId === project.id),
              thisMonth,
              addDays(monthStartOf(addDays(thisMonth, 40)), -1),
              nowSec,
            )
            const estimate = projectEstimateSeconds(state, project)
            const client = state.clients.find((c) => c.id === project.clientId)?.name ?? null
            const extra = [client, project.template ? "template" : null, project.recurring ? project.recurringPeriod : null].filter(Boolean).join(" · ")
            return (
              <li key={project.id} className="px-3 py-1">
                <div className="flex items-center gap-2">
                  <ColorDot color={project.color} />
                  <button
                    type="button"
                    onClick={() => onFocusProject(project.id)}
                    // the whole point of the card: it opens the project
                    className="min-h-11 min-w-0 flex-1 truncate text-left text-sm font-medium sm:min-h-9"
                  >
                    {project.name}
                  </button>
                  <span className="shrink-0 text-sm tabular-nums">
                    {formatDuration(tracked, state.user.durationFormat)}
                  </span>
                  <Button size="icon-sm" variant="ghost" onClick={() => setEditing(project)} aria-label="Edit project">
                    <IconEdit className="size-4" />
                  </Button>
                </div>
                {/* the client, template or recurring line only when there is one: "No client" said nothing */}
                {extra && <p className="-mt-1 truncate pb-1 pl-5 text-xs text-muted-foreground">{extra}</p>}
                {estimate && (
                  <div className="mt-2 space-y-1">
                    <ProgressBar value={tracked} max={estimate} color={project.color} />
                    <p className="text-[11px] text-muted-foreground">
                      {formatDuration(tracked, state.user.durationFormat)} of{" "}
                      {formatDuration(estimate, state.user.durationFormat)} this period
                    </p>
                  </div>
                )}
              </li>
            )
          })}
        </ul>

        <div className="hidden overflow-x-auto rounded-lg border border-border bg-card sm:block">
          <table className="w-full min-w-[880px] text-sm">
            <thead className="border-b border-border bg-secondary/30 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Project</th>
                <th className="px-3 py-2 text-left font-medium">Client</th>
                <th className="px-3 py-2 text-left font-medium">Tasks</th>
                <th className="px-3 py-2 text-left font-medium">Estimate (current period)</th>
                {/*
                  SAYS WHICH PERIOD, because that is what the number is. The column was
                  labelled just "Tracked" beside one that says "(current period)", and
                  it holds the same period's hours — so a project created today, with
                  last month's work imported into it, read `0:00` for thirteen hours.
                  The phone card next to this already said "of 10:00 this period".
                  Since 2026-11-05 a project that does not recur counts from its first
                  entry (`projectTrackedRange`), so that import now shows.
                */}
                <th className="px-3 py-2 text-right font-medium">Tracked (current period)</th>
                <th className="px-3 py-2 text-right font-medium">Rate</th>
                <th className="px-3 py-2 text-left font-medium">Access</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {projects.map((project) => {
                const period = projectTrackedRange(state, project, todayKey)
                const tracked = secondsInRangeOf(
                  liveEntries(state).filter((e) => e.projectId === project.id),
                  period.start,
                  period.end,
                  nowSec,
                )
                const estimate = projectEstimateSeconds(state, project)
                const taskCount = state.tasks.filter((t) => t.projectId === project.id).length
                return (
                  <tr key={project.id} className="hover:bg-secondary/20">
                    <td className="px-3 py-2">
                      <button type="button" onClick={() => onFocusProject(project.id)} className="flex items-center gap-2 hover:underline">
                        <ColorDot color={project.color} />
                        <span className="font-medium">{project.name}</span>
                        {project.template && <span className="rounded bg-secondary px-1 text-[10px]">template</span>}
                        {project.recurring && <span className="rounded bg-secondary px-1 text-[10px]">{project.recurringPeriod}</span>}
                      </button>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {state.clients.find((c) => c.id === project.clientId)?.name ?? "—"}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{taskCount || "—"}</td>
                    <td className="px-3 py-2">
                      {estimate || project.estimatedAmount || project.fixedFee ? (
                        <div className="w-40 space-y-1">
                          <ProgressBar value={tracked} max={estimate ?? tracked} color={project.color} />
                          <p className="text-[11px] text-muted-foreground">
                            {estimate
                              ? `${formatDuration(tracked, state.user.durationFormat)} of ${formatDuration(estimate, state.user.durationFormat)}`
                              : project.estimatedAmount
                                ? `budget ${formatMoney(project.estimatedAmount, project.currency)}`
                                : `fixed fee ${formatMoney(project.fixedFee!, project.currency)}`}
                          </p>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatDuration(tracked, state.user.durationFormat)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                      {project.billable && project.rate != null ? formatMoney(project.rate, project.currency) : "—"}
                    </td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">
                      {project.isPrivate ? "Private" : "Workspace"} · {plural(project.memberIds.length, "member")}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-end gap-1">
                        <Button size="icon-sm" variant="ghost" onClick={() => onFocusProject(project.id)} aria-label="Open dashboard">
                          <IconTrend className="size-4" />
                        </Button>
                        <Button size="icon-sm" variant="ghost" onClick={() => setEditing(project)} aria-label="Edit project">
                          <IconEdit className="size-4" />
                        </Button>
                        {project.template ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setState((current) => createProjectFromTemplate(current, project.id, `${project.name} copy`, new Date().toISOString()).state)
                              pushToast("Project created from template")
                            }}
                          >
                            Use
                          </Button>
                        ) : (
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            onClick={() =>
                              setState((current) => updateProject(current, project.id, { active: !project.active }, new Date().toISOString()))
                            }
                            aria-label={project.active ? "Archive project" : "Restore project"}
                          >
                            <IconArchive className="size-4" />
                          </Button>
                        )}
                        <ConfirmButton size="icon-sm" ariaLabel={`Delete project ${project.name}`} onConfirm={() => setState((current) => deleteProject(current, project.id))}>
                          <IconDelete className="size-4" />
                        </ConfirmButton>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        </>
      )}

      {shield}
      {editing && (
        <ProjectDialog
          state={state}
          setState={setState}
          project={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          pushToast={pushToast}
        />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Project editor
// ---------------------------------------------------------------------------

function ProjectDialog({
  state,
  setState,
  project,
  onClose,
  pushToast,
}: {
  state: TimetrackState
  setState: (updater: (current: TimetrackState) => TimetrackState) => void
  project: Project | null
  onClose: () => void
  pushToast: (text: string, tone?: "info" | "error") => void
}) {
  const todayKey = dateKey(new Date())
  const [draft, setDraft] = useState<Omit<Project, "id" | "workspaceId" | "at" | "createdAt">>(() => ({
    clientId: project?.clientId ?? null,
    name: project?.name ?? "",
    // the colour fewest live projects have, as every other way of making one picks it (`nextProjectColor`)
    color: project?.color ?? nextProjectColor(state),
    active: project?.active ?? true,
    isPrivate: project?.isPrivate ?? true,
    billable: project?.billable ?? state.workspace.projectsBillableByDefault,
    currency: project?.currency ?? state.workspace.defaultCurrency,
    rate: project?.rate ?? null,
    rateHistory: project?.rateHistory ?? [],
    estimateType: project?.estimateType ?? "hours",
    estimatedSeconds: project?.estimatedSeconds ?? null,
    estimatedAmount: project?.estimatedAmount ?? null,
    autoEstimates: project?.autoEstimates ?? false,
    fixedFee: project?.fixedFee ?? null,
    recurring: project?.recurring ?? false,
    recurringPeriod: project?.recurringPeriod ?? null,
    recurringStart: project?.recurringStart ?? todayKey,
    startDate: project?.startDate ?? null,
    endDate: project?.endDate ?? null,
    template: project?.template ?? false,
    alerts: project?.alerts ?? [],
    memberIds: project?.memberIds ?? state.members.filter((m) => m.isSelf).map((m) => m.id),
  }))
  const [estimateInput, setEstimateInput] = useState(
    project?.estimatedSeconds ? String(project.estimatedSeconds / 3600) : "",
  )
  /** why the form was refused, written in the form: the toast bar sits under it (y1-r6-05) */
  const [problem, setProblem] = useState<string | null>(null)
  const taskField = useAddField((name) => {
    if (!project) return false
    setState((current) => createTask(current, { projectId: project.id, name }, new Date().toISOString()).state)
  })
  const tasks = project ? state.tasks.filter((t) => t.projectId === project.id) : []
  /**
   * THE NAME IS SEEN AND READY (Plans/time-log-phone.md 1.6). `autoFocus` ran
   * while the phone's sheet was still sliding in, and the browser scrolled the
   * sheet's body to bring the field "into view": "New project" opened on
   * Client, its Name field scrolled away. Focused once the sheet has opened,
   * without scrolling, and the body put back at its top.
   */
  const nameRef = useRef<HTMLInputElement | null>(null)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const input = nameRef.current
      if (!input) return
      input.focus({ preventScroll: true })
      let scroller = input.parentElement
      while (scroller && scroller.scrollHeight <= scroller.clientHeight) scroller = scroller.parentElement
      if (scroller && scroller !== document.documentElement && scroller !== document.body) scroller.scrollTop = 0
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  const save = () => {
    setProblem(null)
    const estimateSeconds = estimateInput.trim() ? parseDurationInput(`${estimateInput}h`) : null
    const payload = { ...draft, estimatedSeconds: draft.estimateType === "hours" ? estimateSeconds : null }

    /**
     * Checked against the database's own CHECK constraints — see `validateProject`.
     * This used to check the name and nothing else, so a Start date after an End
     * date, a negative rate, or a recurring project with no period went up as a row
     * the server refuses; and `timetrack_projects` is table 3 of 19, so that refusal
     * stopped the tasks, tags and entries in the same batch.
     */
    const violations = validateProject(payload)
    if (violations.length > 0) {
      setProblem(violations[0].message)
      if (violations[0].field === "description") nameRef.current?.focus({ preventScroll: true })
      return
    }
    setState((current) =>
      project
        ? updateProject(current, project.id, payload, new Date().toISOString())
        : createProject(current, payload, new Date().toISOString()).state,
    )
    pushToast(project ? "Project updated" : "Project created")
    onClose()
  }

  const toggleAlert = (basis: "estimate" | "fixed_fee", threshold: AlertThreshold) => {
    const existing = draft.alerts.find((a) => a.basis === basis && a.threshold === threshold)
    setDraft({
      ...draft,
      alerts: existing
        ? draft.alerts.filter((a) => a !== existing)
        : [...draft.alerts, { id: newId(), basis, threshold, enabled: true }],
    })
  }

  return (
    <Modal
      wide
      title={project ? `Edit ${project.name}` : "New project"}
      onClose={onClose}
      footer={
        <>
          {problem && (
            <p role="alert" className="mr-auto self-center text-sm text-destructive">
              {problem}
            </p>
          )}
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={save}>
            {project ? "Save project" : "Create project"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <Input
            ref={nameRef}
            value={draft.name}
            aria-invalid={problem !== null && !draft.name.trim() ? true : undefined}
            onChange={(event) => {
              setProblem(null)
              setDraft({ ...draft, name: event.target.value })
            }}
          />
        </Field>
        <Field label="Client">
          {/* makes a client too, as Toggl Track's project dialog does (Phase 8 findability) */}
          <ClientPicker
            state={state}
            clientId={draft.clientId}
            onChange={(clientId) => setDraft((held) => ({ ...held, clientId }))}
            onCreateClient={(name) => {
              // worked out on the copy on screen, laid onto the current one (`layOnto`), so its id is known here
              const made = addClient(state, name, new Date().toISOString())
              setState(layOnto(state, made.state))
              setDraft((held) => ({ ...held, clientId: made.id }))
            }}
          />
        </Field>

        <Field label="Color" className="sm:col-span-2">
          <div className="flex flex-wrap gap-1.5">
            {PROJECT_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setDraft({ ...draft, color })}
                aria-label={`Color ${color}`}
                /* The swatch stays 24px; the button around it is 44. Fifteen of
                   these at 44px would be a 660px palette, and a 24px circle is
                   the right picture — it was just also the whole target. */
                className="flex size-11 items-center justify-center rounded-full sm:size-6"
              >
                <span
                  className={cn(
                    "block size-6 rounded-full border-2",
                    draft.color === color ? "border-foreground" : "border-transparent",
                  )}
                  style={{ backgroundColor: color }}
                />
              </button>
            ))}
          </div>
        </Field>

        <div className="space-y-1 sm:col-span-2">
          <ToggleRow label="Billable by default" checked={draft.billable} onChange={(billable) => setDraft({ ...draft, billable })} />
          <ToggleRow
            label="Private project"
            hint="Only the members you add below can see it"
            checked={draft.isPrivate}
            onChange={(isPrivate) => setDraft({ ...draft, isPrivate })}
          />
          <ToggleRow
            label="Use as template"
            hint="Templates can be copied into new projects, tasks included"
            checked={draft.template}
            onChange={(template) => setDraft({ ...draft, template })}
          />
        </div>

        <Field label="Hourly rate" className="w-full sm:w-48">
          <Input
            type="number"
            value={draft.rate ?? ""}
            onChange={(event) => setDraft({ ...draft, rate: event.target.value ? Number(event.target.value) : null })}
            placeholder="Falls back to the member or workspace rate"
          />
        </Field>
        <Field label="Currency" className="w-full sm:w-40">
          <MiniSelect
            value={draft.currency}
            onChange={(currency) => setDraft({ ...draft, currency })}
            options={CURRENCIES.map((c) => ({ id: c, label: c }))}
          />
        </Field>

        {draft.rateHistory.length > 0 && (
          <div className="sm:col-span-2 rounded-md border border-border p-2 text-xs text-muted-foreground">
            <p className="mb-1 font-medium text-foreground">Rate history</p>
            {[...draft.rateHistory]
              .sort((a, b) => (a.validFrom < b.validFrom ? 1 : -1))
              .map((period) => (
                <p key={period.validFrom}>
                  from {formatDate(period.validFrom, state.user.dateFormat)} → {formatMoney(period.rate, draft.currency)}/h
                </p>
              ))}
            <p className="mt-1">Entries keep the rate that applied on their start date.</p>
          </div>
        )}

        <Field label="Estimate type">
          <Segmented
            value={draft.estimateType}
            onChange={(estimateType) => setDraft({ ...draft, estimateType })}
            options={[
              { id: "hours", label: "Hours" },
              { id: "monetary", label: "Monetary" },
            ]}
          />
        </Field>
        {draft.estimateType === "hours" ? (
          <Field label="Estimated hours" className="w-40" hint="Leave empty for no estimate">
            <Input
              value={estimateInput}
              onChange={(event) => setEstimateInput(event.target.value)}
              placeholder="e.g. 40"
              disabled={draft.autoEstimates}
            />
          </Field>
        ) : (
          <Field label="Monetary budget" className="w-full sm:w-48">
            <Input
              type="number"
              value={draft.estimatedAmount ?? ""}
              onChange={(event) =>
                setDraft({ ...draft, estimatedAmount: event.target.value ? Number(event.target.value) : null })
              }
            />
          </Field>
        )}

        <div className="space-y-1 sm:col-span-2">
          <ToggleRow
            label="Auto-estimates"
            hint="Add up the task estimates instead of setting one for the project"
            checked={draft.autoEstimates}
            onChange={(autoEstimates) => setDraft({ ...draft, autoEstimates })}
          />
          <ToggleRow
            label="Recurring estimate"
            hint="Start the estimate over every period"
            checked={draft.recurring}
            onChange={(recurring) => setDraft({ ...draft, recurring, recurringPeriod: recurring ? draft.recurringPeriod ?? "monthly" : null })}
          />
        </div>

        {draft.recurring && (
          <>
            <Field label="Period">
              <MiniSelect
                value={draft.recurringPeriod ?? "monthly"}
                onChange={(value) => setDraft({ ...draft, recurringPeriod: value as RecurringPeriod })}
                options={RECURRING_PERIODS.map((p) => ({ id: p.id, label: p.label }))}
              />
            </Field>
            <Field label="First period starts">
              <Input
                type="date"
                /*
                  `?? ""`, like the start and end dates below. The last commit copied
                  their `|| null` handler and not their `value`, so clearing this box
                  re-rendered it as TODAY while the draft held nothing: Create was then
                  refused with "a recurring project needs a date for its first period"
                  while the field visibly read today's date, and on the edit path the
                  box jumped to today, showing a date the project never had.
                */
                value={draft.recurringStart ?? ""}
                // `|| null`, like the start and end dates beside it: "" in a Postgres
                // `date` column is "invalid input syntax", and it refuses table 3 of 19
                onChange={(event) => setDraft({ ...draft, recurringStart: event.target.value || null })}
              />
            </Field>
          </>
        )}

        <Field label="Fixed fee" className="w-full sm:w-48">
          <Input
            type="number"
            value={draft.fixedFee ?? ""}
            onChange={(event) => setDraft({ ...draft, fixedFee: event.target.value ? Number(event.target.value) : null })}
            placeholder="Retainer or fixed price"
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Start date">
            <Input
              type="date"
              value={draft.startDate ?? ""}
              onChange={(event) => setDraft({ ...draft, startDate: event.target.value || null })}
            />
          </Field>
          <Field label="End date">
            <Input
              type="date"
              value={draft.endDate ?? ""}
              onChange={(event) => setDraft({ ...draft, endDate: event.target.value || null })}
            />
          </Field>
        </div>

        <Field label="Alerts" className="sm:col-span-2" hint="Each one fires once per period, the first time you cross it">
          <div className="space-y-2">
            {(["estimate", "fixed_fee"] as const).map((basis) => (
              <div key={basis} className="flex flex-wrap items-center gap-1.5">
                <span className="w-24 text-xs text-muted-foreground">{basis === "estimate" ? "Estimate" : "Fixed fee"}</span>
                {ALERT_THRESHOLDS.map((threshold) => {
                  const active = draft.alerts.some((a) => a.basis === basis && a.threshold === threshold)
                  return (
                    <button
                      key={threshold}
                      type="button"
                      onClick={() => toggleAlert(basis, threshold)}
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-xs",
                        active ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground",
                      )}
                    >
                      {threshold}%
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </Field>

        <Field label="Members with access" className="sm:col-span-2">
          <div className="flex flex-wrap gap-1.5">
            {state.members.map((member) => {
              const active = draft.memberIds.includes(member.id)
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      memberIds: active ? draft.memberIds.filter((id) => id !== member.id) : [...draft.memberIds, member.id],
                    })
                  }
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-xs",
                    active ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground",
                  )}
                >
                  {member.name}
                </button>
              )
            })}
          </div>
        </Field>

        {project && (
          <div className="sm:col-span-2 space-y-2 rounded-md border border-border p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tasks</p>
            {tasks.length === 0 && <p className="text-xs text-muted-foreground">No tasks yet.</p>}
            {tasks.map((task) => (
              <div key={task.id} className="flex flex-wrap items-center gap-2">
                <NameField
                  value={task.name}
                  ariaLabel="Task name"
                  onRename={(name) => setState((current) => updateTask(current, task.id, { name }))}
                  className="h-11 w-[180px] sm:h-8"
                />
                <Input
                  value={task.estimatedSeconds ? String(task.estimatedSeconds / 3600) : ""}
                  onChange={(event) =>
                    setState((current) =>
                      updateTask(current, task.id, {
                        estimatedSeconds: event.target.value ? Number(event.target.value) * 3600 : null,
                      }),
                    )
                  }
                  placeholder="Est. hours"
                  className="h-11 w-[80px] sm:h-8"
                />
                <MiniSelect
                  className="w-[140px]"
                  value={task.assigneeId === null ? "none" : String(task.assigneeId)}
                  onChange={(value) =>
                    setState((current) => updateTask(current, task.id, { assigneeId: value === "none" ? null : value }))
                  }
                  options={[{ id: "none", label: "Unassigned" }, ...state.members.map((m) => ({ id: String(m.id), label: m.name }))]}
                />
                <ToggleRow
                  label={task.active ? "Active" : "Done"}
                  checked={task.active}
                  onChange={(active) => setState((current) => updateTask(current, task.id, { active }))}
                />
                <ConfirmButton size="icon-sm" ariaLabel={`Delete task ${task.name}`} onConfirm={() => setState((current) => deleteTask(current, task.id))}>
                  <IconDelete className="size-4" />
                </ConfirmButton>
              </div>
            ))}
            <div className="flex gap-2">
              <Input
                {...taskField.inputProps}
                placeholder="New task name"
                className="h-11 sm:h-8"
              />
              <Button size="sm" variant="outline" {...taskField.buttonProps}>
                Add task
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------------------
// Project dashboard
// ---------------------------------------------------------------------------

function ProjectDashboardPanel({
  state,
  setState,
  project,
  nowSec,
  onBack,
  onEdit,
  editing,
  setEditing,
  pushToast,
}: {
  state: TimetrackState
  setState: (updater: (current: TimetrackState) => TimetrackState) => void
  project: Project
  nowSec: number
  onBack: () => void
  onEdit: () => void
  editing: Project | "new" | null
  setEditing: (value: Project | "new" | null) => void
  pushToast: (text: string, tone?: "info" | "error") => void
}) {
  const [periodOffset, setPeriodOffset] = useState(0)
  const todayKey = dateKey(new Date(nowSec * 1000))

  /**
   * WHOLE PERIODS, AND ONLY THE ONES THAT EXIST.
   *
   * This used to shift `todayKey` by `offset × currentPeriodLength` DAYS and let
   * `projectPeriod` re-derive the period from the shifted date. Stepping 30 days back
   * from 28 September landed on 31 May, then on 1 May: May appeared twice and February
   * could not be reached at all. On a project that is not recurring it moved only the
   * END, producing `2026-09-20 → 2026-09-10` — an end nineteen days before its start,
   * with a burn-up chart under it.
   *
   * `projectPeriodAt` answers `null` when a period does not exist, so the arrows are
   * disabled at the ends instead of inventing one. There is a Next now as well; before,
   * the only way forward was `Current`.
   */
  /**
   * ON A PHONE, THIS MONTH (Plans/time-log-phone.md 6.3). A project that does
   * not recur has one period, its whole life, which read as a long blank chart;
   * the phone steps whole months instead. A recurring one keeps its periods.
   */
  const isMobile = useIsMobile()
  const byMonth = isMobile && !project.recurring
  const monthStart = monthStartOf(addMonthsTo(todayKey, periodOffset))
  const monthRange = { start: monthStart, end: addDays(monthStartOf(addDays(monthStart, 40)), -1) }
  const hasPrevious = byMonth ? true : projectPeriodAt(project, todayKey, periodOffset - 1) !== null
  const hasNext = periodOffset < 0 && (byMonth || projectPeriodAt(project, todayKey, periodOffset + 1) !== null)

  const dashboard = buildProjectDashboard(state, project.id, todayKey, nowSec, periodOffset, byMonth ? monthRange : undefined)
  if (!dashboard) return <EmptyState title="Project not found" />

  const moneless = dashboard.revenue === 0 && dashboard.cost === 0 && !dashboard.fixedFee
  const verdict = paceVerdict(dashboard, todayKey)
  const daysLeft = periodDaysRemaining(dashboard, todayKey)
  const currency = project.currency

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
          ← All projects
        </Button>
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <ColorDot color={project.color} size={10} />
          {project.name}
        </h2>
        <span className="text-xs text-muted-foreground">
          {state.clients.find((c) => c.id === project.clientId)?.name ?? "No client"}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!hasPrevious}
            title={!hasPrevious ? "This is the project's first period" : undefined}
            onClick={() => setPeriodOffset((o) => o - 1)}
          >
            Previous period
          </Button>
          <Button variant="outline" size="sm" disabled={!hasNext} onClick={() => setPeriodOffset((o) => o + 1)}>
            Next period
          </Button>
          {periodOffset !== 0 && (
            <Button variant="ghost" size="sm" onClick={() => setPeriodOffset(0)}>
              Current
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onEdit}>
            <IconEdit className="size-4" /> Edit
          </Button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Period {formatDate(dashboard.periodStart, state.user.dateFormat)} → {formatDate(dashboard.periodEnd, state.user.dateFormat)}
        {project.recurring ? ` · recurring ${project.recurringPeriod}` : ""}
        {/* `null` means the period has no future end, which is not "0 days remaining" */}
        {daysLeft === null ? "" : ` · ${plural(daysLeft, "day")} remaining`}
      </p>

      {dashboard.triggeredThresholds.length > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          <IconAlert className="size-4 text-destructive" />
          Alert thresholds crossed: {dashboard.triggeredThresholds.map((t) => `${t}%`).join(", ")}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <StatTile label="Tracked" value={formatDuration(dashboard.trackedSeconds, state.user.durationFormat)} sub={verdict.label} />
        <StatTile
          label="Estimate used"
          value={`${Math.round(dashboard.completionPct)}%`}
          sub={
            dashboard.estimatedSeconds
              ? `of ${formatDuration(dashboard.estimatedSeconds, state.user.durationFormat)}`
              : dashboard.estimatedAmount
                ? `of ${formatMoney(dashboard.estimatedAmount, currency)}`
                : "no estimate"
          }
          tone={dashboard.completionPct >= 100 ? "negative" : "default"}
        />
        {/* revenue and profit hidden on a phone while they are nothing (6.3) */}
        {!(isMobile && moneless) && (
          <>
            <StatTile label="Revenue" value={formatMoney(dashboard.revenue, currency)} sub={`cost ${formatMoney(dashboard.cost, currency)}`} />
            <StatTile
              label="Profit"
              value={formatMoney(dashboard.profit, currency)}
              sub={dashboard.fixedFee ? `fixed fee ${formatMoney(dashboard.fixedFee, currency)}` : undefined}
              tone={dashboard.profit >= 0 ? "positive" : "negative"}
            />
          </>
        )}
      </div>

      {!(isMobile && dashboard.trackedSeconds === 0) && (
      <SectionCard
        title="Burn-up and forecast"
        /**
         * SAYS WHY THERE IS NO DATE, RATHER THAN ASSUMING ONE REASON.
         *
         * "Set an estimate to see a projected end date" was shown for EVERY null,
         * including a project with `estimatedSeconds: 36000` and nothing tracked yet —
         * where the chart beside it is labelled `estimate 10h 00m` and the tile reads
         * `0% of 10:00`. It told the person to do the thing they had already done.
         * There are three reasons this is empty and they need different sentences.
         */
        description={
          dashboard.projectedEndDate
            ? `At the current pace the estimate is reached on ${formatDate(dashboard.projectedEndDate, state.user.dateFormat)}`
            : !dashboard.estimatedSeconds && !dashboard.estimatedAmount
              ? "Set an estimate in hours to see a projected end date"
              : !dashboard.estimatedSeconds
                ? "A projected end date needs an estimate in hours, not money"
                : dashboard.trackedSeconds === 0
                  ? "Track some time and a projected end date appears here"
                  : "Not enough tracked time yet to project an end date"
        }
      >
        <BurnUpChart
          actual={dashboard.burnUp}
          forecast={dashboard.forecast}
          target={dashboard.estimatedSeconds}
          formatValue={(value) => formatCompact(value)}
        />
      </SectionCard>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="By task">
          {dashboard.taskBreakdown.length === 0 ? (
            <p className="text-xs text-muted-foreground">Nothing tracked in this period.</p>
          ) : (
            <ul className="space-y-2">
              {dashboard.taskBreakdown.map((row) => (
                <li key={String(row.taskId)} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="truncate">{row.label}</span>
                    <span className="tabular-nums">{formatDuration(row.seconds, state.user.durationFormat)}</span>
                  </div>
                  <ProgressBar value={row.seconds} max={dashboard.trackedSeconds} color={project.color} height={4} />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
        <SectionCard title="By member">
          {dashboard.memberBreakdown.length === 0 ? (
            <p className="text-xs text-muted-foreground">Nothing tracked in this period.</p>
          ) : (
            <ul className="space-y-2">
              {dashboard.memberBreakdown.map((row) => (
                <li key={row.memberId} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="truncate">{row.label}</span>
                    <span className="tabular-nums">{formatDuration(row.seconds, state.user.durationFormat)}</span>
                  </div>
                  <ProgressBar value={row.seconds} max={dashboard.trackedSeconds} color={project.color} height={4} />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      {editing && (
        <ProjectDialog
          state={state}
          setState={setState}
          project={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          pushToast={pushToast}
        />
      )}
    </div>
  )
}
