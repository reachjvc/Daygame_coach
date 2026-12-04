"use client"

/**
 * Tab 1 — your north star.
 *
 * One question, one big box. That is the whole screen, because the thing being
 * asked for is a paragraph and every extra control on the page is a reason not
 * to write it.
 *
 * Under the box sits the work the paragraph is worthless without: why it
 * matters, who you would have to become, your identity and your affirmations.
 * The values have their own step, 7 (R1 of Plans/life-plan-after-setup.md):
 * the same two lists were asked here and there, so this screen points onward
 * instead. They are here rather than in the review
 * because they belong to the vision, and because the reason is the thing you
 * re-read on a day you do not feel like any of it.
 *
 * The ladder underneath is the escape hatch for anyone who cannot start from a
 * blank paragraph: seven short questions whose answers assemble into a draft
 * they can then rewrite. It stays closed by default so it never competes with
 * the box, and the assembled draft never overwrites what is already written
 * without saying so first.
 */

import { useDeeperPrompts } from "./deeperPrompts"
import { planLimit } from "@/src/goals/planLimits"
import { showSection } from "@/src/goals/planSteps/planSections"
import { useEffect, useRef, useState } from "react"
// Only utility icons here on purpose. Every semantic icon in this project
// already carries a meaning somewhere else, and reusing one in a new context
// needs sign-off, so the buttons on this page say what they do in words.
import { ChevronDown } from "lucide-react"
import type { NsPlan, NsReviewPrompt } from "@/src/goals/types"
import { HORIZON_CHOICES, HORIZON_SCREEN, VISION_RUNGS } from "@/src/goals/data/lifeMasteryWhy"
import {
  LADDER_INTRO,
  NORTH_STAR_REREAD,
  NORTH_STAR_SCREEN,
  STAR_ANCHOR,
  STAR_PROMPTS,
  STAR_VALUES_POINTER,
  STAR_WHY_ID,
  STAR_WORK_INTRO,
} from "@/src/goals/data/northStar"
import {
  answerOf,
  assembleFromRungs,
  rungAnswer,
  rungsAnswered,
  starWorkAnswered,
  starWorkTotal,
} from "@/src/goals/northStarService"
import { SentenceBox } from "./SentenceBox"
import { NorthStarHistory } from "./NorthStarHistory"

/**
 * The prompts are laid out by hand rather than mapped, because other blocks sit
 * between them. Looking one up by id keeps the copy in the data
 * file and fails loudly if a prompt is ever renamed out from under this file.
 */
function starPrompt(id: string): NsReviewPrompt {
  const prompt = STAR_PROMPTS.find((p) => p.id === id)
  if (!prompt) throw new Error(`Unknown star prompt "${id}"`)
  return prompt
}

function StarQuestion({ prompt, plan, onAnswer }: {
  prompt: NsReviewPrompt
  plan: NsPlan
  onAnswer: (promptId: string, text: string) => void
}) {
  return (
    <div>
      <label className="block text-[13px] text-zinc-200" htmlFor={`star-${prompt.id}`}>{prompt.question}</label>
      <p className="text-[11px] text-zinc-500 mt-0.5 leading-relaxed">{prompt.help}</p>
      <textarea
        id={`star-${prompt.id}`}
        value={answerOf(plan, prompt.id)}
        onChange={(e) => onAnswer(prompt.id, e.target.value)}
        maxLength={planLimit("answers", "body")}
        placeholder={prompt.placeholder}
        rows={prompt.list ? 4 : 3}
        aria-label={prompt.question}
        className="w-full mt-1.5 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5 text-[13px] text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-400/40 resize-y transition-colors"
      />
      {/* His own answer, a few words of it. Carried by the two prompts that
          read as the same question until you see them side by side. */}
      {prompt.example && (
        <p className="text-[10.5px] text-zinc-600 mt-1 leading-relaxed">{prompt.example}</p>
      )}
    </div>
  )
}

