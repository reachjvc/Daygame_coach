"use client"

/**
 * Settings: profile preferences, workspace governance (required fields, locked
 * entries, approvals, default rates), automation (Pomodoro, idle, reminders,
 * AutoTracker, timeline), integrations (external calendars, webhooks) and data
 * import/export.
 */

import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { newId } from "../idService"
import {
  CALENDAR_COLORS,
  CALENDAR_WINDOW_DAYS_BACK,
  CALENDAR_WINDOW_DAYS_FORWARD,
  CURRENCIES,
  DATE_FORMATS,
  DURATION_FORMATS,
  ROUNDING_MINUTES,
  ROUNDING_MODES,
  TIME_FORMATS,
  WEBHOOK_EVENTS,
  WEEK_STARTS,
} from "../config"
import { googleEventsToEvents, icsToEvents } from "../calendarService"
import { useAddField } from "../hooks/useAddField"
import { useIsMobile } from "../hooks/useIsMobile"
import { IconAdd, IconAlert, IconCalendar, IconDelete, IconExport, IconImport, IconSpinner } from "../icons"
import {
  addDays,
  clampSetting,
  dateKey,
  browserTimeZone,
  endOfDayIso,
  formatDate,
  formatDuration,
  formatTimeOfDay,
  plural,
  reminderNeverFiresBecause,
  startOfDayIso,
  weekdayChips,
} from "../timetrackFormatService"
import { downloadFile, exportStateJson, importEntriesCsv, importStateJson, restoreIntoWorkspace } from "../importExportService"
import {
  addAutotracker,
  addWebhook,
  createManualEntry,
  deleteAutotracker,
  deleteWebhook,
  updateAutotracker,
} from "../timetrackService"
import { layOnto } from "../tabMergeService"
import type {
  CalendarSource,
  DateFormatId,
  DurationFormat,
  Id,
  TimeFormat,
  TimetrackState,
  WebhookEventName,
  WeekStart,
} from "../types"
import { MiniSelect } from "./pickers"
import { RunningTimerSetting } from "./RunningTimerSetting"
import { ColorDot, ConfirmButton, EmptyState, Field, SectionCard, Segmented, ToggleRow } from "./primitives"

type SettingsTab = "profile" | "workspace" | "automation" | "integrations" | "data"

/** The phone's list of sections, each with what is in it (6.4) */
const SETTINGS_SECTIONS: { id: SettingsTab; label: string; hint: string }[] = [
  { id: "profile", label: "Profile", hint: "Time and date formats, week start, grouping" },
  { id: "workspace", label: "Workspace", hint: "Rounding, rates, required fields, locks" },
  { id: "automation", label: "Automation", hint: "Reminders, idle detection, autotrackers" },
  { id: "integrations", label: "Integrations", hint: "Calendars, webhooks" },
  { id: "data", label: "Import and export", hint: "Back up, restore, import a CSV" },
]

