/* eslint-disable no-undef */
/**
 * YOUR STORY: the picture, "the hills" (his pick of three looks, 22 Dec). His note on round 5 (21 Dec): "Today is
 * still hidden. Somehow we need to have born on there, without it taking up much space ... a visual representation of
 * the addiction journey".
 *
 * His journey as ground to walk: Born up on the left, down into the valley when he started. Each try is a hill he
 * climbed (taller the longer it lasted) and fell back from; the fall is named by what pulled him back. Today the warrior
 * stands in the valley; ahead is the big mountain with the gold Free flag on top. Tries are spaced evenly (not by age),
 * so they never crowd; the age sits under each.
 *
 * `opts.h` is the drawing's height in its own units (it is 340 wide), set by the slot (page.js); everything is laid out
 * to that height. `opts.focus` is a try shown in orange (a try's own screens). Runs inside the quit page (`heroSvg`).
 */
const NS = "http://www.w3.org/2000/svg"
const REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
const W = 340
const H0 = 126
const OR = "#ff6b35"
const GREEN = "#4ade80"
const GOLD = "#ffc94d"
const INK = "#e8e8e8"
const MUTED = "#8b93a1"
const HALO = "#0d1017"
export const SAFE = [4, 6, W - 4, H0 - 4]

function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag)
  for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k])
  if (parent) parent.append(e)
  return e
}
const widthOf = (str, size) => str.length * (size || 11.5) * 0.6
function label(parent, x, y, str, o) {
  o = o || {}
  const e = el("text", { x, y, "text-anchor": o.anchor || "middle", fill: o.color || "#c9ced6", "font-size": o.size || 11.5, "font-weight": o.weight || 600, "font-family": "Inter,system-ui,sans-serif", stroke: HALO, "stroke-width": 3, "stroke-linejoin": "round", "paint-order": "stroke" }, parent)
  e.textContent = str
  if (o.at != null) e.dataset.at = o.at
  return e
}

/** The numbers behind the picture: his ages, and the tries that have an age, in age order, the longest marked. */
export function timelineModel(inp) {
  const known = [inp.first, inp.habit, inp.now, ...(inp.tries || []).map((t) => t && t.age)].filter((a) => a != null)
  const end = inp.now != null ? inp.now : known.length ? Math.max(...known) : null
  const tries = (inp.tries || [])
    .map((t, i) => ({ i, age: t && t.age, days: t && t.days, label: (t && t.label) || "", end: (t && t.end) || "" }))
    .filter((t) => end != null && t.age != null && t.age <= end)
    .sort((a, b) => a.age - b.age || a.i - b.i)
  const longest = Math.max(-1, ...tries.map((t) => t.days || 0))
  tries.forEach((t) => (t.best = tries.length > 1 && (t.days || 0) === longest && longest > 0))
  return { ages: end != null, end, now: inp.now, first: inp.first, habit: inp.habit, tries }
}

const tryColor = (m, t) => (m.focus === t.i ? OR : t.best ? GOLD : GREEN)
const dim = (m, t) => (m.focus != null && m.focus !== t.i ? 0.45 : 1)

