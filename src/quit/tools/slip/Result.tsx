"use client"

import Link from "next/link"
import { ChevronDown } from "lucide-react"
import { CountedLine, EvidenceChip, SourceTap } from "../../components/kit"
import { isLiveTool } from "../../menu"
import { fill, tooltext } from "../../tooltext"
import type { QuitBelief, QuitMomentSwap, QuitNeed, QuitOption } from "../../types"
import { realRefs, usable } from "../common"
import { SwapBasis } from "../gives/SwapBasis"
import { dayWords, daysWord, type DaysCard, type Day1 } from "./logic"

const t = tooltext.slip
const tt = tooltext

const LINK = "inline-block py-3 -my-3 text-primary underline"

export interface ResultProps {
  /** Case B: the slip that was already in the record. */
  inRecord: string | null
  /** Case C: no run, nothing saved. */
  noRun: boolean
  card: DaysCard | null
  status: string | null
  canUndo: boolean
  onUndo: () => void
  refused: boolean
  ownWords: string | null
  lie: QuitBelief | null
  top: QuitBelief[]
  place: QuitOption | null
  placeCards: QuitMomentSwap["cards"]
  need: QuitNeed | null
  tried: { id: string; text: string }[]
  day1Options: ("today" | "tomorrow")[]
  day1: Day1 | null
  day1On: string | null
  /** A quit date already planned ahead (not set by this tool): that day, offered as a "Keep" chip. */
  keepDay: string | null
  /** Tomorrow's day, set when only Tomorrow is possible (shown as a statement, not a chip). */
  forcedDay: string | null
  onDay1: (d: Day1) => void
  switchRefused: boolean
  startRefused: boolean
  href: (path: string) => string
  addiction: string
}

const H = "mt-4 text-lg font-semibold"

