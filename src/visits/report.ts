/**
 * THE VISITOR DASHBOARD'S NUMBERS, worked out from the stored visits (app/admin/visitors). Pure: rows in, numbers out.
 *
 * Words used below:
 * - reached: visits that saw the screen at least once.
 * - left here: visits whose last screen this was (the tab was closed or left on it), unless they had just finished
 *   a tool there (that is the end of the road, not being stuck).
 * - time: the middle visit's time on the screen (the median), counting only while the tab was in front. A visit's
 *   very last screen counts only when the tab was seen leaving (a "h" step), else its time is unknown.
 * - back / grey next / too tall: visits that went Back from it, tapped its Next while grey, or found it taller than
 *   the phone.
 */

import { readStepLines, type Step } from "./events"
import { actionName, screenName, START_SCREENS, toolName } from "./labels"

export interface VisitInput {
  id: string
  kind: "quit" | "site"
  started_at: string
  src: string | null
  ref: string | null
  device: string | null
  country: string | null
  addiction: string | null
  steps: string
}

export interface ScreenRow {
  place: string
  name: string
  reached: number
  left: number
  medianMs: number | null
  back: number
  grey: number
  tall: number
}

export interface ToolRow {
  tool: string
  name: string
  opened: number
  finished: number
  screens: ScreenRow[]
}

export interface Count {
  name: string
  n: number
}

export interface TagRow {
  tag: string
  visits: number
  saved: number
  accounts: number
  coach: number
}

export interface VisitLine {
  id: string
  hour: string
  device: string
  from: string
  country: string
  addiction: string
  path: { text: string; kind: "screen" | "action" | "end" }[]
}

export interface Report {
  quitVisits: number
  siteVisits: number
  byDay: { day: string; quit: number; site: number }[]
  sources: Count[]
  tags: TagRow[]
  devices: Count[]
  countries: Count[]
  addictions: Count[]
  start: ScreenRow[]
  ladder: Count[]
  tools: ToolRow[]
  stuck: (ScreenRow & { tool: string })[]
  actions: Count[]
  pages: Count[]
  visits: VisitLine[]
}

const TZ = "Europe/Copenhagen"
const dayOf = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso))

/** Where a visit came from, in words: a tag wins, then the referring site, grouped. */
export function sourceOf(v: Pick<VisitInput, "src" | "ref">): string {
  const r = v.ref ?? ""
  if (/(^|\.)instagram\.com$/.test(r)) return "Instagram"
  if (/(^|\.)tiktok\.com$/.test(r)) return "TikTok"
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(r)) return "YouTube"
  if (/(^|\.)google\./.test(r)) return "Google"
  if (/(^|\.)(facebook\.com|fb\.com|messenger\.com)$/.test(r)) return "Facebook"
  if (/(^|\.)reddit\.com$/.test(r)) return "Reddit"
  if (/(^|\.)(x\.com|t\.co|twitter\.com)$/.test(r)) return "X"
  if (/(^|\.)(bing\.com|duckduckgo\.com)$/.test(r)) return "Other search"
  if (r) return r
  return v.src ? "Tagged link, no site" : "Typed it / unknown"
}

interface Walk {
  screens: { tool: string; place: string; ms: number | null }[]
  backFrom: Set<string>
  greyOn: Set<string>
  tallOn: Set<string>
  actions: string[]
  lastKey: string | null
  leftSeen: boolean
  /** The visit finished a tool on its last screen: it ended there done, not stuck. */
  endedDone: boolean
}

const keyOf = (tool: string, place: string) => `${tool}|${place}`