function sky(svg, H) {
  const defs = el("defs", {}, svg)
  const grad = el("linearGradient", { id: "spv-sky", x1: 0, y1: 0, x2: 0, y2: 1 }, defs)
  el("stop", { offset: 0, "stop-color": "#0b0e16" }, grad)
  el("stop", { offset: 1, "stop-color": "#171920" }, grad)
  el("rect", { x: 0, y: 0, width: W, height: H, fill: "url(#spv-sky)" }, svg)
}
function flag(parent, x, y, size, at) {
  const g = el("g", { transform: "translate(" + x + "," + y + ")" }, parent)
  const f = el("g", {}, g)
  if (at != null) {
    f.dataset.at = at
    f.dataset.pop = "1"
  }
  el("path", { d: "M0 0V" + -size, stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, f)
  el("path", { d: "M0 " + -size + "h" + size * 0.55 + "l" + -size * 0.14 + " " + size * 0.2 + " " + size * 0.14 + " " + size * 0.2 + "H0z", fill: GOLD }, f)
  return f
}
function badge(parent, x, y, n, color, op, at) {
  const g = el("g", { opacity: op }, parent)
  if (at != null) g.dataset.at = at
  el("circle", { cx: x, cy: y, r: 8, fill: color, stroke: HALO, "stroke-width": 1.5 }, g)
  const t = el("text", { x, y: y + 4, "text-anchor": "middle", fill: "#111", "font-size": 11, "font-weight": 800, "font-family": "Inter,system-ui,sans-serif" }, g)
  t.textContent = String(n)
  return g
}
const T = (k) => 300 + 2700 * k /* when a thing appears while the picture draws: k from 0 (left) to 1 (today) */

/* ---------- the hills: each try a climb and a fall, Free the mountain ahead ---------- */
function hillsScene(svg, m, H) {
  const YV = Math.round(H >= 140 ? H * 0.68 : H * 0.76) /* the valley: using */
  const YB = Math.round(H * 0.36) /* born: up on the left */
  const TOPMIN = Math.round(H * 0.5)
  const TOPMAX = Math.max(Math.round(H * 0.2), H >= 150 ? 40 : 26)
  const XB = 10
  const XS = 44 /* started: down into the valley */
  const XNOW = 262
  const XPEAK = 316
  const YPEAK = Math.round(H * 0.42) /* Free: a peak ahead, below the replay button */
  const ground = "#232833"
  const n = m.tries.length
  const longest = Math.max(1, ...m.tries.map((t) => t.days || 1))
  const span = (XNOW - 34 - (XS + 10)) / Math.max(1, n)
  const hillW = Math.min(58, span)
  /* the ground, as one path: born, down, the hills, today, the big climb */
  let d = "M0 " + YB + "H" + XB + "C" + (XB + 18) + " " + YB + " " + (XS - 14) + " " + YV + " " + XS + " " + YV
  const peaks = []
  m.tries.forEach((t, k) => {
    const x0 = XS + 10 + span * k + (span - hillW) / 2
    const top = TOPMIN - ((TOPMIN - TOPMAX) * Math.log(1 + (t.days || 1))) / Math.log(1 + longest)
    const xp = x0 + hillW * 0.62 /* a long climb, a quick fall */
    d += "H" + x0 + "C" + (x0 + hillW * 0.35) + " " + YV + " " + (xp - hillW * 0.22) + " " + top + " " + xp + " " + top + "C" + (xp + hillW * 0.12) + " " + top + " " + (x0 + hillW - 6) + " " + YV + " " + (x0 + hillW) + " " + YV
    peaks.push({ t, x0, xp, top })
  })
  d += "H" + XNOW + "C" + (XNOW + 22) + " " + YV + " " + (XPEAK - 18) + " " + YPEAK + " " + XPEAK + " " + YPEAK + "C" + (XPEAK + 10) + " " + YPEAK + " " + W + " " + (YPEAK + 8) + " " + W + " " + (YPEAK + 12)
  el("path", { d: d + "V" + H + "H0Z", fill: ground }, svg)
  /* the ridge line, coloured: grey before he started, then orange in the valley, green over the hills */
  el("path", { d: "M0 " + YB + "H" + XB + "C" + (XB + 18) + " " + YB + " " + (XS - 14) + " " + YV + " " + XS + " " + YV, stroke: MUTED, "stroke-width": 2.5, fill: "none" }, svg)
  const valley = el("path", { d: "M" + XS + " " + YV + "H" + XNOW, stroke: OR, "stroke-width": 3, fill: "none" }, svg)
  valley.dataset.draw = T(0.1) + "-3000"
  label(svg, XB, YB - 8, "Born", { anchor: "start", color: MUTED, size: 11 })
  if (!m.ages) {
    label(svg, (XS + XNOW) / 2, YV - 18, "Your answers draw your story here", { color: MUTED, size: 12, weight: 500 })
    label(svg, XNOW, YV + 16, "Today", { color: INK, weight: 800 })
    flag(svg, XPEAK, YPEAK, 22)
    return { path: el("path", { d: "M" + XNOW + " " + YV + "h1", fill: "none", stroke: "none" }, svg), still: true, heroY: YV }
  }
  const sub = H >= 112
  label(svg, 4, YV + 16, "Started " + (m.first != null ? m.first : ""), { color: "#ffb08f", size: 11, anchor: "start", at: T(0.05) })
  /* what ended each try, in a row under the ages, each under its fall; left out when there is no room */
  const two = H >= 140
  /* with many tries the hills get narrow: only tries with room get their number and words, the longest (and the one in
     focus) first, so nothing piles up; the rest stay as hills */
  const lo = 4 + widthOf("Started " + (m.first != null ? m.first : ""), 11) + 10
  const hi = XNOW - (widthOf("Today " + (m.now != null ? m.now : ""), 11.5) + 12) / 2 - 10
  const named = []
  ;[...peaks]
    .sort((a, b) => (b.t.i === m.focus) - (a.t.i === m.focus) || (b.t.days || 0) - (a.t.days || 0) || a.t.i - b.t.i)
    .forEach((p) => {
      if (p.xp >= lo && p.xp <= hi && named.every((q) => Math.abs(q.xp - p.xp) >= 20)) named.push(p)
    })
  const room = (p) => Math.min(span, ...named.filter((q) => q !== p).map((q) => Math.abs(q.xp - p.xp))) - 6
  const fit = (x, w) => { const n = Math.max(3, Math.floor(w / 6)); return !x ? "" : x.length > n ? x.slice(0, n - 1).trimEnd() + "\u2026" : x }
  peaks.forEach((p) => {
    const { t, x0, xp, top } = p
    const c = tryColor(m, t)
    const g = el("g", { opacity: dim(m, t) }, svg)
    g.dataset.at = T((xp - XB) / (XNOW - XB))
    const hill = "M" + x0 + " " + YV + "C" + (x0 + hillW * 0.35) + " " + YV + " " + (xp - hillW * 0.22) + " " + top + " " + xp + " " + top + "C" + (xp + hillW * 0.12) + " " + top + " " + (x0 + hillW - 6) + " " + YV + " " + (x0 + hillW) + " " + YV
    el("path", { d: hill, stroke: c, "stroke-width": 3, fill: "none", "stroke-linecap": "round" }, g)
    if (!named.includes(p)) return
    badge(g, xp, top - 11, t.i + 1, c, 1)
    if (sub) label(g, xp, YV + 16, String(t.age), { color: MUTED, size: 10.5 })
    if (H >= 150 && t.label && widthOf(t.label, 10.5) <= room(p)) label(g, xp, top - 24, t.label, { color: c, size: 10.5 })
    /* what ended it, under its age, cut to the room it has */
    if (two && t.end) label(g, xp, YV + 30, fit(t.end, room(p)), { color: "#ffb08f", size: 10, weight: 600 })
  })
  /* today in the valley, then the big mountain to Free */
  const tl = "Today " + (m.now != null ? m.now : "")
  const tw = widthOf(tl, 11.5) + 12
  el("rect", { x: XNOW - tw / 2, y: YV + 5, width: tw, height: 17, rx: 8.5, fill: INK }, svg)
  label(svg, XNOW, YV + 17.5, tl.trim(), { color: "#111", weight: 800, size: 11.5 }).setAttribute("stroke-width", 0)
  const climb = el("path", { d: "M" + (XNOW + 6) + " " + YV + "C" + (XNOW + 22) + " " + YV + " " + (XPEAK - 18) + " " + YPEAK + " " + XPEAK + " " + YPEAK, stroke: GOLD, "stroke-width": 2, "stroke-dasharray": "2 5", fill: "none", opacity: 0.8 }, svg)
  climb.dataset.at = 3200
  flag(svg, XPEAK, YPEAK, H >= 140 ? 24 : 18, 3500)
  label(svg, XPEAK + 2, YPEAK + 15, "Free", { color: GOLD, size: 11, at: 3500 })
  /* the warrior walks the ground: the hills too */
  const walk = el("path", { d: d.split("C" + (XNOW + 22))[0], fill: "none", stroke: "none" }, svg)
  return { path: walk, still: false, heroY: YV }
}

function hero(parent, size, level) {
  const g = el("g", { class: "sp-hero" }, parent)
  g.dataset.level = String(level || 1)
  const svg = typeof heroSvg === "function" ? heroSvg(level || 1, "sp-") : ""
  g.innerHTML = svg.replace("<svg ", '<svg x="' + -size * 0.42 + '" y="' + -size * 1.2 + '" width="' + size + '" height="' + (size * 68) / 56 + '" color="' + INK + '" ')
  return g
}


/**
 * Draw it. `opts`: animate (the warrior walks), level (the warrior's level), replay (a "Play again" button), focus (a try
 * in orange), h (the height in drawing units). Returns the box to put on the screen.
 */
export function drawPicture(inp, opts) {
  opts = opts || {}
  const H = Math.max(90, Math.min(240, Math.round(opts.h || H0)))
  const m = timelineModel(inp)
  m.focus = opts.focus == null ? null : opts.focus
  const box = document.createElement("div")
  box.className = "sp-box sp-hills"
  const svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Your story, from when you were born to today" }, box)
  sky(svg, H)
  const r = hillsScene(svg, m, H)
  const hs = Math.max(24, Math.min(46, H * 0.21))
  const h = hero(svg, hs, opts.level)
  const animate = opts.animate !== false && !REDUCED && !r.still
  const items = [...svg.querySelectorAll("[data-at],[data-draw]")]
  const place = (t) => {
    const len = r.path.getTotalLength ? r.path.getTotalLength() : 0
    const p = len ? r.path.getPointAtLength(len * t) : { x: 280, y: H / 2 }
    h.setAttribute("transform", "translate(" + p.x.toFixed(1) + "," + (t >= 1 && r.heroY != null ? r.heroY : p.y).toFixed(1) + ")")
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
  let run = 0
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
      if (mine !== run || !box.isConnected) return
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
    again.textContent = "\u21bb"
    again.setAttribute("aria-label", "Play again")
    again.onclick = play
    box.append(again)
  }
  place(animate ? 0 : 1)
  requestAnimationFrame(() => (opts.animate === false ? final() : play()))
  return box
}
