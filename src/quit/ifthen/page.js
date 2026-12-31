/* eslint-disable no-undef, no-global-assign */
/**
 * THE IF-THEN PLAN, the screen ("things to do instead", the "Plan it" part of "Tools for quitting").
 *
 * This code runs inside the quit page (`public/quit-tool.html`), at the end of its main script, so it can use the page's
 * own pieces: S (the answers), SCR (the screens), D (its data), $, IC, s4, chips, save, commit, draw, jump and the rest.
 * `scripts/quit/inject-ifthen.mjs` bundles this file, core.ts and insteads.json into the page;
 * `tests/unit/quit/ifthenPage.test.ts` fails when the page has fallen behind these files.
 *
 * It replaces the screen `SCR.ifthen` of the page. What it shows, where the moments come from and what it keeps: core.ts.
 * His story comes from Your story (`window.QuitStory`, src/quit/story/page.js); without one the screen works the same.
 */
import * as Q from "./core"

/* ---------- what he has and what he picked ---------- */

const BARE = { tries: 0, longestDays: null, helped: [], where: [], feel: [], think: [] }
/** His story for this addiction, ready for the plan; nothing when he told none (or Your story is not in the page). */
function storyNow() {
  try {
    const all = window.QuitStory && window.QuitStory.stories()
    const s = all && all[S.add]
    return s ? window.QuitStory.forPlan(s) : BARE
  } catch {
    return BARE
  }
}
const smokes = () => (S.prods || []).some((p) => p === "cigarettes" || p === "roll" || p === "cigar")
/** a vaper, a pouch user, someone on edibles or a weed pen: lines about smoke do not fit */
const noSmoke = () => (S.prods || []).length > 0 && ((S.add === "nicotine" && !smokes()) || (S.add === "weed" && !S.prods.includes("joint")))

/** What is kept for this addiction (S.it2, see core.ts), checked every time it is read. */
function box() {
  if (!S.it2 || typeof S.it2 !== "object" || Array.isArray(S.it2)) S.it2 = {}
  const k = S.add || "other"
  S.it2[k] = Q.cleanPlan(S.it2[k])
  return S.it2[k]
}
const keep = () => {
  /* the page's own commit keeps the whole answer set, so a pick survives a reload at once */
  try {
    commit2()
  } catch {
    save2()
  }
}

/** What the "hardest moments" screen kept for this addiction (S.hard, see core.ts), checked every time it is read.
 *  A smoker who ticked moments on the old "When do you use it?" screen starts with those ticked. */
function hardBox() {
  if (!S.hard || typeof S.hard !== "object" || Array.isArray(S.hard)) S.hard = {}
  const k = S.add || "other"
  if (!S.hard[k] && k === "nicotine" && (S.moments || []).length) S.hard[k] = Q.hardFromOld(S.moments)
  S.hard[k] = Q.cleanHard(S.hard[k])
  return S.hard[k]
}

/** The moments for this addiction: the ones ticked on the screen before (see core.ts, planMoments). */
function moments(fp) {
  return Q.planMoments(S.add || "other", hardBox(), fp)
}
/* "For this moment": a smoker's researched lines for it first, then lines for the moment for every addiction (core.ts, fitLines) */
const fitFor = (m) => Q.fitLines(S.add || "other", m, S.prods || [], S.add === "nicotine" ? (D.live.momentSwaps.find((x) => x.momentId === m.id) || { cards: [] }).cards : [])

/* ---------- small builders ---------- */

/* the tool's own line icons; Move has none yet, so a small runner in the same style */
const RUN = s4('<circle cx="24" cy="7" r="3.5"/><path d="M14 18l7-5 6 4 5 5"/><path d="M21 13l-3 11 7 5-2 9"/><path d="M18 24l-6 8H5"/>')
const HEART = s4('<path d="M20 33C8 25 5 17 8.5 12c3-4.5 9-4 11.5.5 2.5-4.5 8.5-5 11.5-.5C35 17 32 25 20 33z"/>')
const ICON = { helped: HEART, fit: IC.moment, move: RUN, mouth: IC.coffee, hands: IC.hands, mind: IC.relax, people: IC.social, scene: IC.info, own: IC.own }
const icon = (id) => {
  const w = $("span", "iv-ic")
  w.innerHTML = ICON[id] || IC.gen
  return w
}