/** What a slip leads to: the days that stay, a new day 1, then back through steps 1 to 3. */
export function Result(p: ResultProps) {
  const toolHref = (tool: string) => p.href(`/quit/${p.addiction}/${tool}`)
  const oneLie = (p.lie ? 1 : 0) + p.top.length === 1
  return (
    <div data-testid="result" className="flex flex-col gap-4">
      {p.inRecord && (
        <p data-testid="slip-in-record" className="text-sm text-muted-foreground">
          {p.inRecord}
        </p>
      )}
      <h2 className="text-xl font-semibold">{p.noRun ? t.pickDay1 : t.resultHeading}</h2>
      {p.noRun && (
        <p data-testid="no-run" className="text-base">
          {t.noRunLine}
        </p>
      )}

      {p.card && (
        <section data-testid="days-card" className="flex flex-col gap-1 rounded-lg border border-border bg-card p-4">
          <p data-testid="days-line" className="text-lg font-semibold">
            {p.card.start === p.card.end
              ? fill(t.daysSame, { day: dayWords(p.card.start) })
              : fill(t.daysLine, { start: dayWords(p.card.start), end: dayWords(p.card.end), days: daysWord(p.card.days) })}{" "}
            {isLiveTool("record") ? (
              <Link href={toolHref("record")} data-testid="days-record-link" className={LINK}>
                {t.recordLink}
              </Link>
            ) : (
              t.recordLink
            )}
            .
          </p>
          {p.card.start !== p.card.end && (
            <p data-testid="days-basis" className="text-sm text-muted-foreground">
              {t.daysBasis}
            </p>
          )}
          {p.card.all !== null && (
            <p data-testid="days-all" className="mt-1 font-medium">
              {fill(t.allRuns, { days: daysWord(p.card.all) })}
            </p>
          )}
          {p.status && (
            <p data-testid="slip-saved-text" className="mt-2 text-sm">
              {p.status}
            </p>
          )}
          {p.canUndo && (
            <button type="button" data-testid="slip-undo" onClick={p.onUndo} className="-ml-1 inline-flex min-h-11 min-w-11 items-center self-start px-1 text-primary underline">
              {t.undo}
            </button>
          )}
        </section>
      )}
      {p.refused && <p data-testid="slip-refused">{tt.blackbox.notSaved}</p>}

      <section data-testid="step-day1" className="flex flex-col gap-3">
        {p.forcedDay ? (
          <>
            <h3 className={H}>{t.day1Heading}</h3>
            <p data-testid="day1-forced">{fill(t.day1Forced, { day: dayWords(p.forcedDay) })}</p>
          </>
        ) : (
          <>
            {!p.noRun && <h3 className={H}>{t.day1Heading}</h3>}
            <div role="radiogroup" aria-label={t.day1Heading} className="flex flex-wrap gap-2">
              {(p.keepDay ? (["keep", ...p.day1Options] as const) : p.day1Options).map((d) => (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={p.day1 === d}
                  data-testid={`day1-${d}`}
                  onClick={() => p.onDay1(d)}
                  className={`inline-flex min-h-11 items-center justify-center rounded-full border px-4 py-2 text-base ${p.day1 === d ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"}`}
                >
                  {d === "keep" ? fill(t.day1Keep, { day: dayWords(p.keepDay as string) }) : d === "today" ? t.day1Today : t.day1Tomorrow}
                </button>
              ))}
            </div>
          </>
        )}
        {p.day1 && p.day1On && (
          <div>
            {!p.forcedDay && (
              <p data-testid="day1-line" className="font-medium">
                {fill(t.day1Set, { day: dayWords(p.day1On) })}
              </p>
            )}
            {p.day1 === "today" ? (
              <p data-testid="day1-note" className="text-sm">
                {t.startedToday}
              </p>
            ) : p.day1 === "keep" ? (
              <p data-testid="day1-note" className="text-sm">
                {t.keepNote}
              </p>
            ) : (
              <p data-testid="day1-note" className="text-sm">
                {t.startsPre}
                {isLiveTool("date") ? (
                  <Link href={toolHref("date")} className={LINK}>
                    {t.startsLink}
                  </Link>
                ) : (
                  t.startsLink
                )}
                {t.startsPost}
              </p>
            )}
          </div>
        )}
        {p.switchRefused && <p className="text-sm">{t.switchRefused}</p>}
        {p.startRefused && <p className="text-sm">{tt.blackbox.notSaved}</p>}
      </section>

      <h3 className={H}>{t.backThrough}</h3>

      <section data-testid="step-lies" className="flex flex-col gap-3">
        <h4 className="text-lg font-semibold">{`1. ${p.lie || p.top.length > 0 ? (oneLie ? t.step1One : t.step1) : t.step1Empty}`}</h4>
        {p.ownWords && (
          <p data-testid="own-words" className="text-base [overflow-wrap:anywhere]">
            {fill(t.toldYourself, { words: p.ownWords })}
          </p>
        )}
        {p.lie && (
          <div data-testid="lie-card" className="flex flex-col gap-1 rounded-lg border border-border bg-card p-4">
            <h5 className="text-sm text-muted-foreground">{t.lieLabel}</h5>
            <p>{p.lie.limiting}</p>
            <h5 className="mt-3 text-sm text-muted-foreground">{tt.sos.otherSide}</h5>
            <p data-testid="lie-counterpart" className="text-lg font-medium">
              {p.lie.counterpart}
            </p>
            <details data-testid="lie-proof-fold" className="group mt-2">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-medium text-primary">
                {t.proofToggle}
                <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
              </summary>
              <p data-testid="lie-proof">{p.lie.proof}</p>
              <CountedLine text={p.lie.counted} />
              <SourceTap refs={realRefs(p.lie.refs)} />
            </details>
          </div>
        )}
        {p.top.length > 0 && (
          <div data-testid="top-lies">
            <p className="text-sm font-medium">{t.fromTest}</p>
            <ul className="mt-2 flex flex-col gap-2">
              {p.top.map((b) => (
                <li key={b.id} data-testid="top-lie" className="rounded-md border border-border bg-card px-3 py-2">
                  <p className="text-xs text-muted-foreground">{usable<string>(b.short)}</p>
                  <p>{b.counterpart}</p>
                  <details className="group mt-1">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-medium text-primary">
                {t.proofToggle}
                <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
              </summary>
                    <p>{b.proof}</p>
                    <CountedLine text={b.counted} />
                    <SourceTap refs={realRefs(b.refs)} />
                  </details>
                </li>
              ))}
            </ul>
          </div>
        )}
        {!p.lie && p.top.length === 0 && (
          <p data-testid="lies-plan">
            {isLiveTool("beliefs") ? (
              <>
                {t.lieTakePre}
                <Link href={toolHref("beliefs")} className={LINK}>
                  {t.lieTakeLink}
                </Link>
                {t.lieTakePost}
              </>
            ) : (
              t.lieName
            )}
          </p>
        )}
      </section>

      <section data-testid="step-swaps" className="flex flex-col gap-3">
        <h4 className="text-lg font-semibold">{`2. ${t.step2}`}</h4>
        {p.place ? (
          <div data-testid="swaps-place">
            <p className="text-sm font-medium">{fill(t.nextTime, { place: p.place.label })}</p>
            <ul className="mt-2 flex flex-col gap-2">
              {p.placeCards.map((c) => (
                <li key={c} data-testid="swap-card" className="rounded-md border border-border bg-card px-3 py-2">
                  {c}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          p.need && (
            <div data-testid="swaps-need">
              <p className="text-sm font-medium">{fill(t.forNeed, { need: p.need.name.toLowerCase() })}</p>
              <ul className="mt-2 flex flex-col gap-2">
                {p.need.swaps.map((s) => (
                  <li key={s.id} data-testid="swap-card" className="flex flex-col items-start gap-1 rounded-md border border-border bg-card px-3 py-2">
                    <span>{s.text}</span>
                    <EvidenceChip evidence={s.evidence} />
                    <SwapBasis swap={s} />
                  </li>
                ))}
              </ul>
            </div>
          )
        )}
        {p.tried.length > 0 && (
          <div data-testid="swaps-tried">
            <p className="text-sm font-medium">{t.triedHead}</p>
            <ul className="mt-2 flex flex-col gap-2">
              {p.tried.map((s) => (
                <li key={s.id} className="rounded-md border border-border bg-card px-3 py-2">
                  {s.text}
                </li>
              ))}
            </ul>
          </div>
        )}
        {!p.place && !p.need && p.tried.length === 0 && (
          <p data-testid="swaps-plan">{t.swapsNone}</p>
        )}
      </section>

      <Link href={p.href(`/quit/${p.addiction}`)} data-testid="to-menu" className="inline-flex min-h-11 items-center text-primary underline">
        {t.toMenu}
      </Link>
    </div>
  )
}
