/* eslint-disable no-undef */
/**
 * YOUR STORY: the picture. One mountain, drawn only from what the person entered.
 *
 *  - Nothing entered: the summit ("Free"), flat ground and the warrior standing still.
 *  - First age and age now: a slope from the first time down to today (the habit age is marked only when given).
 *  - A flag on every try he added, with how long it lasted; the longest has a gold flag.
 *  - It walks only when asked to (the overview screens, when something changed). Reduced motion: no walk.
 *
 * Runs inside the quit page (it uses the page's own `heroSvg`); built into the page by scripts/quit/inject-story.mjs.
 * Every label is at least 11px on a 360px phone: the drawing is 340 wide and shown full width, never shrunk.
 * Every label stays whole inside SAFE (also on a short phone, which hides a strip at the top and bottom) and never
 * runs into another label: a label that would stick out is moved back in, one that would hit another is moved up or down.
 */
const NS = "http://www.w3.org/2000/svg"
const REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
const W = 340
const H = 150
const OR = "#ff6b35"
const GREEN = "#4ade80"
const GOLD = "#ffc94d"
const INK = "#e8e8e8"
const MUTED = "#8b93a1"
const LINE = "#2c323c"
const HALO = "#0d1017"
/* the part of the drawing every label must fit in, as [left, top, right, bottom]; a short phone shows y 10 to 138 */
export const SAFE = [4, 14, W - 4, H - 13]
/* a try's length is never written over the mountain */
const SUMMIT = 278

function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag)
  for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k])
  if (parent) parent.append(e)
  return e
}

/** Where a label's box is, as [left, top, right, bottom] (the width is a close guess from the letters). */
function boxOf(x, y, str, o) {
  const size = (o && o.size) || 11.5
  const w = str.length * size * 0.6
  const a = (o && o.anchor) || "middle"
  const left = a === "start" ? x : a === "end" ? x - w : x - w / 2
  return [left - 2, y - size, left + w + 2, y + 3]
}
const hits = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

/** Moves a label so its whole box is inside SAFE. Returns the new [x, y]. */
export function fitInside(x, y, str, o) {
  const b = boxOf(x, y, str, o)
  let dx = 0
  let dy = 0
  if (b[0] < SAFE[0]) dx = SAFE[0] - b[0]
  else if (b[2] > SAFE[2]) dx = SAFE[2] - b[2]
  if (b[1] < SAFE[1]) dy = SAFE[1] - b[1]
  else if (b[3] > SAFE[3]) dy = SAFE[3] - b[3]
  return [x + dx, y + dy]
}

function label(parent, x, y, str, o) {
  o = o || {}
  const e = el("text", { x, y, "text-anchor": o.anchor || "middle", fill: o.color || "#c9ced6", "font-size": o.size || 11.5, "font-weight": o.weight || 600, "font-family": "Inter,system-ui,sans-serif", stroke: HALO, "stroke-width": 3, "stroke-linejoin": "round", "paint-order": "stroke" }, parent)
  e.textContent = str
  if (o.at != null) e.dataset.at = o.at
  return e
}

function hero(parent, size, level) {
  const g = el("g", { class: "sp-hero" }, parent)
  g.dataset.level = String(level || 1)
  const svg = typeof heroSvg === "function" ? heroSvg(level || 1, "sp-") : ""
  g.innerHTML = svg.replace("<svg ", '<svg x="' + -size * 0.42 + '" y="' + -size * 1.2 + '" width="' + size + '" height="' + (size * 68) / 56 + '" color="' + INK + '" ')
  return g
}

function flag(parent, x, y, color, at, big) {
  const g = el("g", {}, el("g", { transform: "translate(" + x + "," + y + ")" }, parent))
  g.dataset.at = at
  g.dataset.pop = "1"
  const s = big ? 1.25 : 1
  el("path", { d: "M0 0V" + -18 * s, stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, g)
  el("path", { d: "M0 " + -18 * s + "h" + 11 * s + "l" + -3 * s + " " + 4 * s + " " + 3 * s + " " + 4 * s + "H0z", fill: color }, g)
}

/** A smooth line through the points (Catmull-Rom as cubic curves). */
function smooth(pts) {
  let d = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1)
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += "C" + c1[0].toFixed(1) + " " + c1[1].toFixed(1) + " " + c2[0].toFixed(1) + " " + c2[1].toFixed(1) + " " + p2[0].toFixed(1) + " " + p2[1].toFixed(1)
  }
  return d
}