export function StarTab({
  plan,
  onStar,
  onHorizon,
  onRung,
  onAnswer,
  onNewNorthStar,
  onNext,
  hideNext = false,
  section,
  guidedLadder = false,
}: {
  plan: NsPlan
  onStar: (text: string) => void
  /** Keep the current north star as history and start an empty one. */
  onNewNorthStar: () => void
  onHorizon: (years: number) => void
  onRung: (rungId: string, text: string) => void
  onAnswer: (promptId: string, text: string) => void
  onNext: () => void
  /** Hide the step-advance button when a surrounding frame supplies Next (default: shown, as in /plan). */
  hideNext?: boolean
  /** Draw only one section of the step (`/plan/new`'s split screens); absent = the whole step, as `/plan` draws it. */
  section?: "star.vision" | "star.self"
  /** `/plan/new`'s new versions: the ladder one question at a time (his note of 4 Dec, point 1). Absent = as `/plan`. */
  guidedLadder?: boolean
}) {
  const show = (id: string) => showSection(section, id)
  const deeper = useDeeperPrompts()
  const [ladderOpen, setLadderOpen] = useState(false)
  const [showExample, setShowExample] = useState(false)
  const [confirmOverwrite, setConfirmOverwrite] = useState(false)
  const written = plan.northStar.trim().length > 0
  const draft = assembleFromRungs(plan)
  const answered = rungsAnswered(plan)

  const useDraft = () => {
    if (written && !confirmOverwrite) {
      setConfirmOverwrite(true)
      return
    }
    onStar(draft)
    setConfirmOverwrite(false)
  }

  return (
    <div className="space-y-5">
      {/* The horizon decides what the whole paragraph means, so it is a choice
          on the page rather than a caption above it. */}
      {show("star.vision") && <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <p className="text-[12px] text-zinc-400">{HORIZON_SCREEN.question}</p>
        <div className="flex flex-wrap items-center gap-2 mt-2">
          {HORIZON_CHOICES.map((years) => {
            const option = HORIZON_SCREEN.options.find((o) => o.years === years)
            const active = plan.horizonYears === years
            return (
              <button
                key={years}
                onClick={() => onHorizon(years)}
                aria-pressed={active}
                title={option?.note}
                className={`text-[12px] px-3 py-1.5 rounded-lg border transition-colors ${
                  active ? "border-violet-400/50 bg-violet-500/15 text-violet-100" : "border-white/10 text-zinc-400 hover:text-zinc-200 hover:border-white/25"
                }`}
              >
                {option?.label ?? `${years} years`}
              </button>
            )
          })}
          <span className="text-[11px] text-zinc-600">{HORIZON_SCREEN.note}</span>
        </div>
      </div>}

      {show("star.vision") && <div className="rounded-2xl border border-violet-400/25 bg-gradient-to-br from-violet-500/[0.07] via-white/[0.03] to-transparent p-5">
        <h2 className="text-lg font-semibold text-white">{NORTH_STAR_SCREEN.question}</h2>
        <p className="text-[12.5px] text-zinc-400 mt-1.5 leading-relaxed">{NORTH_STAR_SCREEN.hint}</p>
        <p className="text-[12px] text-zinc-500 mt-2 leading-relaxed">{NORTH_STAR_SCREEN.help}</p>

        {/* The id is how a "go to it" field on Today lands on the paragraph
            itself rather than on the top of a step that holds five boxes. */}
        <textarea
          id={STAR_ANCHOR}
          value={plan.northStar}
          onChange={(e) => onStar(e.target.value)}
          maxLength={planLimit("north_stars", "text")}
          placeholder={NORTH_STAR_SCREEN.placeholder}
          rows={12}
          aria-label="Your north star"
          className="w-full mt-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-[15px] leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-400/40 resize-y transition-colors"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 mt-2">
          <button onClick={() => setShowExample((v) => !v)} className="text-[11px] text-zinc-500 hover:text-zinc-300 transition-colors">
            {showExample ? "hide the example" : "show me an example"}
          </button>
          <span className="text-[11px] text-zinc-600 tabular-nums">
            {written ? `${plan.northStar.trim().split(/\s+/).length} words` : "nothing written yet"}
          </span>
        </div>
        {showExample && (
          <p className="mt-2 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 text-[12.5px] text-zinc-500 leading-relaxed">
            {NORTH_STAR_SCREEN.example}
          </p>
        )}
        {written && <p className="text-[11px] text-zinc-500 mt-3 leading-relaxed">{NORTH_STAR_REREAD}</p>}
        <NorthStarHistory plan={plan} onNewNorthStar={onNewNorthStar} />
      </div>}

      {show("star.vision") && deeper?.star()}

      {/* The why sits on its own, directly under the paragraph. It is the one
          answer that decides whether any of the rest survives February. */}
      {show("star.vision") && <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <StarQuestion prompt={starPrompt(STAR_WHY_ID)} plan={plan} onAnswer={onAnswer} />
      </div>}

      {/* The values used to be written here as well as on step 7, the same two
          lists twice. They live on step 7 only now; this line says where. */}
      {show("star.self") && <p className="text-[11.5px] text-zinc-500 px-1" data-testid="star-values-pointer">{STAR_VALUES_POINTER}</p>}

      {/* Who you are, how you show up, and only then the gap.
          The order and the reason for it are in STAR_PROMPTS' own comment: the
          first two are declarations you condition, the third is what is missing
          between here and the paragraph, and running them together made them
          read as one question asked twice. */}
      {show("star.self") && <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-semibold text-zinc-200">{STAR_WORK_INTRO.title}</h2>
          <span className="text-[11px] text-zinc-600 tabular-nums shrink-0">
            {starWorkAnswered(plan)} of {starWorkTotal()} answered
          </span>
        </div>
        <p className="text-[12px] text-zinc-500 mt-1 leading-relaxed">{STAR_WORK_INTRO.help}</p>

        <div className="mt-4 space-y-5">
          <StarQuestion prompt={starPrompt("identity_total")} plan={plan} onAnswer={onAnswer} />
          <StarQuestion prompt={starPrompt("conduct")} plan={plan} onAnswer={onAnswer} />
          <div className="pt-4 border-t border-white/10">
            <StarQuestion prompt={starPrompt("become")} plan={plan} onAnswer={onAnswer} />
          </div>
          <StarQuestion prompt={starPrompt("affirmations")} plan={plan} onAnswer={onAnswer} />
        </div>
      </div>}

      {show("star.vision") && guidedLadder && (
        <GuidedLadder plan={plan} onRung={onRung} draft={draft} answered={answered} onUse={useDraft} confirmOverwrite={confirmOverwrite} onKeep={() => setConfirmOverwrite(false)} />
      )}

      {/* The ladder. Closed until asked for. */}
      {show("star.vision") && !guidedLadder && <div className="rounded-2xl border border-white/10 bg-white/[0.02]">
        <button
          onClick={() => setLadderOpen((v) => !v)}
          aria-expanded={ladderOpen}
          className="w-full flex items-center gap-2.5 px-5 py-4 text-left group"
        >
          <ChevronDown className={`size-4 shrink-0 text-zinc-500 transition-transform ${ladderOpen ? "" : "-rotate-90"}`} />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-zinc-200 group-hover:text-white transition-colors">{LADDER_INTRO.title}</span>
            <span className="block text-[11.5px] text-zinc-500 mt-0.5">{LADDER_INTRO.help}</span>
          </span>
          {answered > 0 && <span className="text-[11px] text-zinc-500 tabular-nums shrink-0">{answered} of {VISION_RUNGS.length}</span>}
        </button>

        {ladderOpen && (
          <div className="px-5 pb-5 space-y-3">
            {VISION_RUNGS.map((rung) => (
              <div key={rung.id}>
                <label className="block text-[12.5px] text-zinc-300" htmlFor={`rung-${rung.id}`}>
                  {rung.question}
                </label>
                <p className="text-[11px] text-zinc-500 mt-0.5">{rung.help}</p>
                <div className="flex items-baseline gap-2 mt-1.5">
                  <span className="text-[12px] text-zinc-500 shrink-0 pt-1.5">{rung.lead}</span>
                  {/* Wrapped, because the box now carries a hint line under it
                      and this row is a flex. */}
                  <div className="flex-1 min-w-0">
                    <SentenceBox
                      id={`rung-${rung.id}`}
                      value={rungAnswer(plan, rung.id)}
                      onChange={(text) => onRung(rung.id, text)}
                      placeholder={rung.placeholder}
                      label={rung.question}
                      className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-1.5 text-[13px] text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-400/40 resize-y transition-colors"
                    />
                  </div>
                </div>
              </div>
            ))}

            {draft.trim() && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Your lines, assembled</p>
                <p className="text-[12.5px] text-zinc-400 leading-relaxed mt-1.5">{draft}</p>
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <button
                    onClick={useDraft}
                    className="text-[12px] px-3 py-1.5 rounded-lg border border-violet-500/40 bg-violet-500/15 text-violet-100 hover:bg-violet-500/25 transition-colors"
                  >
                    {confirmOverwrite ? "Replace what I wrote above?" : LADDER_INTRO.assemble}
                  </button>
                  {confirmOverwrite && (
                    <button onClick={() => setConfirmOverwrite(false)} className="text-[11px] text-zinc-500 hover:text-zinc-300 transition-colors">
                      keep what I wrote
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>}

      {/* Always available. Gating this on the paragraph being written meant
          somebody who arrived wanting to jot three goals down had to write an
          essay first, and they do not; they leave. What is unfinished is listed
          in the "still to fill in" panel the shell renders under every tab. */}
      {!hideNext && <div className="flex justify-end">
        <button
          onClick={onNext}
          className="text-sm font-medium px-4 py-2 rounded-lg bg-violet-500/20 border border-violet-500/40 text-violet-100 hover:bg-violet-500/30 transition-colors"
        >
          Now break it into areas →
        </button>
      </div>}
    </div>
  )
}

/**
 * THE LADDER, ONE QUESTION AT A TIME (`/plan/new`'s new versions; his note of 4 Dec: "this box can look better").
 *
 * The same seven questions, the same answers and the same assembled paragraph as the ladder on `/plan`; only the look
 * differs. Closed it is one line. Open, it shows one question, its sentence start written into the box, a dot per
 * question (filled once answered, each one a way to jump), and the paragraph building underneath as you go.
 */
function GuidedLadder({ plan, onRung, draft, answered, onUse, confirmOverwrite, onKeep }: {
  plan: NsPlan
  onRung: (rungId: string, text: string) => void
  draft: string
  answered: number
  onUse: () => void
  confirmOverwrite: boolean
  onKeep: () => void
}) {
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  const rung = VISION_RUNGS[at]
  const last = at === VISION_RUNGS.length - 1
  // Moving to another question puts the cursor in its box, so the keyboard stays up on a phone (not on the first open).
  const moved = useRef(false)
  const goTo = (i: number) => { moved.current = true; setAt(i) }
  useEffect(() => {
    if (!moved.current) return
    document.getElementById(`rung-${VISION_RUNGS[at].id}`)?.focus()
  }, [at])
  return (
    <div className="rounded-2xl border border-violet-400/25 bg-gradient-to-b from-violet-500/[0.07] to-transparent" data-testid="guided-ladder">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center gap-3 px-5 py-4 text-left group"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-violet-400/40 bg-violet-500/15 text-[13px] font-semibold text-violet-100 tabular-nums">
          {answered}/{VISION_RUNGS.length}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-zinc-100 group-hover:text-white transition-colors">{LADDER_INTRO.title}</span>
          <span className="block text-[12px] text-zinc-400 mt-0.5">{`${VISION_RUNGS.length} short questions. Your answers become the paragraph.`}</span>
        </span>
        <ChevronDown className={`size-4 shrink-0 text-zinc-400 transition-transform ${open ? "" : "-rotate-90"}`} />
      </button>

      {open && (
        <div className="px-5 pb-5">
          <div className="flex items-center gap-1.5" role="group" aria-label="The seven questions">
            {VISION_RUNGS.map((r, i) => {
              const done = rungAnswer(plan, r.id).trim().length > 0
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Question ${i + 1}: ${r.question}${done ? " (answered)" : ""}`}
                  aria-current={i === at ? "step" : undefined}
                  className="grid min-h-11 flex-1 place-items-center"
                >
                  <span className={`block h-1.5 w-full rounded-full transition-colors ${i === at ? "bg-violet-300" : done ? "bg-violet-400/50" : "bg-white/10"}`} />
                </button>
              )
            })}
          </div>

          <p className="mt-2 text-[11px] uppercase tracking-[0.14em] text-zinc-500 tabular-nums">Question {at + 1} of {VISION_RUNGS.length}</p>
          <label className="mt-1 block text-base font-semibold text-zinc-100" htmlFor={`rung-${rung.id}`}>{rung.question}</label>
          <p className="mt-0.5 text-[12px] text-zinc-400">{rung.help}</p>

          <div className="mt-3 rounded-xl border border-white/15 bg-zinc-950/60 px-3.5 py-2.5 focus-within:border-violet-400/50 transition-colors">
            <span className="block text-[12px] font-medium text-violet-200/90">{rung.lead}…</span>
            <SentenceBox
              key={rung.id}
              id={`rung-${rung.id}`}
              value={rungAnswer(plan, rung.id)}
              onChange={(text) => onRung(rung.id, text)}
              onCommit={() => { if (!last) goTo(at + 1) }}
              placeholder={rung.placeholder}
              label={rung.question}
              className="mt-0.5 w-full bg-transparent text-[14px] text-zinc-100 placeholder:text-zinc-600 focus:outline-none resize-y"
            />
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => goTo(Math.max(0, at - 1))}
              disabled={at === 0}
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-[13px] text-zinc-400 hover:text-zinc-100 disabled:opacity-30 transition-colors"
            >
              ← Previous
            </button>
            {!last && (
              <button
                type="button"
                onClick={() => goTo(Math.min(VISION_RUNGS.length - 1, at + 1))}
                className="inline-flex min-h-11 items-center rounded-lg border border-violet-500/40 bg-violet-500/15 px-4 text-[13px] font-medium text-violet-100 hover:bg-violet-500/25 transition-colors"
              >
                Next question →
              </button>
            )}
          </div>

          <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3.5" data-testid="guided-ladder-draft">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Your paragraph so far</p>
            <p className={`mt-1.5 text-[13px] leading-relaxed ${draft.trim() ? "text-zinc-200" : "text-zinc-600"}`}>
              {draft.trim() || "Your answers appear here as one paragraph."}
            </p>
            {draft.trim() && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onUse}
                  className="inline-flex min-h-11 items-center rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 text-[13px] text-violet-100 hover:bg-violet-500/25 transition-colors"
                >
                  {confirmOverwrite ? "Replace what I wrote above?" : LADDER_INTRO.assemble}
                </button>
                {confirmOverwrite && (
                  <button type="button" onClick={onKeep} className="inline-flex min-h-11 items-center px-2 text-[12px] text-zinc-500 hover:text-zinc-300 transition-colors">
                    keep what I wrote
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
