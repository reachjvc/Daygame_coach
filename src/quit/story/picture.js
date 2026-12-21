/* eslint-disable no-undef */
/**
 * YOUR STORY: the picture. One straight line of his life, from "Born" on the left to "Today" on the right, drawn only
 * from what he entered (his ask, 21 Dec: "a simpler time line ... start from 'you were born' ... each thing that
 * happened be dots on that line, with some callout").
 *
 *  - Under the line: a few ages (0, 10, 20, 30 ...) so the distance reads at a glance; "Born", "Started", "Habit" and
 *    "Today" with their ages, each pointing to its dot.
 *  - The line turns orange from the age he started.
 *  - Over the line: a green dot for every try at the age he was then, a green stretch as long as it lasted, and a
 *    callout ("At 30 · 67 days") on a short stick. The longest try is gold. A try with no age is not drawn (no guessing).
 *  - After today: a dashed way on to a gold "Free" flag, and the warrior standing at its start.
 *  - It walks only when asked to (the overview screens, when something changed). Reduced motion: no walk.
 *
 * Runs inside the quit page (it uses the page's own `heroSvg`); built into the page by scripts/quit/inject-story.mjs.
 * Every label is at least 11px on a 360px phone: the drawing is 340 wide and shown full width, never shrunk.
 * Every label stays whole inside SAFE and never runs into another label: callouts in a row are pushed sideways to make
 * room, a second row is used when one is full, and a callout with no room left is not written (its dot still is; the
 * list under the picture has it). The longest try's callout always gets a place.
 */
const NS = "http://www.w3.org/2000/svg"
const REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
const W = 340
const H = 126
const OR = "#ff6b35"
const GREEN = "#4ade80"
const GOLD = "#ffc94d"
const INK = "#e8e8e8"
const MUTED = "#8b93a1"
const LINE = "#3a414c"
const HALO = "#0d1017"
/* the part of the drawing every label must fit in, as [left, top, right, bottom] */
export const SAFE = [4, 8, W - 4, H - 6]

/* where things sit */
const X0 = 20 /* born */
const XNOW = 262 /* today */
const XHERO = 288 /* the warrior, just after today */
const XFREE = 322 /* the Free flag */
const YL = 74 /* the line */
const ROW_A = 46 /* tries: the row of callouts next to the line */
const ROW_B = 26 /* tries: the second row, higher up */
const Y_TICK = 89 /* the small ages under the line */
const ROW_D = 112 /* Born, Started, Habit, Today */
const TRY_RIGHT = 274 /* callouts of tries stay left of the warrior */
const SIZE = 11.5

function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag)
  for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k])
  if (parent) parent.append(e)
  return e
}

/** How wide a label is (a close guess from the letters). */
const widthOf = (str, size) => str.length * (size || SIZE) * 0.6

function label(parent, x, y, str, o) {
  o = o || {}
  const e = el("text", { x, y, "text-anchor": o.anchor || "middle", fill: o.color || "#c9ced6", "font-size": o.size || SIZE, "font-weight": o.weight || 600, "font-family": "Inter,system-ui,sans-serif", stroke: HALO, "stroke-width": 3, "stroke-linejoin": "round", "paint-order": "stroke" }, parent)
  e.textContent = str
  if (o.at != null) e.dataset.at = o.at
  return e
}

/**
 * Puts labels on one row without overlap. `items`: [{ x (where it wants its middle), w, keep }], in order left to
 * right. Each is pushed sideways as little as needed, inside [lo, hi]. When they do not all fit, the one with the
 * lowest `keep` is left out and the rest tried again. Returns the middles, or null for a label left out.
 */
export function spread(items, lo, hi, gap) {
  gap = gap == null ? 6 : gap
  const on = items.map(() => true)
  for (;;) {
    const idx = items.map((_, i) => i).filter((i) => on[i])
    const need = idx.reduce((a, i) => a + items[i].w, 0) + gap * Math.max(0, idx.length - 1)
    if (need <= hi - lo || !idx.length) {
      const left = idx.map((i) => items[i].x - items[i].w / 2)
      for (let k = 0; k < idx.length; k++) left[k] = Math.max(left[k], k ? left[k - 1] + items[idx[k - 1]].w + gap : lo)
      for (let k = idx.length - 1; k >= 0; k--) left[k] = Math.min(left[k], k < idx.length - 1 ? left[k + 1] - gap - items[idx[k]].w : hi - items[idx[k]].w)
      const out = items.map(() => null)
      idx.forEach((i, k) => (out[i] = left[k] + items[i].w / 2))
      return out
    }
    let drop = idx[0]
    for (const i of idx) if (items[i].keep < items[drop].keep) drop = i
    on[drop] = false
  }
}