function meterEl(n) {
  const w = $("div", "iv-mt")
  const dots = $("span", "iv-dots")
  dots.setAttribute("role", "img")
  dots.setAttribute("aria-label", n + " picked")
  for (let i = 1; i <= 5; i++) dots.append($("i", i <= n ? "on" : ""))
  const m = Q.meter(n)
  w.append(dots, $("span", m.good ? "ok" : "", m.text))
  return w
}

function chip(text, on, fn) {
  const c = $("button", "chip iv-c", text)
  c.type = "button"
  c.setAttribute("aria-pressed", String(on))
  c.onclick = fn
  return c
}

/* ---------- the sheet that opens over the screen ---------- */

let sheet = null
let opener = null
const closeSheet = () => {
  if (!sheet) return
  sheet.remove()
  sheet = null
  document.removeEventListener("keydown", onKey)
}
const onKey = (ev) => {
  if (ev.key === "Escape") done()
}
function done() {
  closeSheet()
  repaint()
  if (opener && document.body.contains(opener)) opener.focus()
}
function openSheet(title, fill, from) {
  closeSheet()
  opener = from || null
  sheet = $("div", "iv-sh")
  const bg = $("div", "iv-bg")
  bg.onclick = done
  const p = $("div", "iv-pn")
  p.setAttribute("role", "dialog")
  p.setAttribute("aria-modal", "true")
  p.setAttribute("aria-label", title)
  const hd = $("div", "iv-hd")
  hd.append($("b", "", title))
  const dn = $("button", "iv-done", "Done")
  dn.type = "button"
  dn.onclick = done
  hd.append(dn)
  const body = $("div", "iv-sb")
  p.append(hd, body)
  sheet.append(bg, p)
  document.body.append(sheet)
  document.addEventListener("keydown", onKey)
  fill(body)
  dn.focus()
}

/* ---------- the screen ---------- */

let host = null
/** The moment on screen, by id (his list can change on the screen before); null is the first one. */
let cur = null
/** The moments he has been shown since the page opened, per addiction: Next does not push an empty one on him twice. */
const shown = {}
const shownNow = () => (shown[S.add || "other"] = shown[S.add || "other"] || new Set())
let movedAt = 0
const indexIn = (ms) => Math.max(0, ms.findIndex((x) => x.id === cur))
/** Another moment: the whole screen again, so the button at the bottom names the right next one. */
const show = (id) => {
  cur = id
  movedAt = performance.now()
}
const nextUp = () => {
  const ms = moments(storyNow())
  /* only reads: box() would put a fresh copy in place of the one the screen's buttons write to, and picks would be lost */
  return Q.nextMoment(Q.cleanPlan((S.it2 || {})[S.add || "other"]), ms, indexIn(ms), shownNow())
}
const repaint = () => {
  if (host && document.body.contains(host)) paint(host)
}

function strip(fp) {
  const g = Q.storyGlance(fp)
  if (!g) return null
  const btn = $("button", "iv-story")
  btn.type = "button"
  const line = (label, words) => {
    const p = $("span", "iv-sl")
    p.append($("b", "", label), document.createTextNode(" " + words.join(", ")))
    return p
  }
  if (g.helped.length) btn.append(line("What helped before:", g.helped))
  else if (g.back.length) btn.append(line("Pulled you back:", g.back))
  else btn.append(line("Your story:", [g.tries + (g.tries === 1 ? " try" : " tries") + (g.longest ? ", longest " + g.longest : "")]))
  btn.append($("i", "iv-more", "\u203a"))
  btn.setAttribute("aria-label", "Your story: what helped you and what pulled you back")
  btn.onclick = () => openSheet("Your story", (body) => storySheet(body, g, fp), btn)
  return btn
}

function storySheet(body, g, fp) {
  body.append($("p", "small", g.tries + (g.tries === 1 ? " try" : " tries") + (g.longest ? ", the longest lasted " + g.longest : "") + ". Your plan starts from this."))
  const list = (title, rows) => {
    body.append($("p", "iv-bh", title))
    const ul = $("ul", "iv-sl2")
    rows.forEach((t) => ul.append($("li", "", t)))
    body.append(ul)
  }
  if (g.helped.length) list("What helped you before", g.helped)
  const back = []
  ;["where", "feel", "think"].forEach((k) => fp[k].forEach((x) => back.push(x)))
  back.sort((a, b) => b.tries.length - a.tries.length)
  if (back.length) list("What pulled you back", back.map((x) => x.text.charAt(0).toUpperCase() + x.text.slice(1) + (fp.tries > 1 && x.tries.length > 1 ? " (" + x.tries.length + " tries)" : "")))
}