/** One visit's steps, walked in time order. */
export function walk(steps: Step[]): Walk {
  const s = [...steps].sort((a, b) => a.ms - b.ms)
  const w: Walk = { screens: [], backFrom: new Set(), greyOn: new Set(), tallOn: new Set(), actions: [], lastKey: null, leftSeen: false, endedDone: false }
  let cur: { tool: string; place: string; since: number | null; acc: number } | null = null
  let hidden = false
  const close = (at: number | null) => {
    if (!cur) return
    const ms = at === null ? null : cur.acc + (cur.since === null ? 0 : at - cur.since)
    w.screens.push({ tool: cur.tool, place: cur.place, ms })
  }
  for (const st of s) {
    if (st.kind === "s") {
      close(st.ms)
      // A screen drawn while the tab is in the background starts its clock when the tab comes back.
      cur = { tool: st.tool, place: st.place, since: hidden ? null : st.ms, acc: 0 }
      w.leftSeen = hidden
      w.endedDone = false
    } else if (st.kind === "h") {
      if (cur && cur.since !== null) {
        cur.acc += st.ms - cur.since
        cur.since = null
      }
      hidden = true
      w.leftSeen = true
    } else if (st.kind === "v") {
      if (cur && cur.since === null) cur.since = st.ms
      hidden = false
      w.leftSeen = false
    } else if (st.kind === "b" && cur) w.backFrom.add(keyOf(cur.tool, cur.place))
    else if (st.kind === "x" && cur) w.greyOn.add(keyOf(cur.tool, cur.place))
    else if (st.kind === "o" && cur) w.tallOn.add(keyOf(cur.tool, cur.place))
    else if (st.kind === "a" && st.what) {
      w.actions.push(st.what)
      if (st.what.startsWith("done:")) w.endedDone = true
    }
  }
  if (cur) {
    // The last screen: its time is known only when the tab was seen leaving on it.
    w.screens.push({ tool: cur.tool, place: cur.place, ms: w.leftSeen ? cur.acc : null })
    w.lastKey = keyOf(cur.tool, cur.place)
  }
  return w
}

const median = (xs: number[]) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m]! : Math.round((s[m - 1]! + s[m]!) / 2)
}

const tally = (xs: string[], top = 50): Count[] => {
  const m = new Map<string, number>()
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1)
  return [...m.entries()].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).slice(0, top)
}