/**
 * The numbers behind the picture. `inp`: { first, habit, now, tries: [{ age, days, label }] } (ages and days may be null).
 * The line runs from 0 to `end`: his age now, or (when he left it out) the highest age he gave. `ages` is false when
 * he gave no age at all. Only tries with an age are in `tries`.
 */
export function timelineModel(inp) {
  const known = [inp.first, inp.habit, inp.now, ...(inp.tries || []).map((t) => t && t.age)].filter((a) => a != null)
  const end = inp.now != null ? inp.now : known.length ? Math.max(...known) : null
  const X = (age) => X0 + ((XNOW - X0) * Math.max(0, Math.min(end, age))) / end
  const tries = (inp.tries || [])
    .map((t, i) => ({ i, age: t && t.age, days: t && t.days, label: (t && t.label) || "" }))
    .filter((t) => end != null && t.age != null && t.age <= end)
    .map((t) => ({ ...t, x: X(t.age), x2: X(t.age + (t.days || 0) / 365) }))
    .sort((a, b) => a.age - b.age || a.i - b.i)
  const longest = Math.max(-1, ...tries.map((t) => t.days || 0))
  tries.forEach((t) => (t.best = tries.length > 1 && (t.days || 0) === longest && longest > 0))
  return { ages: end != null, end, now: inp.now, first: inp.first, habit: inp.habit, X, tries }
}

/** The small ages under the line: every 5 years for a short life so far, every 10 after. */
const tickStep = (end) => (end <= 24 ? 5 : 10)