function paint(b) {
  b.replaceChildren()
  const fp = storyNow()
  const ms = moments(fp)
  b.append($("h2", "", "Your if-then plan"))
  if (!ms.length) {
    b.append($("p", "lead", "Pick what you're quitting first, and your moments show up here."))
    return
  }
  const plan = box()
  ms.forEach((m) => Q.seedFromOld(plan, S.add, m.id, S.it))
  const at = indexIn(ms)
  const m = ms[at]
  shownNow().add(m.id)
  const glance = strip(fp)
  if (glance) b.append(glance)
  const ready = ms.filter((x) => Q.picksOf(plan, x.id).length).length
  const lead = $("p", "lead iv-lead", ms.length > 1 ? "Plan each moment, one by one: " : "Pick what you'll do instead.")
  if (ms.length > 1) lead.append($("b", ready === ms.length ? "ok" : "", ready + " of " + ms.length + " done"))
  b.append(lead)

  const tabs = $("div", "iv-tabs")
  tabs.setAttribute("role", "group")
  tabs.setAttribute("aria-label", "Risky moments")
  ms.forEach((x, i) => {
    const n = Q.picksOf(plan, x.id).length
    const t = $("button", "iv-tab")
    t.type = "button"
    t.setAttribute("aria-pressed", String(i === at))
    t.setAttribute("aria-label", x.tab + (n ? ", done" : ""))
    t.append($("small", n ? "ok" : "", n ? "\u2713" : String(i + 1)), $("span", "", x.tab))
    t.onclick = () => {
      show(x.id)
      draw2()
    }
    tabs.append(t)
  })
  const edit = $("button", "iv-tab iv-edit", "Change moments")
  edit.type = "button"
  edit.onclick = () => jump2("ifmoments")
  tabs.append(edit)
  b.append(tabs)

  const h = $("div", "iv-if")
  h.append(document.createTextNode("If "), $("span", "", m.iff), document.createTextNode(", then I\u2026"))
  b.append(h)
  const why = Q.pulledLine(m, fp.tries)
  if (why) b.append($("p", "iv-why", why))

  const picked = Q.picksOf(plan, m.id)
  const helped = Q.helpedItems(fp, S.add || "other")
  const tray = $("div", "iv-tray")
  const worked = Q.helpedFor(helped, m)
  if (!picked.length) tray.append($("span", "iv-none", worked.length ? "Nothing yet. Try \u201cWorked before\u201d." : "Nothing yet. Try \u201cFor this moment\u201d."))
  picked.forEach((t) => {
    const c = $("button", "iv-pk")
    c.type = "button"
    c.append($("span", "", t), $("b", "", "\u00d7"))
    c.setAttribute("aria-label", "Remove " + t)
    c.onclick = () => {
      Q.togglePick(plan, m.id, t)
      keep()
      repaint()
    }
    tray.append(c)
  })
  b.append(tray, meterEl(picked.length))

  const grid = $("div", "iv-grid")
  Q.tilesFor({ add: S.add || "other", moment: m, helped, fit: fitFor(m), own: plan.own, ownIn: plan.ownIn, noSmoke: noSmoke() }).forEach((x) => {
    const n = x.items.filter((t) => picked.some((p) => p.toLowerCase() === t.toLowerCase())).length
    const tl = $("button", "iv-tile" + (x.id === "fit" || x.id === "helped" ? " fit" : ""))
    tl.type = "button"
    tl.append(icon(x.id), $("b", "", x.name))
    if (n) tl.append($("em", "", String(n)))
    tl.onclick = () => openSheet(x.name, (body) => tileSheet(body, x, m, plan), tl)
    grid.append(tl)
  })
  b.append(grid)
}