export function SettingsView({
  state,
  setState,
  nowSec,
  pushToast,
  resetWorkspace,
  replaceState,
  requestNotificationPermission,
  tab,
  setTab,
  syncStatus,
  onUploadEverything,
  listFirst = false,
}: {
  /** on a phone, open on the list of sections rather than one of them (Plans/time-log-phone.md 6.4) */
  listFirst?: boolean
  state: TimetrackState
  setState: (updater: (current: TimetrackState) => TimetrackState) => void
  nowSec: number
  pushToast: (text: string, tone?: "info" | "error") => void
  syncStatus: string
  onUploadEverything: () => void
  resetWorkspace: () => void
  replaceState: (next: TimetrackState) => void
  requestNotificationPermission: () => Promise<boolean>
  tab: SettingsTab
  setTab: (tab: SettingsTab) => void
}) {
  const isMobile = useIsMobile()
  /**
   * ON A PHONE, A LIST OF SECTIONS (Plans/time-log-phone.md 6.4). The tab strip
   * ran off the screen at "Integrations"; each section now opens on its own
   * with "‹ Settings" back to the list. The PC keeps its tabs.
   */
  const [listing, setListing] = useState(listFirst)
  // a section opened from the list is a step in the history, so Back returns to the list (audit 2026-11-14, b04)
  useEffect(() => {
    if (!isMobile || listing || !listFirst) return
    const onPop = () => setListing(true)
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [isMobile, listing, listFirst])
  if (isMobile && listing) {
    return (
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        {SETTINGS_SECTIONS.map((section) => (
          <li key={section.id}>
            <button
              type="button"
              onClick={() => {
                window.history.pushState({ timetrack: "settings-section" }, "", window.location.href)
                setTab(section.id)
                setListing(false)
              }}
              className="flex min-h-14 w-full items-center gap-3 px-4 text-left"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{section.label}</span>
                <span className="block truncate text-xs text-muted-foreground">{section.hint}</span>
              </span>
              <span aria-hidden className="text-muted-foreground">›</span>
            </button>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <div className="space-y-4">
      {isMobile ? (
        <div className="flex items-center gap-2">
          {listFirst && (
            <Button variant="ghost" size="sm" className="-ml-2 h-11 px-2" onClick={() => window.history.back()}>
              ‹ Settings
            </Button>
          )}
          <h3 className="text-base font-semibold">{SETTINGS_SECTIONS.find((s) => s.id === tab)?.label}</h3>
        </div>
      ) : (
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { id: "profile", label: "Profile" },
            { id: "workspace", label: "Workspace" },
            { id: "automation", label: "Automation" },
            { id: "integrations", label: "Integrations" },
            { id: "data", label: "Data" },
          ]}
        />
      )}

      {tab === "profile" && <ProfilePanel state={state} setState={setState} />}
      {tab === "workspace" && <WorkspacePanel state={state} setState={setState} />}
      {tab === "automation" && (
        <AutomationPanel
          state={state}
          setState={setState}
          nowSec={nowSec}
          pushToast={pushToast}
          requestNotificationPermission={requestNotificationPermission}
        />
      )}
      {tab === "integrations" && <IntegrationsPanel state={state} setState={setState} nowSec={nowSec} pushToast={pushToast} />}
      {tab === "data" && (
        <DataPanel
          state={state}
          setState={setState}
          pushToast={pushToast}
          resetWorkspace={resetWorkspace}
          replaceState={replaceState}
          syncStatus={syncStatus}
          onUploadEverything={onUploadEverything}
        />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

function ProfilePanel({
  state,
  setState,
}: {
  state: TimetrackState
  setState: (updater: (current: TimetrackState) => TimetrackState) => void
}) {
  const patch = (changes: Partial<TimetrackState["user"]>) =>
    setState((current) => ({ ...current, user: { ...current.user, ...changes } }))

  /*
   * TOGGL'S SECTIONS (Plans/toggl-parity.md, Phase 7): Toggl Track keeps the
   * everyday choices as Date and time, Timer defaults and Notifications. They
   * were one "Profile" card here, with the running-timer switch three cards down
   * in Automation. Only switches that do something are shown: Toggl's "Stopped
   * timer" notification is not built, so it is not here.
   */
  return (
    <div className="space-y-4">
      <SectionCard title="Profile" description="Who you are, and the time zone this page draws in.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <Input value={state.user.name} onChange={(event) => patch({ name: event.target.value })} />
          </Field>
          <Field label="Email">
            <Input value={state.user.email} onChange={(event) => patch({ email: event.target.value })} />
          </Field>
          {/* the zone this page draws in, which is this browser's — not the one the
              workspace was first made in, which it also keeps (edits audit B10) */}
          <Field label="Time zone" hint="This browser's zone. Every time on this page is shown in it">
            <Input value={browserTimeZone()} readOnly className="opacity-70" />
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Date and time" description="How times, dates and durations are shown across every screen.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date format">
            <MiniSelect
              value={state.user.dateFormat}
              onChange={(value) => patch({ dateFormat: value as DateFormatId })}
              options={DATE_FORMATS.map((f) => ({ id: f, label: f }))}
            />
          </Field>
          <Field label="Time format">
            <MiniSelect
              value={state.user.timeFormat}
              onChange={(value) => patch({ timeFormat: value as TimeFormat })}
              options={TIME_FORMATS.map((f) => ({ id: f.id, label: f.label }))}
            />
          </Field>
          <Field label="Duration display format">
            <MiniSelect
              value={state.user.durationFormat}
              onChange={(value) => patch({ durationFormat: value as DurationFormat })}
              options={DURATION_FORMATS.map((f) => ({ id: f.id, label: f.label }))}
            />
          </Field>
          <Field label="First day of the week">
            <MiniSelect
              value={String(state.user.weekStart)}
              onChange={(value) => patch({ weekStart: Number(value) as WeekStart })}
              options={WEEK_STARTS.map((w) => ({ id: String(w.id), label: w.label }))}
            />
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Timer defaults" description="How the timer and its list behave.">
        <ToggleRow
          label="Group similar time entries"
          hint="Collapse entries that share description, project, task, tags and billable status"
          checked={state.user.groupSimilarEntries}
          onChange={(groupSimilarEntries) => patch({ groupSimilarEntries })}
        />
        <ToggleRow
          label="Swipe actions"
          hint="On a phone, swipe an entry right to continue it, left to delete it"
          checked={state.user.swipeActions !== false}
          onChange={(swipeActions) => patch({ swipeActions })}
        />
        <ToggleRow
          label="Haptic feedback"
          hint="On a phone, the time drums and the calendar vibrate lightly as they move"
          checked={state.user.haptics !== false}
          onChange={(haptics) => patch({ haptics })}
        />
        <Field label="First tab" hint="The tab a phone opens on" className="mt-2">
          <MiniSelect
            value={state.user.firstTab ?? "timer"}
            onChange={(value) => patch({ firstTab: value as "timer" | "calendar" | "reports" })}
            options={[
              { id: "timer", label: "Timer" },
              { id: "calendar", label: "Calendar" },
              { id: "reports", label: "Reports" },
            ]}
          />
        </Field>
      </SectionCard>

      <RunningTimerSetting />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Workspace
// ---------------------------------------------------------------------------

function WorkspacePanel({
  state,
  setState,
}: {
  state: TimetrackState
  setState: (updater: (current: TimetrackState) => TimetrackState) => void
}) {
  const patch = (changes: Partial<TimetrackState["workspace"]>) =>
    setState((current) => ({ ...current, workspace: { ...current.workspace, ...changes, at: new Date().toISOString() } }))

  return (
    <div className="space-y-4">
      <SectionCard title="Workspace">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Workspace name">
            <Input value={state.workspace.name} onChange={(event) => patch({ name: event.target.value })} />
          </Field>
          <Field label="Default currency" className="w-full sm:w-40">
            <MiniSelect
              value={state.workspace.defaultCurrency}
              onChange={(defaultCurrency) => patch({ defaultCurrency })}
              options={CURRENCIES.map((c) => ({ id: c, label: c }))}
            />
          </Field>
          <Field label="Default billable rate/hour" className="w-full sm:w-48">
            <Input
              type="number"
              value={state.workspace.defaultHourlyRate ?? ""}
              onChange={(event) => patch({ defaultHourlyRate: event.target.value ? Number(event.target.value) : null })}
            />
          </Field>
          {/* `w-full sm:w-48` to match the rate field directly above it, which had
              it and this did not — so on a phone this one sat at half the width
              of its pair for no reason. */}
          <Field label="Default labor cost/hour" className="w-full sm:w-48" hint="What an hour of work costs you. Drives the Cost and Profit figures">
            <Input
              type="number"
              value={state.workspace.defaultLabourCost ?? ""}
              onChange={(event) => patch({ defaultLabourCost: event.target.value ? Number(event.target.value) : null })}
            />
          </Field>
        </div>
        <div className="mt-2 border-t border-border pt-2">
          <ToggleRow
            label="New projects are billable by default"
            checked={state.workspace.projectsBillableByDefault}
            onChange={(projectsBillableByDefault) => patch({ projectsBillableByDefault })}
          />
          <ToggleRow
            label="Only admins see billable rates"
            checked={state.workspace.onlyAdminsSeeBillableRates}
            onChange={(onlyAdminsSeeBillableRates) => patch({ onlyAdminsSeeBillableRates })}
          />
        </div>
      </SectionCard>

      <SectionCard title="Default report rounding" description="New reports start with this setting. Any report can override it.">
        <div className="flex flex-wrap items-center gap-3">
          <ToggleRow
            label="Round by default"
            checked={state.workspace.rounding.enabled}
            onChange={(enabled) => patch({ rounding: { ...state.workspace.rounding, enabled } })}
          />
          <MiniSelect
            className="w-[160px]"
            value={state.workspace.rounding.mode}
            onChange={(mode) => patch({ rounding: { ...state.workspace.rounding, mode: mode as "nearest" } })}
            options={ROUNDING_MODES.map((m) => ({ id: m.id, label: m.label }))}
          />
          <MiniSelect
            className="w-[110px]"
            value={String(state.workspace.rounding.minutes)}
            onChange={(minutes) => patch({ rounding: { ...state.workspace.rounding, minutes: Number(minutes) } })}
            options={ROUNDING_MINUTES.map((m) => ({ id: String(m), label: `${m} min` }))}
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Required fields"
        description="Entries cannot be saved until these are filled in. Applies to the timer, the calendar and CSV import."
      >
        {(["description", "project", "task", "tag"] as const).map((field) => {
          /**
           * A REQUIREMENT NOTHING CAN SATISFY SAYS SO, HERE, RATHER THAN AT THE TIMER.
           *
           * Requiring a project in a workspace with no projects makes Start refuse
           * forever — "Project is required in this workspace" — and the Timer bar has no
           * way to create one, so the person is stuck in a loop the setting caused and
           * this screen said nothing about. Same for tasks and tags. It stays
           * switchable, because setting it up before importing is a reasonable order to
           * work in; it just no longer does it silently.
           */
          const available =
            field === "description"
              ? 1
              : field === "project"
                ? state.projects.filter((p) => p.active && !p.template).length
                : field === "task"
                  ? state.tasks.length
                  : state.tags.length
          const unsatisfiable = state.workspace.requiredFields[field] && available === 0
          return (
            <div key={field}>
              <ToggleRow
                label={`${field[0].toUpperCase()}${field.slice(1)} is required`}
                checked={state.workspace.requiredFields[field]}
                onChange={(value) => patch({ requiredFields: { ...state.workspace.requiredFields, [field]: value } })}
              />
              {unsatisfiable && (
                <p className="pb-2 text-xs text-amber-600 dark:text-amber-500">
                  This workspace has no {field === "project" ? "projects" : field === "task" ? "tasks" : "tags"}, so no
                  timer can be started until you add one.
                </p>
              )}
            </div>
          )
        })}
      </SectionCard>

      <SectionCard title="Locking" description="Both rules stop finished time entries from being changed.">
        <Field label="Lock time entries on or before" hint="Leave empty to allow editing any date">
          <Input
            type="date"
            value={state.workspace.lockEntriesBefore ?? ""}
            onChange={(event) => patch({ lockEntriesBefore: event.target.value || null })}
            className="w-full sm:w-[200px]"
          />
        </Field>
        <ToggleRow
          label="Enable timesheet approvals"
          hint="Submitted or approved weeks become read-only"
          checked={state.workspace.timesheetApprovalsEnabled}
          onChange={(timesheetApprovalsEnabled) => patch({ timesheetApprovalsEnabled })}
        />
      </SectionCard>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Automation
// ---------------------------------------------------------------------------

function AutomationPanel({
  state,
  setState,
  nowSec,
  pushToast,
  requestNotificationPermission,
}: {
  state: TimetrackState
  setState: (updater: (current: TimetrackState) => TimetrackState) => void
  nowSec: number
  pushToast: (text: string, tone?: "info" | "error") => void
  requestNotificationPermission: () => Promise<boolean>
}) {
  const [rule, setRule] = useState({ keyword: "", projectId: null as Id | null })

  return (
    <div className="space-y-4">
      <SectionCard title="Pomodoro" description="Stops the timer when a work interval ends, then prompts you when the break is over.">
        <ToggleRow
          label="Enable Pomodoro"
          checked={state.pomodoro.enabled}
          onChange={async (enabled) => {
            if (enabled && state.pomodoro.notify) await requestNotificationPermission()
            setState((current) => ({ ...current, pomodoro: { ...current.pomodoro, enabled } }))
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Work interval (minutes)" className="w-full sm:w-48">
            <Input
              type="number"
              min={1}
              max={480}
              value={state.pomodoro.workMinutes}
              onChange={(event) =>
                setState((current) => ({
                  ...current,
                  pomodoro: { ...current.pomodoro, workMinutes: clampSetting(event.target.value, 1, 480, current.pomodoro.workMinutes) },
                }))
              }
            />
          </Field>
          <Field label="Break interval (minutes)" className="w-full sm:w-48">
            <Input
              type="number"
              min={1}
              max={480}
              value={state.pomodoro.breakMinutes}
              onChange={(event) =>
                setState((current) => ({
                  ...current,
                  pomodoro: { ...current.pomodoro, breakMinutes: clampSetting(event.target.value, 1, 480, current.pomodoro.breakMinutes) },
                }))
              }
            />
          </Field>
        </div>
        <ToggleRow
          label="Continue the last entry when the break ends"
          checked={state.pomodoro.autoContinue}
          onChange={(autoContinue) => setState((current) => ({ ...current, pomodoro: { ...current.pomodoro, autoContinue } }))}
        />
        <ToggleRow
          label="Desktop notifications"
          checked={state.pomodoro.notify}
          onChange={async (notify) => {
            if (notify) {
              const granted = await requestNotificationPermission()
              if (!granted) pushToast("Browser notifications were not granted — in-app toasts will be used", "error")
            }
            setState((current) => ({ ...current, pomodoro: { ...current.pomodoro, notify } }))
          }}
        />
      </SectionCard>


      <SectionCard title="Idle detection" description="Asks what to do with the gap when a timer runs and nothing happens on this page.">
        <ToggleRow
          label="Detect idle time"
          checked={state.idle.enabled}
          onChange={(enabled) => setState((current) => ({ ...current, idle: { ...current.idle, enabled } }))}
        />
        <p className="mb-2 text-xs text-muted-foreground">
          A web page can only see activity on its own tab, so this cannot tell being away from your desk from working
          in another app. It only asks while this tab is the one you are looking at, and switching away resets the
          count — which is why it is off unless you turn it on.
        </p>
        <Field label="Prompt after (minutes)" className="w-full sm:w-48">
          <Input
            type="number"
            className="w-[120px]"
            value={state.idle.minutes}
            onChange={(event) => setState((current) => ({ ...current, idle: { ...current.idle, minutes: Number(event.target.value) || 1 } }))}
          />
        </Field>
      </SectionCard>

      <SectionCard title="Tracking reminders" description="Reminds you to start a timer during the hours you set below.">
        <ToggleRow
          label="Enable reminders"
          checked={state.reminders.enabled}
          onChange={async (enabled) => {
            if (enabled) await requestNotificationPermission()
            setState((current) => ({ ...current, reminders: { ...current.reminders, enabled } }))
          }}
        />
        {/*
          SAYS WHEN THE SETTINGS CANNOT FIRE. All three of these were accepted in
          silence while the card above still read "Reminds you to start a timer during
          the hours you set below": every weekday deselected, and a window of zero
          length. Both are reachable in two clicks and neither produces a reminder ever.
        */}
        {state.reminders.enabled && reminderNeverFiresBecause(state.reminders) !== null && (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs">
            {reminderNeverFiresBecause(state.reminders)}
          </p>
        )}
        <div className="flex flex-wrap gap-1 py-2">
          {/*
            Starts on the workspace's own first day of the week. These were hardcoded
            Sun→Sat while everything else in the app honours `weekStart`, so with the
            setting on Monday this row alone disagreed with the rest of the product.
          */}
          {weekdayChips(state.user.weekStart).map(({ label: day, index }) => {
            const active = state.reminders.days.includes(index)
            return (
              <button
                key={day}
                type="button"
                onClick={() =>
                  setState((current) => ({
                    ...current,
                    reminders: {
                      ...current.reminders,
                      days: active ? current.reminders.days.filter((d) => d !== index) : [...current.reminders.days, index],
                    },
                  }))
                }
                className={cn(
                  // seven of these in a row, 22px tall before this: the row
                  // wraps on a phone rather than making each one unhittable
                  "flex min-h-11 min-w-11 items-center justify-center rounded-full border px-2 text-xs sm:min-h-0 sm:min-w-0 sm:py-0.5",
                  active ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground",
                )}
              >
                {day}
              </button>
            )
          })}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="From hour" className="w-full sm:w-28">
            <Input
              type="number"
              min={0}
              max={23}
              value={state.reminders.fromHour}
              onChange={(event) =>
                setState((current) => ({
                  ...current,
                  reminders: { ...current.reminders, fromHour: clampSetting(event.target.value, 0, 23, current.reminders.fromHour) },
                }))
              }
            />
          </Field>
          <Field label="To hour" className="w-full sm:w-28">
            <Input
              type="number"
              min={0}
              max={23}
              value={state.reminders.toHour}
              onChange={(event) =>
                setState((current) => ({
                  ...current,
                  reminders: { ...current.reminders, toHour: clampSetting(event.target.value, 0, 23, current.reminders.toHour) },
                }))
              }
            />
          </Field>
          <Field label="Remind every (minutes)" className="w-full sm:w-40">
            <Input
              type="number"
              value={state.reminders.everyMinutes}
              onChange={(event) =>
                setState((current) => ({ ...current, reminders: { ...current.reminders, everyMinutes: Number(event.target.value) || 5 } }))
              }
            />
          </Field>
        </div>
      </SectionCard>

      <SectionCard
        title="AutoTracker"
        description="Suggests a project as soon as your description contains one of these keywords."
        actions={
          <div className="flex flex-wrap gap-2">
            <Input
              value={rule.keyword}
              onChange={(event) => setRule({ ...rule, keyword: event.target.value })}
              placeholder="Keyword"
              className="h-11 w-full sm:h-8 sm:w-[140px]"
            />
            <MiniSelect
              className="w-[160px]"
              value={rule.projectId === null ? "none" : String(rule.projectId)}
              onChange={(value) => setRule({ ...rule, projectId: value === "none" ? null : value })}
              options={[{ id: "none", label: "No project" }, ...state.projects.map((p) => ({ id: String(p.id), label: p.name }))]}
            />
            <Button
              size="sm"
              /*
                A RULE WITH NO PROJECT SUGGESTS NOTHING. The button was enabled with the
                select on its default "No project", and the rule it made rendered as
                `email → No project` with its toggle reading `On`, under a section
                promising "Suggests a project as soon as your description contains one
                of these keywords". It suggested nothing, and looked like it would.
              */
              disabled={!rule.keyword.trim() || rule.projectId === null}
              title={rule.projectId === null ? "Pick the project this keyword should suggest" : undefined}
              onClick={() => {
                if (!rule.keyword.trim() || rule.projectId === null) {
                  pushToast("A rule needs a keyword and the project it suggests", "error")
                  return
                }
                setState((current) =>
                  addAutotracker(current, { keyword: rule.keyword.trim(), projectId: rule.projectId, taskId: null, tagIds: [], enabled: true }),
                )
                setRule({ keyword: "", projectId: null })
              }}
            >
              <IconAdd className="size-4" /> Add rule
            </Button>
          </div>
        }
      >
        {state.autotrackers.length === 0 ? (
          <p className="text-xs text-muted-foreground">No rules yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {state.autotrackers.map((autotracker) => (
              <li key={autotracker.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                <code className="rounded bg-secondary px-1.5 py-0.5 text-xs">{autotracker.keyword}</code>
                <span className="text-muted-foreground">→</span>
                <span>{state.projects.find((p) => p.id === autotracker.projectId)?.name ?? "No project"}</span>
                <div className="ml-auto flex items-center gap-2">
                  <ToggleRow
                    label={autotracker.enabled ? "On" : "Off"}
                    checked={autotracker.enabled}
                    onChange={(enabled) => setState((current) => updateAutotracker(current, autotracker.id, { enabled }))}
                  />
                  <ConfirmButton size="icon-sm" ariaLabel="Delete this rule" onConfirm={() => setState((current) => deleteAutotracker(current, autotracker.id))}>
                    <IconDelete className="size-4" />
                  </ConfirmButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title="Timeline recorder"
        description="A desktop time tracker can record every application you use. A web page cannot see other apps, so this records only how long this tab stays open. Turn any block into a time entry below."
      >
        <ToggleRow
          label="Record this tab's activity"
          checked={state.user.showTimelineRecorder}
          onChange={(showTimelineRecorder) =>
            setState((current) => ({ ...current, user: { ...current.user, showTimelineRecorder } }))
          }
        />
        {/*
          SAYS WHEN A BLOCK WILL APPEAR, RATHER THAN SHOWING NOTHING.
          
          A block is only written when the tab is hidden, closed or unmounted, and only
          above 30 seconds — so for the whole of a first session this list is empty while
          the description above promises "Turn any block into a time entry below", with
          nothing below it. A browser round turned the toggle on, waited 35 seconds,
          switched tabs and back, and still saw nothing and no explanation.
        */}
        {state.user.showTimelineRecorder && state.timeline.length === 0 && (
          <p className="mt-2 text-xs text-muted-foreground">
            No blocks yet. One is recorded when you leave this tab and come back, if you were away for more than half a
            minute.
          </p>
        )}
        {state.timeline.length > 0 && (
          <ul className="mt-2 divide-y divide-border">
            {state.timeline.slice(0, 10).map((block) => {
              const seconds = Math.round((new Date(block.end).getTime() - new Date(block.start).getTime()) / 1000)
              return (
                <li key={block.id} className="flex items-center gap-2 py-2 text-xs">
                  <span className="flex-1 truncate">{block.label}</span>
                  <span className="tabular-nums text-muted-foreground">{formatDuration(seconds, state.user.durationFormat)}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-11 sm:h-7"
                    disabled={block.converted}
                    onClick={() => {
                      const result = createManualEntry(
                        state,
                        {
                          draft: { description: block.label, projectId: null, taskId: null, tagIds: [], billable: false },
                          start: block.start,
                          stop: block.end,
                        },
                        new Date().toISOString(),
                      )
                      if (result.violations.length > 0) {
                        pushToast(result.violations[0].message, "error")
                        return
                      }
                      setState(layOnto(state, {
                        ...result.state,
                        timeline: result.state.timeline.map((b) => (b.id === block.id ? { ...b, converted: true } : b)),
                      }))
                    }}
                  >
                    {block.converted ? "Converted" : "Convert"}
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
        <p className="mt-2 text-[11px] text-muted-foreground">
          Current clock: {formatTimeOfDay(new Date(nowSec * 1000).toISOString(), state.user.timeFormat)}
        </p>
      </SectionCard>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Integrations — external calendars + webhooks
// ---------------------------------------------------------------------------

export function IntegrationsPanel({
  state,
  setState,
  nowSec,
  pushToast,
}: {
  state: TimetrackState
  setState: (updater: (current: TimetrackState) => TimetrackState) => void
  nowSec: number
  pushToast: (text: string, tone?: "info" | "error") => void
}) {
  const [source, setSource] = useState<CalendarSource>("ics_file")
  const [name, setName] = useState("Google Calendar")
  const [ref, setRef] = useState("")
  const [rememberUrl, setRememberUrl] = useState(false)
  const [busy, setBusy] = useState(false)
  /**
   * Returns `false` on a refusal so the box KEEPS the address. Clearing it would throw
   * away the very text the person now has to correct — the reason the old handler
   * validated before it touched state.
   */
  const hookField = useAddField((url) => {
    const attempt = addWebhook(state, url, [...WEBHOOK_EVENTS] as WebhookEventName[])
    if (attempt.violations.length > 0) {
      pushToast(attempt.violations[0].message, "error")
      return false
    }
    setState((current) => addWebhook(current, url, [...WEBHOOK_EVENTS] as WebhookEventName[]).state)
  })
  /** Set when re-syncing a calendar whose secret address was deliberately not stored */
  const [resyncCalendarId, setResyncCalendarId] = useState<Id | null>(null)
  const fileInput = useRef<HTMLInputElement | null>(null)
  const urlInput = useRef<HTMLInputElement | null>(null)
  const todayKey = dateKey(new Date(nowSec * 1000))

  const mergeEvents = (
    calendarId: Id,
    events: ReturnType<typeof icsToEvents>["events"],
    stats: { skippedAllDay: number; skippedOutOfWindow?: number; skippedZeroLength?: number },
  ) => {
    setState((current) => ({
      ...current,
      events: [...current.events.filter((e) => e.calendarId !== calendarId), ...events],
      calendars: current.calendars.map((c) =>
        c.id === calendarId ? { ...c, lastSyncedAt: new Date().toISOString(), eventCount: events.length } : c,
      ),
    }))
    const skipped = [
      stats.skippedAllDay > 0 ? `${stats.skippedAllDay} all-day` : null,
      stats.skippedOutOfWindow ? `${stats.skippedOutOfWindow} outside the date window` : null,
      // said as itself rather than folded into the window count, which was untrue
      stats.skippedZeroLength ? `${stats.skippedZeroLength} with no length` : null,
    ].filter(Boolean)
    pushToast(
      `Imported ${events.length} ${events.length === 1 ? "event" : "events"}` +
        (skipped.length > 0 ? ` (skipped ${skipped.join(" and ")})` : ""),
    )
  }

  /**
   * Returns the calendar id to import into, creating the row when needed.
   * The id is taken from the current render's state rather than from inside a
   * setState updater — React may run updaters later, and the caller needs the
   * id immediately to tag the imported events.
   */
  const ensureCalendar = (calendarSource: CalendarSource, calendarRef: string, label: string): Id => {
    const name = label || "Calendar"
    const existing = state.calendars.find(
      (c) =>
        c.source === calendarSource &&
        // Match on the address when we kept it, otherwise fall back to the label
        (c.ref !== "" ? c.ref === calendarRef : c.name === name),
    )
    if (existing) return existing.id

    const id = newId()
    // A secret iCal address is a credential: only keep it when explicitly asked to
    const storedRef = calendarSource === "ics_url" && !rememberUrl ? "" : calendarRef
    setState((current) => ({
      ...current,
      calendars: [
        ...current.calendars,
        {
          id,
          name,
          source: calendarSource,
          ref: storedRef,
          color: CALENDAR_COLORS[current.calendars.length % CALENDAR_COLORS.length],
          enabled: true,
          lastSyncedAt: null,
          eventCount: 0,
        },
      ],
    }))
    return id
  }

  const importFromUrl = async (calendarRef: string, label: string, existingId?: Id) => {
    setBusy(true)
    try {
      const response = await fetch("/api/timetrack/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: "ics_url", ref: calendarRef }),
      })
      const payload = (await response.json()) as { ics?: string; error?: string }
      if (!response.ok || !payload.ics) throw new Error(payload.error ?? "Calendar fetch failed")
      const id = existingId ?? ensureCalendar("ics_url", calendarRef, label)
      const result = icsToEvents(payload.ics, id, todayKey)
      mergeEvents(id, result.events, result)
      // The checkbox decides on every import, including re-syncs of an existing row
      setState((current) => ({
        ...current,
        calendars: current.calendars.map((c) => (c.id === id ? { ...c, ref: rememberUrl ? calendarRef : "" } : c)),
      }))
      setRef("")
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Calendar import failed", "error")
    } finally {
      setBusy(false)
    }
  }

  const importFromGoogleApi = async (calendarRef: string, label: string, existingId?: Id) => {
    setBusy(true)
    try {
      const response = await fetch("/api/timetrack/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "google_api",
          ref: calendarRef,
          timeMin: startOfDayIso(addDays(todayKey, -CALENDAR_WINDOW_DAYS_BACK)),
          timeMax: endOfDayIso(addDays(todayKey, CALENDAR_WINDOW_DAYS_FORWARD)),
        }),
      })
      const payload = (await response.json()) as { items?: unknown[]; serviceAccountEmail?: string; error?: string }
      if (!response.ok || !payload.items) throw new Error(payload.error ?? "Google Calendar request failed")
      const id = existingId ?? ensureCalendar("google_api", calendarRef, label)
      const result = googleEventsToEvents(payload.items, id)
      mergeEvents(id, result.events, result)
      setRef("")
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Google Calendar import failed", "error")
    } finally {
      setBusy(false)
    }
  }

  const importFromFile = async (file: File) => {
    const text = await file.text()
    if (!text.includes("BEGIN:VCALENDAR")) {
      pushToast("That file is not an iCalendar (.ics) export", "error")
      return
    }
    const id = ensureCalendar("ics_file", file.name, file.name.replace(/\.ics$/i, ""))
    const result = icsToEvents(text, id, todayKey)
    mergeEvents(id, result.events, result)
  }

  return (
    <div className="space-y-4">
      <SectionCard
        title="External calendars"
        description={`Events appear in the right column of the calendar view. All-day events are skipped and the window is ${CALENDAR_WINDOW_DAYS_BACK} days back / ${CALENDAR_WINDOW_DAYS_FORWARD} days forward — the usual rules for calendar import.`}
      >
        {state.calendars.length === 0 ? (
          <EmptyState title="No calendar connected yet" hint="Choose a method below to bring your events in beside your tracked time." />
        ) : (
          <ul className="divide-y divide-border">
            {state.calendars.map((calendar) => (
              <li key={calendar.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                <ColorDot color={calendar.color} />
                <Input
                  value={calendar.name}
                  onChange={(event) =>
                    setState((current) => ({
                      ...current,
                      calendars: current.calendars.map((c) => (c.id === calendar.id ? { ...c, name: event.target.value } : c)),
                    }))
                  }
                  className="h-11 w-full sm:h-8 sm:w-[180px]"
                />
                <span className="max-w-[260px] truncate text-xs text-muted-foreground">
                  {calendar.source === "ics_url"
                    ? calendar.ref
                      ? "secret iCal address (saved here)"
                      : "secret iCal address (not saved)"
                    : calendar.source === "ics_file"
                      ? "uploaded file"
                      : "Google Calendar API"}{" "}
                  · {plural(calendar.eventCount, "event")}
                  {calendar.lastSyncedAt
                  ? ` · synced ${formatDate(dateKey(calendar.lastSyncedAt), state.user.dateFormat)} ${formatTimeOfDay(calendar.lastSyncedAt, state.user.timeFormat)}`
                  : ""}
                </span>
                <div className="ml-auto flex items-center gap-2">
                  <ToggleRow
                    label={calendar.enabled ? "Shown" : "Hidden"}
                    checked={calendar.enabled}
                    onChange={(enabled) =>
                      setState((current) => ({
                        ...current,
                        calendars: current.calendars.map((c) => (c.id === calendar.id ? { ...c, enabled } : c)),
                      }))
                    }
                  />
                  {calendar.source !== "ics_file" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        if (calendar.source === "google_api") {
                          void importFromGoogleApi(calendar.ref, calendar.name, calendar.id)
                          return
                        }
                        if (calendar.ref) {
                          void importFromUrl(calendar.ref, calendar.name, calendar.id)
                          return
                        }
                        // Address was deliberately not saved — ask for it again
                        setSource("ics_url")
                        setResyncCalendarId(calendar.id)
                        setName(calendar.name)
                        window.setTimeout(() => urlInput.current?.focus(), 50)
                      }}
                    >
                      {busy ? (
                        <IconSpinner className="size-4 animate-spin" />
                      ) : calendar.source === "ics_url" && !calendar.ref ? (
                        "Paste address to sync"
                      ) : (
                        "Sync now"
                      )}
                    </Button>
                  )}
                  <ConfirmButton
                    size="icon-sm"
                    ariaLabel="Remove this calendar"
                    onConfirm={() =>
                      setState((current) => ({
                        ...current,
                        calendars: current.calendars.filter((c) => c.id !== calendar.id),
                        events: current.events.filter((e) => e.calendarId !== calendar.id),
                      }))
                    }
                  >
                    <IconDelete className="size-4" />
                  </ConfirmButton>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 space-y-3 rounded-md border border-border p-3">
          <Segmented
            value={source}
            onChange={setSource}
            options={[
              { id: "ics_file", label: "Upload .ics (safest)" },
              { id: "google_api", label: "Google API" },
              { id: "ics_url", label: "Secret address" },
            ]}
          />

          {source === "ics_file" && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                The safest option: nothing to authorize and no credential to store. In Google Calendar go to{" "}
                <strong>Settings → Import &amp; export → Export</strong>, unzip the download, and pick the .ics file for the
                calendar you want. Re-export whenever you want fresh events.
              </p>
              <input
                ref={fileInput}
                type="file"
                accept=".ics,text/calendar"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void importFromFile(file)
                  event.target.value = ""
                }}
              />
              <Button size="sm" variant="outline" onClick={() => fileInput.current?.click()}>
                <IconImport className="size-4" /> Choose .ics file
              </Button>
            </div>
          )}

          {source === "google_api" && (
            <div className="space-y-2">
              {/*
                SAYS UP FRONT THAT THIS DEPLOYMENT CANNOT DO IT.
                
                This method was presented as an equal peer and actively recommended by
                the secret-address warning below, but it needs a service account that is
                not configured here — so Import failed only AFTER the person had found
                their calendar ID and typed it in, with a message naming an environment
                variable. A method that cannot work should say so before the work, not
                after it.
              */}
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
                <strong>Not available in this deployment.</strong> It needs a Google service account to be configured on
                the server, and none is. Upload a <code>.ics</code> export instead — it imports the same events.
              </p>
              <p className="text-xs text-muted-foreground">
                How it would work: this app&apos;s service account reads the calendar and your browser only ever sees the
                events. In Google Calendar you would share the calendar with the service account&apos;s{" "}
                <code>client_email</code> (See all event details), then enter the calendar ID — usually your Gmail
                address — and revoke access any time by removing that share.
              </p>
              <div className="flex flex-wrap items-end gap-2">
                <Field label="Name in this app" className="w-full sm:w-[160px]">
                  <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Google Calendar" className="h-11 sm:h-9" />
                </Field>
                <Field label="Calendar ID" className="w-full flex-1 sm:min-w-[240px]">
                  <Input
                    value={ref}
                    onChange={(event) => setRef(event.target.value)}
                    placeholder="you@gmail.com"
                    autoComplete="off"
                    className="h-11 sm:h-9"
                  />
                </Field>
                <Button size="sm" className="h-11 sm:h-9" disabled={busy || !ref.trim()} onClick={() => importFromGoogleApi(ref.trim(), name)}>
                  {busy ? <IconSpinner className="size-4 animate-spin" /> : <IconCalendar className="size-4" />} Import
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                A calendar ID is an identifier, not a password — sharing it grants nothing on its own.
              </p>
            </div>
          )}

          {source === "ics_url" && (
            <div className="space-y-2">
              <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-2">
                <IconAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
                <p className="text-xs">
                  <strong>This address is a password.</strong> Anyone holding it can read that calendar forever, without
                  signing in. Prefer <em>Upload .ics</em> above — the Google API method needs a service account this
                  deployment does not have. If you do use this address and it
                  ever leaks, reset it in Google Calendar → Settings → your calendar → <strong>Reset private URLs</strong>.
                </p>
              </div>
              <p className="text-xs text-muted-foreground">
                Google Calendar → <strong>Settings → your calendar → Integrate calendar</strong> → copy{" "}
                <strong>Secret address in iCal format</strong>. Your browser is not allowed to fetch that address
                directly, so it is sent once to this app&apos;s own server, used to read the events, and then discarded
                unless you check the box below. Published Outlook and Apple calendar links work here too.
              </p>
              <div className="flex flex-wrap items-end gap-2">
                <Field label="Name in this app" className="w-full sm:w-[160px]">
                  <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Google Calendar" className="h-11 sm:h-9" />
                </Field>
                <Field label="Secret iCal address" className="w-full flex-1 sm:min-w-[260px]">
                  <Input
                    ref={urlInput}
                    type="password"
                    value={ref}
                    onChange={(event) => setRef(event.target.value)}
                    placeholder="Paste it here — it stays hidden"
                    autoComplete="off"
                    spellCheck={false}
                    className="h-11 sm:h-9"
                  />
                </Field>
                <Button
                  size="sm"
                  className="h-11 sm:h-9"
                  disabled={busy || !ref.trim()}
                  onClick={() => importFromUrl(ref.trim(), name, resyncCalendarId ?? undefined)}
                >
                  {busy ? <IconSpinner className="size-4 animate-spin" /> : <IconCalendar className="size-4" />}
                  {resyncCalendarId ? "Sync" : "Import"}
                </Button>
              </div>
              <label className="flex min-h-11 items-center gap-2 text-xs text-muted-foreground sm:min-h-0">
                <input type="checkbox" checked={rememberUrl} onChange={(event) => setRememberUrl(event.target.checked)} />
                Remember this address so “Sync now” works later. It is saved as plain text in this browser, so leave
                this off on a shared computer
              </label>
              {resyncCalendarId !== null && (
                <p className="text-[11px] text-primary">
                  Re-syncing an existing calendar. Its events will be replaced.{" "}
                  <button type="button" className="underline" onClick={() => setResyncCalendarId(null)}>
                    Cancel
                  </button>
                </p>
              )}
            </div>
          )}

          <p className="border-t border-border pt-2 text-[11px] text-muted-foreground">
            A one-click “Connect” button needs a Google OAuth consent screen, and that needs an OAuth client ID
            and secret in this app&apos;s environment. Until those exist, the two methods that work here — the secret
            address and a <code>.ics</code> upload — import the same events, and the upload never puts a calendar
            credential anywhere.
          </p>
        </div>
      </SectionCard>

      <SectionCard
        title="Webhooks"
        description="Webhooks post entry and project events to a URL you choose. Here they are recorded below instead of being sent anywhere."
        actions={
          <div className="flex gap-2">
            <Input {...hookField.inputProps} placeholder="https://example.com/hook" className="h-11 w-full sm:h-8 sm:w-[220px]" />
            <Button size="sm" {...hookField.buttonProps}>
              <IconAdd className="size-4" /> Add
            </Button>
          </div>
        }
      >
        {state.webhooks.length === 0 ? (
          <p className="text-xs text-muted-foreground">No webhooks configured.</p>
        ) : (
          <ul className="divide-y divide-border">
            {state.webhooks.map((hook) => (
              <li key={hook.id} className="flex items-center gap-2 py-2 text-sm">
                <code className="flex-1 truncate text-xs">{hook.url}</code>
                <span className="text-xs text-muted-foreground">{plural(hook.events.length, "event")}</span>
                <ConfirmButton size="icon-sm" ariaLabel="Delete this webhook" onConfirm={() => setState((current) => deleteWebhook(current, hook.id))}>
                  <IconDelete className="size-4" />
                </ConfirmButton>
              </li>
            ))}
          </ul>
        )}
        {state.webhookLog.length > 0 && (
          <div className="mt-3 max-h-48 overflow-y-auto rounded border border-border bg-secondary/20 p-2 text-[11px]">
            {state.webhookLog.slice(0, 30).map((entry) => (
              <p key={entry.id} className="truncate">
                <span className="text-muted-foreground">{formatTimeOfDay(entry.at, state.user.timeFormat)}</span> {entry.event} →{" "}
                {entry.url}
              </p>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

function DataPanel({
  state,
  setState,
  pushToast,
  resetWorkspace,
  replaceState,
  syncStatus,
  onUploadEverything,
}: {
  state: TimetrackState
  setState: (updater: (current: TimetrackState) => TimetrackState) => void
  pushToast: (text: string, tone?: "info" | "error") => void
  resetWorkspace: () => void
  replaceState: (next: TimetrackState) => void
  syncStatus: string
  onUploadEverything: () => void
}) {
  const jsonInput = useRef<HTMLInputElement | null>(null)
  const csvInput = useRef<HTMLInputElement | null>(null)
  /** Addresses the backup will actually carry — `ref` empty means it was never saved. */
  const leakedAddresses = state.calendars.filter((c) => c.source === "ics_url" && c.ref.trim() !== "").length
  /**
   * A CHOSEN BACKUP WAITS TO BE CONFIRMED. IT DOES NOT APPLY ITSELF.
   *
   * Restoring used to be one gesture: pick a file, and every entry, project, tag
   * and setting in the workspace was replaced. There was no confirm step and no
   * undo — and it is worse than it sounds, because the replacement syncs. Every
   * entry recorded since that backup was taken becomes a tombstone on every
   * device signed into the account. Picking last month's file by mistake in a
   * file dialog, which offers no way back, silently deleted a month of work.
   *
   * "Clear this workspace", three inches down the same page and strictly less
   * destructive, has asked twice since the day it was written.
   */
  const [pendingRestore, setPendingRestore] = useState<{ next: TimetrackState; fileName: string } | null>(null)
  // a CSV file that is already (partly) in the Time Log waits here for his answer
  const [pendingCsv, setPendingCsv] = useState<{ text: string; fileName: string; alreadyThere: number; total: number; since: string | null } | null>(null)

  const runCsvImport = (text: string, skipExisting = false) => {
    const result = importEntriesCsv(state, text, new Date().toISOString(), { skipExisting })
    setState(layOnto(state, result.state))
    const said = [
      `Imported ${plural(result.imported, "time entry", "time entries")}`,
      result.zeroLength > 0 ? `${result.zeroLength} of them ${result.zeroLength === 1 ? "has" : "have"} a length of 0 seconds and will not show in Reports` : "",
    ].filter(Boolean)
    pushToast(
      result.skipped.length === 0
        ? said.join(", ")
        : `${said.join(", ")}, skipped ${result.skipped.length}: ${result.skipped
            .slice(0, 3)
            .map((s) => `line ${s.line} (${s.reason})`)
            .join("; ")}`,
      result.skipped.length > 0 ? "error" : "info",
    )
  }

  return (
    <div className="space-y-4">
      <SectionCard
        title="Where this workspace is kept"
        description={
          syncStatus === "local-only"
            ? "In this browser only. Sign in and it is kept in your account, on every device."
            : syncStatus === "signed-out"
              ? "In this browser. You have been signed out, so nothing is reaching your account right now."
              : "In your account, and in this browser. Both stay in step."
        }
      >
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Button
            size="sm"
            variant="outline"
            onClick={onUploadEverything}
            disabled={syncStatus === "local-only" || syncStatus === "signed-out"}
          >
            Upload this browser&apos;s copy to my account
          </Button>
          <span className="text-xs text-muted-foreground">
            {/* the way back from "Not now", which was otherwise a one-way door */}
            Use this if you chose &quot;Not now&quot; earlier, or after working somewhere without a connection.
          </span>
        </div>
      </SectionCard>

      <SectionCard
        title="Backup"
        description="Export a copy to keep outside this app, or to move it to another browser."
      >
        {/*
          SAID BECAUSE THE FILE LEAVES THE APP.
          A calendar's "secret address in iCal format" is a credential: anyone
          holding that URL can read the whole calendar, without signing in and
          without the owner being told. It is stored in the workspace, so it is in
          the exported file in plain text — and an exported file is the one thing
          here that gets emailed to yourself, dropped in a shared folder or
          attached to a bug report. Redacting it would make the backup silently
          fail to restore the connection, so the honest option is to say what is
          in the file.
        */}
        {/*
          WARNS ONLY WHEN THE FILE REALLY HOLDS AN ADDRESS.
          
          This gated on `source === "ics_url"` rather than on `ref` being non-empty, so
          somebody who left "Remember this address" OFF — which the app itself advises
          on a shared computer, and which the integrations panel correctly labels
          "secret iCal address (not saved)" — was told their backup leaked a credential
          that is not in it. A security warning that cries wolf is the one people stop
          reading, so it has to be true every time it appears.
        */}
        {leakedAddresses > 0 && (
          <p className="mb-2 text-xs text-amber-600 dark:text-amber-500">
            This file will contain the secret calendar address{leakedAddresses === 1 ? "" : "es"} you connected. Anyone
            who opens the file can read {leakedAddresses === 1 ? "that calendar" : "those calendars"} without signing
            in — keep it somewhere private.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => downloadFile(`toggl-workspace-${new Date().toISOString().slice(0, 10)}.json`, exportStateJson(state), "application/json")}
          >
            <IconExport className="size-4" /> Export a backup
          </Button>
          <input
            ref={jsonInput}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={async (event) => {
              const file = event.target.files?.[0]
              event.target.value = ""
              if (!file) return
              /**
               * A FILE THAT CANNOT BE READ SAYS SO.
               *
               * `file.text()` rejects on a read error, and nothing here caught
               * it — so the promise failed silently, the panel never appeared,
               * and the person was left looking at a button that had apparently
               * done nothing at all.
               */
              let text: string
              try {
                text = await file.text()
              } catch (error) {
                pushToast(`Could not read ${file.name}: ${error instanceof Error ? error.message : "the file could not be opened"}`, "error")
                return
              }
              const result = importStateJson(text)
              if (!result.state) {
                pushToast(result.error ?? "Import failed", "error")
                return
              }
              setPendingRestore({ next: result.state, fileName: file.name })
            }}
          />
          <Button size="sm" variant="outline" onClick={() => jsonInput.current?.click()}>
            <IconImport className="size-4" /> Restore from a backup
          </Button>
        </div>

        {pendingRestore && (
          <div className="mt-3 space-y-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm" data-testid="tt-restore-confirm">
            <p className="font-medium">Replace everything in this workspace with {pendingRestore.fileName}?</p>
            {/*
              The numbers, not an adjective. "This will overwrite your data" is
              true of a backup taken a minute ago and of one taken in March, and
              the person can only tell those apart by being told what is in each.
            */}
            <ul className="grid gap-0.5 text-xs text-muted-foreground sm:grid-cols-2">
              <li>
                Time entries: <strong>{state.entries.length} now</strong> → {pendingRestore.next.entries.length} in the backup
              </li>
              <li>
                Projects: <strong>{state.projects.length} now</strong> → {pendingRestore.next.projects.length} in the backup
              </li>
              <li>
                Clients: <strong>{state.clients.length} now</strong> → {pendingRestore.next.clients.length} in the backup
              </li>
              <li>
                Tags: <strong>{state.tags.length} now</strong> → {pendingRestore.next.tags.length} in the backup
              </li>
            </ul>
            <p className="text-xs text-muted-foreground">
              This cannot be undone, and it does not stop at this browser: anything recorded since the backup was taken is
              deleted from your account and from every other device you are signed in on.
              {state.entries.length > pendingRestore.next.entries.length
                ? ` That is ${state.entries.length - pendingRestore.next.entries.length} time ${state.entries.length - pendingRestore.next.entries.length === 1 ? "entry" : "entries"} fewer than you have now.`
                : ""}
            </p>
            <div className="flex flex-wrap gap-2">
              <ConfirmButton
                variant="destructive"
                confirmLabel="Yes, replace everything"
                onConfirm={() => {
                  // into the workspace they are signed into, not the backup's own
                  replaceState(restoreIntoWorkspace(pendingRestore.next, state.workspace.id))
                  setPendingRestore(null)
                  pushToast("Workspace restored from backup")
                }}
              >
                Restore this backup
              </ConfirmButton>
              <Button size="sm" variant="outline" onClick={() => setPendingRestore(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Import time entries from CSV"
        description="Takes a CSV export from another time tracker directly: Description, Project, Client, Task, Tags, Billable, Start date, Start time, End date, End time, Duration. Anything missing — clients, projects, tasks, tags — is created for you."
      >
        <input
          ref={csvInput}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={async (event) => {
            const file = event.target.files?.[0]
            event.target.value = ""
            if (!file) return
            /**
             * THE SAME GUARD THE JSON IMPORT ABOVE ALREADY HAS.
             *
             * `file.text()` rejects on a read error and this handler caught nothing, so
             * the CSV button had the exact failure the JSON one was fixed for: the
             * promise rejected, no toast appeared, and the person was left looking at a
             * button that had apparently done nothing.
             */
            let text: string
            try {
              text = await file.text()
            } catch (error) {
              pushToast(`Could not read ${file.name}: ${error instanceof Error ? error.message : "the file could not be opened"}`, "error")
              return
            }
            const preview = importEntriesCsv(state, text, new Date().toISOString())
            if (preview.alreadyThere > 0) {
              // rows that match entries already in the account: ask, never skip silently (twin rows are real)
              setPendingCsv({ text, fileName: file.name, alreadyThere: preview.alreadyThere, total: preview.imported, since: preview.alreadyThereSince })
              return
            }
            runCsvImport(text)
          }}
        />
        <Button size="sm" variant="outline" onClick={() => csvInput.current?.click()}>
          <IconImport className="size-4" /> Choose CSV file
        </Button>
        {pendingCsv && (
          <div className="mt-3 space-y-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm" data-testid="tt-csv-already-there">
            <p className="font-medium">
              {pendingCsv.alreadyThere === pendingCsv.total ? "This file is already in your Time Log" : `${pendingCsv.alreadyThere} of ${pendingCsv.total} rows are already in your Time Log`}
              {pendingCsv.since ? `: it was imported on ${new Date(pendingCsv.since).toLocaleDateString()}.` : "."}
            </p>
            <p className="text-xs text-muted-foreground">
              Importing them again counts those hours twice. Two identical rows in one file are kept, as they may be real.
            </p>
            <div className="flex flex-wrap gap-2">
              {pendingCsv.alreadyThere < pendingCsv.total && (
              <Button
                size="sm"
                onClick={() => {
                  const { text } = pendingCsv
                  setPendingCsv(null)
                  runCsvImport(text, true)
                }}
              >
                Import only the {pendingCsv.total - pendingCsv.alreadyThere} new ones
              </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const { text } = pendingCsv
                  setPendingCsv(null)
                  runCsvImport(text)
                }}
              >
                Import all again
              </Button>
              <Button size="sm" variant="outline" onClick={() => setPendingCsv(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="This workspace"
        description="What this workspace holds right now. Everything here is yours — this page ships with no sample data."
      >
        <ul className="grid gap-1 text-sm sm:grid-cols-2">
          <li>{plural(state.entries.length, "time entry", "time entries")}</li>
          <li>{plural(state.projects.length, "project")}</li>
          <li>{plural(state.clients.length, "client")}</li>
          <li>{plural(state.tasks.length, "task")}</li>
          <li>{plural(state.tags.length, "tag")}</li>
          <li>{plural(state.members.length, "member")}</li>
          <li>{plural(state.events.length, "calendar event")}</li>
          <li>{plural(state.savedReports.length, "saved report")}</li>
        </ul>
        <div className="mt-3">
          <ConfirmButton variant="outline" confirmLabel="Yes, delete everything" onConfirm={resetWorkspace}>
            Clear this workspace
          </ConfirmButton>
        </div>
      </SectionCard>
    </div>
  )
}

export type { SettingsTab }