function scene(svg, m) {
  const defs = el("defs", {}, svg)
  const grad = el("linearGradient", { id: "spv-sky", x1: 0, y1: 0, x2: 0, y2: 1 }, defs)
  el("stop", { offset: 0, "stop-color": "#0b0e16" }, grad)
  el("stop", { offset: 1, "stop-color": "#171920" }, grad)
  el("rect", { x: 0, y: 0, width: W, height: H, fill: "url(#spv-sky)" }, svg)

  /* the way on: dashed from today to Free */
  const trail = el("path", { d: "M" + XNOW + " " + YL + "H" + XFREE, stroke: GOLD, "stroke-width": 2, "stroke-dasharray": "2 5", "stroke-linecap": "round", opacity: 0.6 }, svg)
  trail.dataset.at = 3200
  const fl = el("g", {}, el("g", { transform: "translate(" + XFREE + "," + YL + ")" }, svg))
  fl.dataset.at = 3600
  fl.dataset.pop = "1"
  el("path", { d: "M0 0V-22", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, fl)
  el("path", { d: "M0 -22h12l-3 4.5 3 4.5H0z", fill: GOLD }, fl)
  label(svg, SAFE[2], ROW_D, "Free", { color: GOLD, anchor: "end", at: 3600 })

  /* nothing that places anything: a grey line, and a word on what will show here */
  if (!m.ages) {
    el("path", { d: "M" + X0 + " " + YL + "H" + XNOW, stroke: LINE, "stroke-width": 3, "stroke-linecap": "round" }, svg)
    label(svg, X0, ROW_D, "Born", { anchor: "start", color: MUTED })
    label(svg, XNOW, ROW_D, "Today", { anchor: "end", color: MUTED })
    label(svg, (X0 + XNOW) / 2, ROW_A, "Your answers draw your story here", { color: MUTED, size: 12, weight: 500 })
    const path = el("path", { d: "M" + (XHERO - 1) + " " + YL + "H" + XHERO, fill: "none", stroke: "none" }, svg)
    return { path, still: true }
  }

  const X = m.X
  const T = (x) => 400 + (2600 * (x - X0)) / (XNOW - X0) /* when a thing appears while the line draws */

  /* the line: grey before he started, orange after */
  const xStart = m.first != null ? X(m.first) : null
  el("path", { d: "M" + X0 + " " + YL + "H" + XNOW, stroke: LINE, "stroke-width": 3, "stroke-linecap": "round" }, svg)
  if (xStart != null) {
    const used = el("path", { d: "M" + xStart + " " + YL + "H" + XNOW, stroke: OR, "stroke-width": 3.5, "stroke-linecap": "round" }, svg)
    used.dataset.draw = T(xStart) + "-3000"
  }

  /* the small ages under the line, left out where a named age sits */
  const named = [0, m.first, m.habit, m.end].filter((a) => a != null)
  const step = tickStep(m.end)
  for (let a = step; a < m.end; a += step) {
    const x = X(a)
    el("path", { d: "M" + x + " " + (YL + 3) + "v4", stroke: LINE, "stroke-width": 1.2 }, svg)
    if (named.some((n) => Math.abs(X(n) - x) < 14)) continue
    label(svg, x, Y_TICK + 2, String(a), { color: "#6b7380", size: 11, weight: 500 })
  }

  /* under the line: Born, Started, Habit, Today, each on a short stick to its dot */
  const same = m.habit != null && m.habit === m.first
  const marks = [{ x: X0, text: "Born", keep: 3, color: MUTED }]
  if (m.first != null) marks.push({ x: X(m.first), text: (same ? "Started, habit" : "Started") + " \u00b7 " + m.first, keep: 2, color: "#ffb08f", dot: OR })
  if (m.habit != null && !same) marks.push({ x: X(m.habit), text: "Habit \u00b7 " + m.habit, keep: 1, color: "#ffb08f", dot: OR })
  marks.push({ x: XNOW, text: m.now != null ? "Today \u00b7 " + m.now : "Today", keep: 4, color: INK })
  marks.sort((a, b) => a.x - b.x || a.keep - b.keep)
  const mx = spread(marks.map((k) => ({ x: k.x, w: widthOf(k.text) + 2, keep: k.keep })), SAFE[0], SAFE[2] - 34, 8)
  marks.forEach((k, i) => {
    if (k.dot) {
      const c = el("circle", { cx: k.x, cy: YL, r: 4, fill: k.dot, stroke: HALO, "stroke-width": 1.5 }, svg)
      c.dataset.at = T(k.x)
    }
    if (mx[i] == null) return
    const stick = el("path", { d: "M" + k.x + " " + (YL + 5) + "L" + mx[i] + " " + (ROW_D - SIZE - 1), stroke: "#4a515d", "stroke-width": 1 }, svg)
    stick.dataset.at = T(k.x)
    label(svg, mx[i], ROW_D, k.text, { color: k.color, at: T(k.x) })
  })

  /* over the line: each try. Its stretch first (as long as it lasted), then its dot, then its callout */
  m.tries.forEach((t) => {
    const c = t.best ? GOLD : GREEN
    const band = el("path", { d: "M" + t.x + " " + YL + "H" + Math.max(t.x + 3, t.x2), stroke: c, "stroke-width": 6, "stroke-linecap": "round", opacity: 0.9 }, svg)
    band.dataset.at = T(t.x)
    const dot = el("circle", { cx: t.x, cy: YL, r: 4.5, fill: c, stroke: HALO, "stroke-width": 1.5 }, svg)
    dot.dataset.at = T(t.x)
  })
  /* callouts: one row if they fit, else every second one goes up a row; the longest is kept first, then the newest */
  const call = m.tries.map((t, n) => ({ t, text: "At " + t.age + (t.label ? " \u00b7 " + t.label : ""), keep: (t.best ? 1000 : 0) + n }))
  const items = call.map((c) => ({ x: c.t.x, w: widthOf(c.text) + 2, keep: c.keep }))
  const lo = SAFE[0]
  const hi = TRY_RIGHT
  let row = items.map(() => ROW_A)
  let at = spread(items, lo, hi, 8)
  if (at.some((x) => x == null)) {
    const a = []
    const b = []
    call.forEach((_, n) => ((call.length - 1 - n) % 2 ? b : a).push(n)) /* the newest stays next to the line */
    const pa = spread(a.map((n) => items[n]), lo, hi, 8)
    const pb = spread(b.map((n) => items[n]), lo, hi, 8)
    at = items.map(() => null)
    row = items.map(() => ROW_A)
    a.forEach((n, k) => (at[n] = pa[k]))
    b.forEach((n, k) => {
      at[n] = pb[k]
      row[n] = ROW_B
    })
    /* the longest try always has its callout: if it lost its place, it takes the place of a neighbour in its row */
    const best = call.findIndex((c) => c.t.best)
    if (best >= 0 && at[best] == null) {
      const mine = a.includes(best) ? a : b
      const p = spread(mine.map((n) => ({ ...items[n], keep: n === best ? 1e6 : items[n].keep })), lo, hi, 8)
      mine.forEach((n, k) => (at[n] = p[k]))
    }
  }
  call.forEach((c, n) => {
    if (at[n] == null) return
    const y = row[n]
    const color = c.t.best ? GOLD : GREEN
    const stick = el("path", { d: "M" + c.t.x + " " + (YL - 5) + "L" + at[n] + " " + (y + 4), stroke: color, "stroke-width": 1, opacity: 0.55 }, svg)
    stick.dataset.at = T(c.t.x) + 100
    label(svg, at[n], y, c.text, { color, at: T(c.t.x) + 100 })
  })

  /* the warrior walks the line from born to today, then stands just after it */
  const path = el("path", { d: "M" + X0 + " " + YL + "H" + XHERO, fill: "none", stroke: "none" }, svg)
  return { path, still: false }
}

function hero(parent, size, level) {
  const g = el("g", { class: "sp-hero" }, parent)
  g.dataset.level = String(level || 1)
  const svg = typeof heroSvg === "function" ? heroSvg(level || 1, "sp-") : ""
  g.innerHTML = svg.replace("<svg ", '<svg x="' + -size * 0.42 + '" y="' + -size * 1.2 + '" width="' + size + '" height="' + (size * 68) / 56 + '" color="' + INK + '" ')
  return g
}

/**
 * Draw it. `opts`: animate (the warrior walks the line), level (the warrior's level), replay (a "Play again" button).
 * Returns the box to put on the screen.
 */
export function drawPicture(inp, opts) {
  opts = opts || {}
  const m = timelineModel(inp)
  const box = document.createElement("div")
  box.className = "sp-box"
  const svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Your story as a line, from when you were born to today" }, box)
  const r = scene(svg, m)
  const h = hero(svg, 28, opts.level)
  const animate = opts.animate !== false && !REDUCED && !r.still
  const items = [...svg.querySelectorAll("[data-at],[data-draw]")]
  const place = (t) => {
    const len = r.path.getTotalLength ? r.path.getTotalLength() : 0
    const p = len ? r.path.getPointAtLength(len * t) : { x: XHERO, y: YL }
    h.setAttribute("transform", "translate(" + p.x.toFixed(1) + "," + p.y.toFixed(1) + ")")
  }
  const final = () => {
    items.forEach((x) => {
      x.style.opacity = ""
      x.style.transform = ""
      if (x.dataset.draw) {
        x.style.strokeDasharray = ""
        x.style.strokeDashoffset = ""
      }
    })
    place(1)
    box.classList.remove("sp-walk")
  }
  let run = 0 /* a new play stops the one still running */
  const play = () => {
    const mine = ++run
    if (!animate) return final()
    const t0 = performance.now()
    items.forEach((x) => {
      if (x.dataset.draw) {
        const len = x.getTotalLength ? x.getTotalLength() : 0
        x.style.strokeDasharray = len + " " + len
        x.style.strokeDashoffset = len
      }
      if (x.dataset.at) x.style.opacity = "0"
    })
    box.classList.add("sp-walk")
    const tick = (now) => {
      if (mine !== run) return
      if (!box.isConnected) return
      const ms = now - t0
      items.forEach((x) => {
        if (x.dataset.draw) {
          const [a, z] = x.dataset.draw.split("-").map(Number)
          const k = Math.max(0, Math.min(1, (ms - a) / Math.max(1, z - a)))
          const len = parseFloat(x.style.strokeDasharray) || 0
          x.style.strokeDashoffset = String(len * (1 - k))
        }
        if (x.dataset.at) {
          const k = Math.max(0, Math.min(1, (ms - +x.dataset.at) / 260))
          x.style.opacity = String(k)
          if (x.dataset.pop) {
            x.style.transformBox = "fill-box"
            x.style.transformOrigin = "50% 100%"
            x.style.transform = "scale(" + (0.6 + 0.4 * k) + ")"
          }
        }
      })
      place(Math.max(0, Math.min(1, ms / 3200)))
      if (ms < 4000) requestAnimationFrame(tick)
      else final()
    }
    requestAnimationFrame(tick)
  }
  if (opts.replay && !r.still) {
    const again = document.createElement("button")
    again.type = "button"
    again.className = "sp-replay"
    again.textContent = "↻"
    again.setAttribute("aria-label", "Play again")
    again.onclick = play
    box.append(again)
  }
  place(animate ? 0 : 1)
  requestAnimationFrame(() => (opts.animate === false ? final() : play()))
  return box
}