/** What is inside a tile: its lines to tap, and a box to type his own (a kind such as "Keep your hands busy" keeps it with that kind). */
function tileSheet(body, tile, m, plan) {
  const meterHost = $("div", "iv-mh")
  const refresh = () => meterHost.replaceChildren(meterEl(Q.picksOf(plan, m.id).length))
  const isOn = (t) => Q.picksOf(plan, m.id).some((p) => p.toLowerCase() === t.toLowerCase())
  const kind = ["own", "helped", "fit"].includes(tile.id) ? "" : tile.id
  const fill = (focusText) => {
    body.replaceChildren()
    if (tile.id === "helped") body.append($("p", "small", "What worked in your past tries, and fits this moment. Tap to use one here."))
    if (tile.id === "fit") body.append($("p", "small", "Good starting lines for this moment. Tap to use one."))
    if (tile.id === "own" && !plan.own.length) body.append($("p", "small", "Type anything that works for you. It is picked now, and stays here for your other moments."))
    const w = $("div", "iv-chips")
    tile.items = tile.id === "own" ? plan.own : tile.items
    tile.items.forEach((t) => {
      const c = chip(t, isOn(t), () => {
        Q.togglePick(plan, m.id, t)
        keep()
        c.setAttribute("aria-pressed", String(isOn(t)))
        refresh()
      })
      if (tile.id === "own") {
        const row = $("span", "iv-own-row")
        const del = $("button", "iv-del", "\u00d7")
        del.type = "button"
        del.setAttribute("aria-label", "Delete " + t)
        del.onclick = () => {
          Q.removeOwn(plan, t)
          keep()
          fill()
        }
        row.append(c, del)
        w.append(row)
      } else w.append(c)
    })
    if (tile.items.length) body.append(w)
    if (tile.id === "own" || kind) {
      const ask = kind ? "Or write your own way" : "Add your own"
      const f = $("form", "iv-own")
      const i = $("input")
      i.placeholder = ask
      i.setAttribute("aria-label", ask)
      i.maxLength = Q.MAX_TEXT
      i.autocomplete = "off"
      const go = $("button", "", "Add")
      go.type = "submit"
      f.onsubmit = (ev) => {
        ev.preventDefault()
        const kept = Q.addOwn(plan, m.id, i.value, kind)
        if (kept) {
          if (kind && !tile.items.some((t) => t.toLowerCase() === kept.toLowerCase())) tile.items.push(kept)
          keep()
          fill()
          body.querySelector(".iv-own input").focus()
        }
      }
      f.append(i, go)
      body.append(f)
    }
    body.append(meterHost)
    refresh()
    if (focusText) {
      const f = [...body.querySelectorAll(".iv-c")].find((x) => x.textContent === focusText)
      if (f) f.focus()
    }
  }
  fill()
}

/* ---------- the screen before: which moments will be hardest ---------- */

/** His tries, as words: "try 1", "tries 1 and 3". */
const triesWords = (t) => (t.length === 1 ? "try " + t[0] : "tries " + t.slice(0, -1).join(", ") + " and " + t[t.length - 1])

function hardPaint(b) {
  b.replaceChildren()
  const fp = storyNow()
  const h = hardBox()
  Q.markOffered(h, fp)
  keep()
  b.append($("p", "kick", "Your plan"), $("h2", "", "Which moments will be hardest in your first weeks?"))
  const story = Q.storyRows(h, fp)
  b.append($("p", "lead", story.length ? "Your past tries point to these, so they are ticked. Tick what else you expect. Each one gets a plan next." : "Tick the moments you expect. Each one gets a plan on the next screen."))
  const tick = (id) => () => {
    Q.toggleHard(h, id)
    keep()
    hardPaint(b)
    const back = b.querySelector('[data-m="' + id + '"]')
    if (back) back.focus()
  }
  const group = (title, rows, story) => {
    const g = $("div", "hm-g")
    g.setAttribute("role", "group")
    g.setAttribute("aria-label", title)
    g.append($("p", "hm-h", title))
    const w = $("div", "iv-chips")
    rows.forEach((r) => {
      const c = chip(r.m.label, r.on, tick(r.m.id))
      c.dataset.m = r.m.id
      if (story && fp.tries > 1 && r.m.tries.length > 1) c.append($("small", "hm-t", triesWords(r.m.tries)))
      w.append(c)
    })
    g.append(w)
    b.append(g)
    return w
  }
  if (story.length) group("Past tries show these may be hard", story, true)
  /* the moments he typed sit at the end of the same chips, so they take no line of their own */
  const w = group(story.length ? "Others you might expect" : "Moments people expect", Q.expectedRows(S.add || "other", h, fp), false)
  const own = $("div", "hm-g")
  {
    h.own.forEach((t) => {
      const row = $("span", "iv-own-row")
      const c = chip(t, true, () => {})
      c.disabled = true
      const del = $("button", "iv-del", "\u00d7")
      del.type = "button"
      del.setAttribute("aria-label", "Remove " + t)
      del.onclick = () => {
        Q.removeHardOwn(h, t)
        keep()
        hardPaint(b)
      }
      row.append(c, del)
      w.append(row)
    })
  }
  if (h.own.length < Q.MAX_HARD_OWN) {
    const f = $("form", "iv-own")
    const i = $("input")
    i.placeholder = "Another moment"
    i.setAttribute("aria-label", "Another moment")
    i.maxLength = Q.MAX_HARD_TEXT
    i.autocomplete = "off"
    const go = $("button", "", "Add")
    go.type = "submit"
    f.onsubmit = (ev) => {
      ev.preventDefault()
      if (Q.addHardOwn(h, i.value)) {
        keep()
        hardPaint(b)
        const again = b.querySelector(".iv-own input")
        if (again) again.focus()
      }
    }
    f.append(i, go)
    own.append(f)
  }
  b.append(own)
}