/** 0 to 1: a year and a half is the full height of a peak. */
const peakShare = (days) => Math.log(1 + days) / Math.log(1 + 540)

/**
 * The numbers behind the picture. `inp`: { first, habit, now, tries: [{ age, days, label }] } (ages and days may be null).
 * A try without a length is not drawn. A try without an age is spread after the habit, in the order added.
 */
export function pictureModel(inp) {
  const { first, habit, now } = inp
  const hasAges = now != null && first != null && now > first
  const tHabit = hasAges && habit != null && habit >= first && habit <= now ? (habit - first) / (now - first) : 0.32
  const list = (inp.tries || []).filter((x) => x && x.days != null)
  const noAge = list.filter((x) => !(hasAges && x.age != null)).length
  let k = 0
  const tries = list.map((x) => {
    const t = hasAges && x.age != null ? Math.max(0.04, Math.min(0.94, (x.age - first) / (now - first))) : tHabit + ((1 - tHabit) * (k++ + 0.75)) / (noAge + 0.55)
    return { t, days: x.days, label: x.label || "" }
  })
  tries.sort((a, b) => a.t - b.t)
  for (let i = 1; i < tries.length; i++) if (tries[i].t - tries[i - 1].t < 0.11) tries[i].t = Math.min(0.96, tries[i - 1].t + 0.11)
  const longest = Math.max(-1, ...tries.map((x) => x.days))
  tries.forEach((x) => {
    x.best = tries.length > 1 && x.days === longest
  })
  return { hasAges, first, habit: habit != null ? habit : null, now, tHabit, tries }
}