export const fmtMs = (ms: number | null): string => {
  if (ms === null) return ""
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s} s`
  const m = Math.floor(s / 60)
  return s % 60 ? `${m} m ${s % 60} s` : `${m} m`
}

const saved = (a: string[]) => a.includes("save:phone") || a.includes("save:signup")

export function buildReport(rows: VisitInput[], opts: { visitsShown?: number } = {}): Report {
  const quit = rows.filter((r) => r.kind === "quit")
  const site = rows.filter((r) => r.kind === "site")
  const walks = new Map(quit.map((r) => [r.id, walk(readStepLines(r.steps))]))
  const siteWalks = site.map((r) => readStepLines(r.steps))

  // Per day
  const days = new Map<string, { quit: number; site: number }>()
  for (const r of rows) {
    const d = dayOf(r.started_at)
    const e = days.get(d) ?? { quit: 0, site: 0 }
    e[r.kind]++
    days.set(d, e)
  }

  // Per screen, per tool (a visit counts once per screen)
  type Acc = { reached: Set<string>; left: number; ms: number[]; back: number; grey: number; tall: number; pos: number[] }
  const acc = new Map<string, Acc>()
  const get = (k: string) => {
    let a = acc.get(k)
    if (!a) acc.set(k, (a = { reached: new Set(), left: 0, ms: [], back: 0, grey: 0, tall: 0, pos: [] }))
    return a
  }
  const opened = new Map<string, Set<string>>()
  const finished = new Map<string, Set<string>>()
  for (const [id, w] of walks) {
    const perKey = new Map<string, { ms: number; known: boolean; pos: number }>()
    const toolPos = new Map<string, number>()
    w.screens.forEach((sc) => {
      const k = keyOf(sc.tool, sc.place)
      const pos = toolPos.get(sc.tool) ?? 0
      toolPos.set(sc.tool, pos + 1)
      const e = perKey.get(k) ?? { ms: 0, known: true, pos }
      if (sc.ms === null) e.known = false
      else e.ms += sc.ms
      perKey.set(k, e)
      if (sc.tool) (opened.get(sc.tool) ?? opened.set(sc.tool, new Set()).get(sc.tool)!).add(id)
    })
    for (const [k, e] of perKey) {
      const a = get(k)
      a.reached.add(id)
      if (e.known) a.ms.push(e.ms)
      a.pos.push(e.pos)
      if (w.backFrom.has(k)) a.back++
      if (w.greyOn.has(k)) a.grey++
      if (w.tallOn.has(k)) a.tall++
    }
    if (w.lastKey && !w.endedDone) get(w.lastKey).left++
    for (const a of w.actions) {
      if (a.startsWith("done:")) {
        const t = a.slice(5)
        ;(finished.get(t) ?? finished.set(t, new Set()).get(t)!).add(id)
      }
    }
  }
  const row = (tool: string, place: string): ScreenRow => {
    const a = acc.get(keyOf(tool, place))
    return {
      place,
      name: screenName(place),
      reached: a?.reached.size ?? 0,
      left: a?.left ?? 0,
      medianMs: a ? median(a.ms) : null,
      back: a?.back ?? 0,
      grey: a?.grey ?? 0,
      tall: a?.tall ?? 0,
    }
  }

  const start = START_SCREENS.map(([place]) => row("", place))
  const allWalks = [...walks.values()]
  const ladder: Count[] = [
    { name: "Opened a tool", n: allWalks.filter((w) => w.screens.some((s) => s.tool)).length },
    { name: "Finished a tool", n: allWalks.filter((w) => w.actions.some((a) => a.startsWith("done:"))).length },
    { name: "Saved answers", n: allWalks.filter((w) => saved(w.actions)).length },
    { name: "Made an account", n: allWalks.filter((w) => w.actions.includes("save:signup")).length },
    { name: "Applied for coaching", n: allWalks.filter((w) => w.actions.includes("coach:sent")).length },
  ]

  const toolIds = [...new Set([...acc.keys()].map((k) => k.split("|")[0]!).filter(Boolean))]
  const tools: ToolRow[] = toolIds
    .map((tool) => {
      const places = [...acc.entries()]
        .filter(([k]) => k.startsWith(tool + "|"))
        .map(([k, a]) => ({ place: k.slice(tool.length + 1), pos: median(a.pos) ?? 0, n: a.reached.size }))
        .sort((x, y) => x.pos - y.pos || y.n - x.n)
      return {
        tool,
        name: toolName(tool),
        opened: opened.get(tool)?.size ?? 0,
        finished: finished.get(tool)?.size ?? 0,
        screens: places.map((p) => row(tool, p.place)),
      }
    })
    .sort((a, b) => b.opened - a.opened)

  // Where they get stuck: screens that lose the most visits, with at least 5 visits seen.
  const stuck = [...acc.keys()]
    .map((k) => {
      const [tool = "", place = ""] = k.split("|")
      return { ...row(tool, place), tool }
    })
    .filter((r) => r.reached >= 5 && r.left > 0)
    .sort((a, b) => b.left - a.left || b.left / b.reached - a.left / a.reached)
    .slice(0, 8)

  // Tags: one row per campaign tag
  const tagMap = new Map<string, TagRow>()
  for (const r of quit) {
    if (!r.src) continue
    const w = walks.get(r.id)!
    const t = tagMap.get(r.src) ?? { tag: r.src, visits: 0, saved: 0, accounts: 0, coach: 0 }
    t.visits++
    if (saved(w.actions)) t.saved++
    if (w.actions.includes("save:signup")) t.accounts++
    if (w.actions.includes("coach:sent")) t.coach++
    tagMap.set(r.src, t)
  }

  const shown = opts.visitsShown ?? 60
  const visits: VisitLine[] = [...quit]
    .sort((a, b) => b.started_at.localeCompare(a.started_at))
    .slice(0, shown)
    .map((r) => {
      const steps = readStepLines(r.steps).sort((a, b) => a.ms - b.ms)
      const w = walks.get(r.id)!
      const path: VisitLine["path"] = []
      let i = 0
      for (const st of steps) {
        if (st.kind === "s") {
          const sc = w.screens[i++]
          path.push({ text: `${screenName(st.place)}${sc && sc.ms !== null ? " " + fmtMs(sc.ms) : ""}`, kind: "screen" })
        } else if (st.kind === "a" && st.what && !st.what.startsWith("save:offered") && st.what !== "sos:shelf") {
          path.push({ text: actionName(st.what), kind: "action" })
        }
      }
      if (w.leftSeen && w.screens.length) path.push({ text: "left here", kind: "end" })
      return {
        id: r.id,
        hour: new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(r.started_at)),
        device: r.device ?? "",
        from: sourceOf(r) + (r.src ? ` · ${r.src}` : ""),
        country: r.country ?? "",
        addiction: r.addiction ?? "",
        path,
      }
    })

  return {
    quitVisits: quit.length,
    siteVisits: site.length,
    byDay: [...days.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, e]) => ({ day, ...e })),
    sources: tally(rows.map(sourceOf)),
    tags: [...tagMap.values()].sort((a, b) => b.visits - a.visits),
    devices: tally(rows.map((r) => r.device ?? "unknown")),
    countries: tally(rows.map((r) => r.country ?? "unknown"), 12),
    addictions: tally(quit.filter((r) => r.addiction).map((r) => r.addiction!)),
    start,
    ladder,
    tools,
    stuck,
    actions: tally(allWalks.flatMap((w) => [...new Set(w.actions)]).filter((a) => a !== "sos:shelf").map(actionName)),
    pages: tally(siteWalks.flatMap((s) => [...new Set(s.filter((x) => x.kind === "p").map((x) => x.place))])),
    visits,
  }
}