SCR.ifmoments = {
  title: () => "Your hardest moments",
  render(b) {
    b.classList.add("hm-scr")
    const w = $("div", "hm")
    b.append(w)
    hardPaint(w)
  },
}

SCR.ifthen = {
  title: () => "Your if-then plan",
  render(b) {
    closeSheet()
    b.classList.add("iv-scr")
    host = $("div", "iv")
    b.append(host)
    paint(host)
  },
  /* Next walks through the moments one by one, Back walks back; after the last one only the small world is left (js/10-core.js) */
  last: () => !nextUp(),
  /* he can go on without filling in the moments: the small world is there from the first one */
  canLeave: true,
  next: () => "Next: " + (nextUp() || { tab: "" }).tab,
  inner(arg, dir) {
    /* a double tap must not skip a moment */
    if (performance.now() - movedAt < (window.__tapGuard ?? 450)) return true
    const ms = moments(storyNow())
    const to = dir > 0 ? nextUp() : ms[indexIn(ms) - 1]
    show(to ? to.id : null)
    return !!to
  },
}

/** For other screens ("Until day 1"): his moments that have picks, as { iff, picks }, in the plan's own order. */
window.QuitIfThen = {
  lines() {
    try {
      const b = box()
      return moments(storyNow())
        .map((m) => ({ iff: m.iff, picks: Q.picksOf(b, m.id) }))
        .filter((x) => x.picks.length)
    } catch {
      return []
    }
  },
}

/*
 * A small phone (320 x 568): the page's own way for a screen that does not fit, the same as the belief rating screens and
 * the weight screen. Add the steps below one by one, until Back and Next are on screen; a phone that already fits gets none.
 * The steps are in ifthen.css (`.app.ifit1` to `.app.ifit8`), the gentlest first.
 */
{
  const app = document.getElementById("app")
  const STEPS = ["ifit1", "ifit2", "ifit3", "ifit4", "ifit5", "ifit6", "ifit7", "ifit8"]
  let busy = false
  const over = (scr) => {
    const end = scr.querySelector(":scope > .foot") || scr
    return end.getBoundingClientRect().bottom + scrollY + parseFloat(getComputedStyle(scr).paddingBottom) - innerHeight
  }
  const fit = () => {
    if (busy || !app) return
    busy = true
    try {
      app.classList.remove(...STEPS)
      const scr = app.querySelector(".scr.iv-scr, .scr.hm-scr")
      if (!scr || innerWidth >= 720 || Math.abs(app.getBoundingClientRect().width - document.documentElement.clientWidth) > 2) return
      for (const s of STEPS) {
        if (over(scr) <= 0) break
        app.classList.add(s)
      }
    } finally {
      busy = false
    }
  }
  if (app) {
    new MutationObserver(fit).observe(app, { childList: true, subtree: true })
    addEventListener("resize", fit)
    if (document.fonts) document.fonts.ready.then(fit)
  }
}