function scene(svg, m) {
  const taken = [] /* the boxes of the labels already drawn, so no two run into each other */
  /* a fixed label: kept inside SAFE; when it would hit one already drawn, tried a little lower, then higher */
  const say = (x, y, str, o) => {
    let [fx, fy] = fitInside(x, y, str, o)
    for (const dy of [0, 15, -15, 30, -30]) {
      const [tx, ty] = fitInside(x, y + dy, str, o)
      if (!taken.some((t) => hits(t, boxOf(tx, ty, str, o)))) {
        ;[fx, fy] = [tx, ty]
        break
      }
    }
    taken.push(boxOf(fx, fy, str, o))
    return label(svg, fx, fy, str, o)
  }
  /* a try's length: above its flag, then higher, then beside it; left out when no place is free (the list under the picture has it) */
  const sayFree = (x, y, str, o) => {
    for (const [dx, dy, anchor] of [[16, -9, "start"], [-4, -9, "end"], [2, -26, "middle"], [16, 8, "start"], [-4, 8, "end"], [2, 22, "middle"]]) {
      const opts = Object.assign({}, o, { anchor })
      const box = boxOf(x + dx, y + dy, str, opts)
      if (box[0] < SAFE[0] || box[1] < SAFE[1] || box[2] > SUMMIT || box[3] > SAFE[3] || taken.some((t) => hits(t, box))) continue
      taken.push(box)
      return label(svg, x + dx, y + dy, str, opts)
    }
    return null
  }
  const defs = el("defs", {}, svg)
  const grad = el("linearGradient", { id: "spv-sky", x1: 0, y1: 0, x2: 0, y2: 1 }, defs)
  el("stop", { offset: 0, "stop-color": "#0b0e16" }, grad)
  el("stop", { offset: 1, "stop-color": "#1b1a22" }, grad)
  el("rect", { x: 0, y: 0, width: W, height: H, fill: "url(#spv-sky)" }, svg)
  /* a few faint stars, always in the same places */
  for (const [sx, sy, r] of [[52, 18, 0.9], [96, 30, 0.7], [138, 16, 1], [181, 34, 0.7], [214, 20, 0.9], [252, 42, 0.7], [236, 12, 0.6], [160, 48, 0.6], [330, 70, 0.7]]) el("circle", { cx: sx, cy: sy, r, fill: "#cfd6e2", opacity: 0.35 }, svg)
  /* the summit on the right: free (a lit face and a shaded face, snow on top) */
  const top = 34
  el("path", { d: "M268 " + H + "L312 " + top + "l40 " + (H - top) + "z", fill: "#1f2633" }, svg)
  el("path", { d: "M312 " + top + "l40 " + (H - top) + "h-30z", fill: "#181d27" }, svg)
  el("path", { d: "M303 " + (top + 34) + "l9-34 9 34-5-4-4 6-4-6z", fill: "#cfd6e2", opacity: 0.55 }, svg)
  /* the way still ahead: a dashed trail from today up to the top */
  const trail = el("path", { d: "M270 112C290 106 300 84 310 " + (top + 6), fill: "none", stroke: GOLD, "stroke-width": 1.6, "stroke-dasharray": "2 5", "stroke-linecap": "round", opacity: 0.55 }, svg)
  trail.dataset.at = 3800
  flag(svg, 312, top + 2, GOLD, 4300)
  say(306, top - 7, "Free", { color: GOLD, anchor: "end", at: 4300 })
  const x0 = 14
  const x1 = 268
  const X = (t) => x0 + t * (x1 - x0)
  const yTop = 50
  const yHab = 84
  const yNow = 112
  /* nothing entered that gives a slope: flat ground, and the warrior standing at its foot */
  if (!m.hasAges && !m.tries.length) {
    el("path", { d: "M0 " + yNow + "H" + x1 + "L268 " + H + "H0z", fill: "#161b25" }, svg)
    el("path", { d: "M0 " + yNow + "H" + x1, stroke: LINE, "stroke-width": 2 }, svg)
    say(135, 66, "Your answers draw your path here", { color: MUTED, size: 12, weight: 500 })
    const path = el("path", { d: "M200 " + yNow + "H252", fill: "none", stroke: "none" }, svg)
    return { path, heroSize: 30, still: true }
  }
  /* tries but no ages: flat ground with a flag per try (nobody said how it grew) */
  const flat = !m.hasAges
  const yFlat = 100
  const even = m.tHabit < 0.1 /* hooked from the start: the valley goes down evenly, no cliff at the first age */
  const depth = flat ? () => yFlat : even ? (t) => yTop + (yNow - yTop) * Math.pow(t, 0.85) : (t) => (t <= m.tHabit ? yTop + (yHab - yTop) * Math.pow(t / Math.max(m.tHabit, 0.01), 0.9) : yHab + ((yNow - yHab) * (t - m.tHabit)) / (1 - m.tHabit))
  const at = (x) => depth(Math.max(0, Math.min(1, (x - x0) / (x1 - x0))))
  const pts = flat ? [[0, yFlat], [X(0), yFlat]] : [[0, yTop - 8], [X(0), yTop]]
  /* every try is a climb out of the valley: a hill at its age, as high as it lasted. Each hill has its own slot, so two
     tries close in age sit side by side (never on top of each other), and the last one still ends before today. */
  const lo = X(0) + 8
  const hi = X(1) - 12
  const gap = 4
  const hws = m.tries.map((tr) => 9 + peakShare(tr.days) * 15)
  const need = hws.reduce((a, b) => a + 2 * b, 0) + gap * Math.max(0, hws.length - 1)
  const room = hi - lo
  if (need > room) {
    const k = (room - gap * (hws.length - 1)) / (need - gap * (hws.length - 1))
    for (let i = 0; i < hws.length; i++) hws[i] *= k
  }
  const cx = m.tries.map((tr, i) => Math.max(lo + hws[i], Math.min(hi - hws[i], X(tr.t))))
  for (let i = 1; i < cx.length; i++) cx[i] = Math.max(cx[i], cx[i - 1] + hws[i - 1] + gap + hws[i])
  for (let i = cx.length - 1; i >= 0; i--) cx[i] = Math.min(cx[i], i === cx.length - 1 ? hi - hws[i] : cx[i + 1] - hws[i + 1] - gap - hws[i])
  m.tries.forEach((tr, i) => {
    const x = cx[i]
    const w = hws[i]
    const top = Math.max(38, at(x) - (12 + peakShare(tr.days) * 50) * Math.min(1, w / 9))
    pts.push([x - w, at(x - w)], [x, top], [x + w, at(x + w)])
    tr.peak = [x, top]
    tr.small = w < 7 /* many tries: a hill too thin for its own flag shows without one (the list under the picture has it) */
  })
  /* the valley floor between the hills, so the line follows the habit growing (and passes through the habit dot) */
  for (let x = X(0) + 12; x < X(1) - 4; x += 12) if (!cx.some((c, i) => Math.abs(x - c) < hws[i] + 10)) pts.push([x, at(x)])
  if (!flat && m.habit != null && !cx.some((c, i) => Math.abs(X(m.tHabit) - c) < hws[i] + 2)) pts.push([X(m.tHabit), depth(m.tHabit)])
  pts.sort((a, b) => a[0] - b[0])
  pts.push([X(1), flat ? yFlat : yNow])
  const d = smooth(pts)
  el("path", { d: d + "L" + X(1) + " " + H + "L0 " + H + "z", fill: "#161b25" }, svg)
  const path = el("path", { d, fill: "none", stroke: OR, "stroke-width": 3, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg)
  path.dataset.draw = "0-3600"
  const word = (which) => {
    const age = which === "first" ? m.first : which === "habit" ? m.habit : m.now
    const name = which === "first" ? "First time" : which === "habit" ? "Habit" : "Today"
    return name + (age != null && m.hasAges ? " \u00b7 " + age : "")
  }
  /* a dot on the line where each age is */
  const dot = (x, y, at) => {
    const c = el("circle", { cx: x, cy: y, r: 3.6, fill: OR, stroke: HALO, "stroke-width": 1.5 }, svg)
    c.dataset.at = at
  }
  if (!flat) {
    dot(X(0), yTop, 200)
    if (m.habit != null && m.habit !== m.first) dot(X(m.tHabit), depth(m.tHabit), 1300)
    /* a hill can sit where the habit dot would be; the dot then marks the valley floor under it, which is still true */
  }
  /* the age labels first, so they keep their places */
  if (!flat) {
    say(X(0) + 4, yTop - 12, word("first"), { anchor: "start", at: 200 })
    if (m.habit != null) say(X(m.tHabit), depth(m.tHabit) + 20, word("habit"), { at: 1300 })
  }
  say(X(1) - 4, (flat ? yFlat : yNow) + 20, word("now"), { anchor: "end", at: 3600 })
  /* the flags take their places first, so no try's length is written over another try's flag */
  const shown = m.tries.filter((tr) => !tr.small || tr.best)
  shown.forEach((tr) => taken.push([tr.peak[0] - 2, tr.peak[1] - (tr.best ? 23 : 18), tr.peak[0] + (tr.best ? 14 : 11), tr.peak[1]]))
  const when = (tr) => 700 + (2900 * (tr.peak[0] - x0)) / (x1 - x0)
  shown.forEach((tr) => flag(svg, tr.peak[0], tr.peak[1], tr.best ? GOLD : GREEN, when(tr), tr.best))
  /* the longest try is labelled first, so it always gets a place */
  ;[...shown].sort((a, b) => b.best - a.best).forEach((tr) => {
    if (tr.label) sayFree(tr.peak[0], tr.peak[1], tr.label, { color: tr.best ? GOLD : GREEN, size: 11, at: when(tr) + 150 })
  })
  return { path, heroSize: 30 }
}

/**
 * Draw it. `opts`: animate (the warrior walks the path), level (the warrior's level), replay (a "Play again" button).
 * Returns the box to put on the screen.
 */
export function drawPicture(inp, opts) {
  opts = opts || {}
  const m = pictureModel(inp)
  const box = document.createElement("div")
  box.className = "sp-box"
  /* a short phone gets the picture without its empty strip of ground; the letters keep their size */
  const short = window.innerHeight < 620
  const svg = el("svg", { viewBox: short ? "0 10 " + W + " " + (H - 22) : "0 0 " + W + " " + H, role: "img", "aria-label": "Your story as a picture" }, box)
  const r = scene(svg, m)
  const h = r.path && r.heroSize ? hero(svg, r.heroSize, opts.level) : null
  const animate = opts.animate !== false && !REDUCED && !r.still
  const items = [...svg.querySelectorAll("[data-at],[data-draw]")]
  const place = (t) => {
    if (!r.path || !h) return
    const len = r.path.getTotalLength()
    const p = r.path.getPointAtLength(len * t)
    const p2 = r.path.getPointAtLength(Math.min(len, len * t + 1))
    const face = t >= 0.999 ? 1 : p2.x >= p.x ? 1 : -1
    h.setAttribute("transform", "translate(" + p.x.toFixed(1) + "," + p.y.toFixed(1) + ") scale(" + face + ",1)")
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
          const k = Math.max(0, Math.min(1, (ms - a) / (z - a)))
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
      place(Math.max(0, Math.min(1, ms / 3600)))
      if (ms < 4600) requestAnimationFrame(tick)
      else final()
    }
    requestAnimationFrame(tick)
  }
  if (opts.replay && !r.still) {
    const again = document.createElement("button")
    again.type = "button"
    again.className = "sp-replay"
    again.textContent = "↻ Play again"
    again.onclick = play
    box.append(again)
  }
  requestAnimationFrame(() => (opts.animate === false ? final() : play()))
  return box
}
