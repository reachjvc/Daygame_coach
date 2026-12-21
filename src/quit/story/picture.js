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

function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag)
  for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k])
  if (parent) parent.append(e)
  return e
}

/** Where a label's box is, as [left, top, right, bottom] (the width is a close guess from the letters). */
function boxOf(x, y, str, o) {
  const size = (o && o.size) || 11.5
  const w = str.length * size * 0.58
  const a = (o && o.anchor) || "middle"
  const left = a === "start" ? x : a === "end" ? x - w : x - w / 2
  return [left - 2, y - size, left + w + 2, y + 3]
}
const hits = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

function label(parent, x, y, str, o) {
  o = o || {}
  const e = el("text", { x, y, "text-anchor": o.anchor || "middle", fill: o.color || "#c9ced6", "font-size": o.size || 11.5, "font-weight": o.weight || 600, "font-family": "Inter,system-ui,sans-serif" }, parent)
  e.textContent = str
  if (o.at != null) e.dataset.at = o.at
  return e
}

function hero(parent, size, level) {
  const g = el("g", { class: "sp-hero" }, parent)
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
  const say = (x, y, str, o) => {
    taken.push(boxOf(x, y, str, o))
    return label(svg, x, y, str, o)
  }
  /* a try's length: above its flag, then higher, then beside it; left out when no place is free (the list under the picture has it) */
  const sayFree = (x, y, str, o) => {
    for (const [dx, dy, anchor] of [[2, -24, "middle"], [2, -37, "middle"], [14, -2, "start"]]) {
      const opts = Object.assign({}, o, { anchor })
      const box = boxOf(x + dx, y + dy, str, opts)
      if (y + dy < 12 || y + dy > H - 6 || box[0] < 2 || box[2] > W - 2 || taken.some((t) => hits(t, box))) continue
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
  /* the summit on the right: free */
  el("path", { d: "M268 " + H + "L312 28l40 " + (H - 28) + "z", fill: "#1f2633" }, svg)
  el("path", { d: "M303 62l9-34 9 34-5-4-4 6-4-6z", fill: "#cfd6e2", opacity: 0.55 }, svg)
  flag(svg, 312, 30, GOLD, 4300)
  say(306, 21, "Free", { color: GOLD, anchor: "end", at: 4300 })
  const x0 = 14
  const x1 = 268
  const X = (t) => x0 + t * (x1 - x0)
  const yTop = 40
  const yHab = 78
  const yNow = 110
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
  const depth = flat ? () => yFlat : (t) => (t <= m.tHabit ? yTop + (yHab - yTop) * Math.pow(t / Math.max(m.tHabit, 0.01), 0.9) : yHab + ((yNow - yHab) * (t - m.tHabit)) / (1 - m.tHabit))
  const pts = flat ? [[0, yFlat], [X(0), yFlat]] : [[0, yTop - 8], [X(0), yTop]]
  m.tries.forEach((tr) => {
    const x = X(tr.t)
    const y = depth(tr.t)
    const h = peakShare(tr.days) * 56
    const w = 10 + peakShare(tr.days) * 26
    pts.push([x - 3, y], [x + w * 0.55, y - h], [x + w, depth(tr.t + 0.02) + 2])
    tr.peak = [x + w * 0.55, y - h]
  })
  pts.push([X(1), flat ? yFlat : yNow])
  const d = smooth(pts)
  el("path", { d: d + "L" + X(1) + " " + H + "L0 " + H + "z", fill: "#161b25" }, svg)
  const path = el("path", { d, fill: "none", stroke: OR, "stroke-width": 3, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg)
  path.dataset.draw = "0-3600"
  const word = (which) => {
    const age = which === "first" ? m.first : which === "habit" ? m.habit : m.now
    return (which === "first" ? "First time" : which === "habit" ? "Habit" : "Today") + (age != null && m.hasAges ? " \u00b7 " + age : "")
  }
  /* the age labels first, so they keep their places */
  if (!flat) {
    say(X(0) + 4, yTop - 12, word("first"), { anchor: "start", at: 200 })
    if (m.habit != null) say(X(m.tHabit), depth(m.tHabit) + 20, word("habit"), { at: 1300 })
  }
  say(X(1) - 4, (flat ? yFlat : yNow) + 20, word("now"), { anchor: "end", at: 3600 })
  m.tries.forEach((tr) => {
    const at = 700 + (2900 * (tr.peak[0] - x0)) / (x1 - x0)
    flag(svg, tr.peak[0], tr.peak[1], tr.best ? GOLD : GREEN, at, tr.best)
    if (tr.label) sayFree(tr.peak[0], tr.peak[1], tr.label, { color: tr.best ? GOLD : GREEN, size: 11, at: at + 150 })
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
