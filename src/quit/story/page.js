/* eslint-disable no-undef, no-global-assign */
/**
 * YOUR STORY, the screens (the past-attempts part of "Tools for quitting").
 *
 * This code runs inside the quit page (`public/quit-tool.html`), at the end of its main script, so it can use the page's
 * own pieces: S (the answers), SCR (the screens), $, chips, field, save, draw, toolList and the rest.
 * `scripts/quit/inject-story.mjs` bundles this file, picture.js, core.ts and options.json into the page;
 * `tests/unit/quit/storyPage.test.ts` fails when the page has fallen behind these files.
 *
 * The screens, in order: tried (the page's own tiles) -> st_ages -> st_tries (the overview) -> for each try: st_tw (when,
 * how long), st_tm (what made it work), st_tb (what pulled you back) -> st_you (what it teaches). A first-timer sees
 * tried -> st_none. What is saved, and its shape: core.ts.
 */
import * as Q from "./core"
import { drawPicture } from "./picture"

/* the page's tool: new name, new screens */
const PAST = toolById("past")
PAST.keys.splice(0, PAST.keys.length, "tried", "st_none", "st_ages", "st_tries", "st_tw", "st_tm", "st_tb", "st_you")
PAST.name = "Your story"
PAST.line = "When it started, what worked before, what pulled you back."
GROUPS.forEach((g) =>
  g.tools.forEach((x) => {
    if (x.id === "past") {
      x.name = PAST.name
      x.line = PAST.line
    }
  }),
)

/* ---------- the saved stories: one per kind of user (the addiction picked on the first screen) ---------- */
/* They live in a browser value of their own (`qfstory`), not in the page's main answers, so a restart of the run leaves them. */
function loadStories() {
  try {
    return Q.parseStoryText(localStorage.getItem(Q.STORY_KEY))
  } catch {
    return {} /* storage blocked: the stories last for this visit */
  }
}
let STORIES = loadStories()
function persist() {
  try {
    /* a story another tab added since this one loaded is kept, not overwritten */
    const other = Q.parseStoryText(localStorage.getItem(Q.STORY_KEY))
    for (const k of Object.keys(other)) if (!STORIES[k]) STORIES[k] = other[k]
    localStorage.setItem(Q.STORY_KEY, Q.storyText(STORIES))
  } catch {
    /* storage blocked: kept in memory only */
  }
}
const kind = () => (Q.isUserType(S.add) ? S.add : "other")
const NOBODY = Q.emptyStory() /* before an addiction is picked there is no story to keep */
let syncedKind = null
function story() {
  if (!Q.isUserType(S.add)) return NOBODY
  const k = kind()
  if (!STORIES[k]) {
    const s = Q.emptyStory()
    /* the answer the page kept before stories existed belongs to the first story made */
    const adopted = !Object.keys(STORIES).length && Q.TRIED.includes(S.tried)
    if (adopted) s.tried = S.tried
    STORIES[k] = s
    if (adopted) persist()
  }
  if (syncedKind !== k) {
    /* the page's other tools read S.tried: it follows the kind of user whose story is in use */
    syncedKind = k
    S.tried = STORIES[k].tried
  }
  return STORIES[k]
}
const tries = () => story().tries
const find = (i) => tries()[+i] || null

/* the screens of the part (the page asks for them through window.__storyList, see inject-story.mjs) */
window.__storyList = function () {
  if (story().tried === "no") return ["tried", "st_none"]
  const list = ["tried", "st_ages", "st_tries"]
  tries().forEach((_, i) => list.push("st_tw:" + i, "st_tm:" + i, "st_tb:" + i))
  return list.concat("st_you")
}

/* back to the overview; a try he added and left empty is dropped */
function toHub() {
  const s = story()
  s.tries = s.tries.filter(Q.isFilled)
  persist()
  S.at = "st_tries"
  save()
  return true
}

/* ---------- small builders ---------- */
const head = (b, title, lead, kicker) => {
  b.classList.add("st-scr")
  if (kicker !== false) b.append($("p", "kick", kicker || "Your story"))
  b.append($("h2", "", title))
  if (lead) b.append($("p", "lead", lead))
}
const headTry = (b, i, title, lead) => head(b, title, lead, "Your story · Try " + (i + 1))

/* a plain number box: no plus or minus, no slider. `set(value|null)` gets a whole number or null. */
function numberBox(b, o) {
  const f = $("div", "field st-num" + (o.cls ? " " + o.cls : ""))
  const l = $("label", "", o.label)
  const id = "st-" + Math.random().toString(36).slice(2, 8)
  l.htmlFor = id
  const i = $("input")
  i.type = "text"
  i.inputMode = "numeric"
  i.autocomplete = "off"
  i.id = id
  i.placeholder = o.placeholder || ""
  i.value = o.value != null ? o.value : ""
  i.addEventListener("input", () => o.input(i))
  if (o.hint) f.append(l, $("small", "", o.hint), i)
  else f.append(l, i)
  b.append(f)
  return i
}

/* ---------- the picture ---------- */
/* the try's number in a small flag; the longest try's flag is gold, as on the picture */
const flagNo = (i) => {
  const T = tries()
  const most = Math.max(-1, ...T.map((t) => t.days || 0))
  const best = T.filter((t) => t.age != null).length > 1 && most > 0 && (T[i].days || 0) === most
  return $("span", "st-flagno" + (best ? " st-gold" : ""), String(i + 1))
}
const triesForPicture = () => tries().map((t) => ({ age: t.age, days: t.days, label: Q.fmtDays(t.days), end: Q.tryDanger(t)[0] || "" }))
const pictureInput = () => {
  const s = story()
  return { first: s.first, habit: s.habit, now: s.now, tries: triesForPicture() }
}
/* the warrior walks only on the overview screens, and only when what he entered changed since the last walk */
let shown = ""
/* The picture sits in a slot whose size the style sheet sets (.sp-slot in story.css): the same size on every screen of
   this part, so it never grows or shrinks from one screen to the next (his ask, 21 Dec). The drawing takes the slot's
   shape: its height in drawing units is the slot's height over its width, times the drawing's 340. `at` is an element
   (the old scene) the slot takes the place of; without it the slot goes at the end of the screen so far. */
const unitsOf = (slot) => {
  const r = slot.getBoundingClientRect()
  return r.width > 40 && r.height > 20 ? Math.round((340 * r.height) / r.width) : 0
}
function pictureTop(b, big, focus, at) {
  if (focus != null) {
    b.dataset.focus = String(focus)
    b.classList.add("st-ontry")
  }
  const key = JSON.stringify(pictureInput())
  const animate = !!big && key !== shown
  if (animate) shown = key
  const lv = Warrior.level()
  const slot = $("div", "sp-slot")
  if (at) at.replaceWith(slot)
  else b.append(slot)
  const put = (h, walk) => {
    slot.dataset.h = String(h)
    slot.replaceChildren(drawPicture(pictureInput(), { animate: walk, level: lv, replay: !!big, focus, h }))
  }
  /* drawn once the slot has its size (a screen is often built before it is on the page); drawn again if the window's
     shape changes, then without the walk */
  const first = () => {
    const h = unitsOf(slot)
    if (h && !slot.dataset.h) put(h, animate)
  }
  first()
  if (typeof ResizeObserver === "function")
    new ResizeObserver(() => {
      const h = unitsOf(slot)
      if (!h) return
      if (!slot.dataset.h) put(h, animate)
      else if (Math.abs(h - +slot.dataset.h) > 1) put(h, false)
    }).observe(slot)
}
const redrawPicture = (b) => {
  const slot = b.querySelector(".sp-slot")
  const old = slot && slot.querySelector(".sp-box")
  if (!old) return
  old.replaceWith(drawPicture(pictureInput(), { animate: false, level: Warrior.level(), focus: b.dataset.focus ? +b.dataset.focus : null, h: +slot.dataset.h }))
}

/* ---------- 1 · "Have you tried to stop before?" (the page's own tiles; the answer is kept per story) ---------- */
const triedRender0 = SCR.tried.render
SCR.tried.render = function (b) {
  S.tried = story().tried
  triedRender0.call(this, b)
  const lead = b.querySelector(".lead")
  if (lead) lead.textContent = "No right answer. If this is your first try, you can skip the rest of this part."
  const kick = b.querySelector(".kick")
  if (kick) kick.textContent = "Your story"
  b.classList.add("st-scr", "st-tried")
  const scene0 = b.querySelector(".r5-scene")
  if (scene0) pictureTop(b, false, null, scene0)
  /* the tiles keep their look; their answer goes into this kind of user's story, not into one shared answer */
  const s = story()
  const tiles = [...b.querySelectorAll(".t11 > button")].map((old, n) => {
    const tile = old.cloneNode(true)
    old.replaceWith(tile)
    tile.addEventListener("click", () => {
      s.tried = Q.TRIED[n]
      S.tried = Q.TRIED[n]
      /* a typed number that does not fit the tapped tile is dropped */
      if (s.triedN != null && Q.triedTile(s.triedN) !== s.tried) s.triedN = null
      persist()
      save()
      draw()
    })
    return tile
  })
  /* under the tiles: the exact number, in a box as wide as the page. Typing it lights the tile it fits. */
  const grid = b.querySelector(".t11")
  if (!grid) return
  const holder = $("div", "st-triedwrap")
  grid.after(holder)
  const bad = $("p", "err", "Type a whole number, from 0 to " + Q.MAX_TRIED_N + ".")
  bad.hidden = true
  bad.setAttribute("role", "status")
  numberBox(holder, {
    label: "Or type how many times",
    placeholder: "Number of times",
    value: s.triedN,
    cls: "st-triedn",
    input: (i) => {
      const t = i.value.trim()
      const n = Q.parseTriedN(t)
      const wrong = t !== "" && n == null
      i.setAttribute("aria-invalid", String(wrong))
      bad.hidden = !wrong
      s.triedN = n
      if (n != null) {
        s.tried = Q.triedTile(n)
        S.tried = s.tried
        tiles.forEach((tile, k) => tile.setAttribute("aria-pressed", String(Q.TRIED[k] === s.tried)))
      }
      persist()
      save()
      refreshFoot()
    },
  })
  holder.append(bad)
}

/* a first-timer: one short screen, then the map */
SCR.st_none = {
  title: () => "Your first try",
  render(b) {
    head(b, "Great job becoming aware that you want to quit.", null)
    b.append($("p", "lead", "The next tools will help you make it a success."))
  },
}

/* ---------- 2 · ages: started, habit, now ---------- */
SCR.st_ages = {
  title: () => "Your ages",
  render(b) {
    pictureTop(b, false)
    head(b, "When did it start?", "Three ages, so you see the whole stretch. Rough guesses are fine, and you can skip any.")
    const s = story()
    const err = $("p", "err")
    err.setAttribute("role", "status")
    const say = () => {
      err.hidden = Q.agesFit(s)
      err.textContent = err.hidden ? "" : "Those ages don't fit together. You started before it became a habit, and both come before now."
    }
    const row = $("div", "st-ages")
    b.append(row)
    ;[
      ["first", "When you started"],
      ["habit", "When it became a habit"],
      ["now", "Your age now"],
    ].forEach(([k, lab]) =>
      numberBox(row, {
        label: lab,
        placeholder: "age",
        value: s[k],
        cls: "st-age",
        input: (i) => {
          s[k] = Q.parseAge(i.value)
          persist()
          say()
          redrawPicture(b)
          refreshFoot()
        },
      }),
    )
    b.append(err)
    say()
  },
  ok: () => Q.agesFit(story()),
  next: () => (story().now == null && story().first == null && story().habit == null ? "Skip" : "Next"),
}

/* ---------- 3 · the overview of his tries ---------- */
SCR.st_tries = {
  title: () => "Your tries",
  render(b) {
    pictureTop(b, true)
    const T = tries()
    head(b, T.length ? "Your tries" : "Add a try you remember", T.length ? null : "One at a time. The ones that lasted longest teach you the most.")
    const list = $("div", "st-list")
    T.forEach((t, i) => {
      const row = $("div", "st-tryrow")
      const open = $("button", "st-tryopen")
      open.type = "button"
      open.append(flagNo(i), $("b", "", Q.tryTag(t, i)), $("small", t.age == null ? "st-need" : "", t.age == null ? "Add your age then" : Q.isFilledDetails(t) ? "Change" : "Tap to fill in"))
      open.onclick = () => {
        S.at = "st_tw:" + i
        save()
        draw(true)
      }
      const del = $("button", "st-trydel", "Remove")
      del.type = "button"
      del.setAttribute("aria-label", "Remove " + Q.tryTag(t, i))
      del.onclick = () => {
        if (del.dataset.sure) {
          T.splice(i, 1)
          persist()
          draw()
          return
        }
        del.dataset.sure = "1"
        del.textContent = "Sure?"
      }
      row.append(open, del)
      list.append(row)
    })
    b.append(list)
    const add = $("button", "btn st-add", T.length ? "+ Add another try" : "+ Add a try")
    add.type = "button"
    add.disabled = T.length >= Q.MAX_TRIES
    add.onclick = () => {
      T.push(Q.emptyTry())
      persist()
      S.at = "st_tw:" + (T.length - 1)
      save()
      draw(true)
    }
    b.append(add)
  },
  inner: (arg, dir) => {
    if (dir > 0) {
      S.at = "st_you"
      commit()
      return true
    }
    return false
  },
  next: () => (tries().length ? "What they teach you" : "Skip"),
}

/* ---------- 4 · a try: when, and how long it lasted ---------- */
SCR.st_tw = {
  title: () => "When, and how long",
  render(b, arg) {
    const t = find(arg)
    if (!t) {
      toHub()
      draw()
      return
    }
    const s = story()
    pictureTop(b, false, +arg)
    headTry(b, +arg, "When was it, and how long did it last?", null)
    /* his age then: needed, so the picture puts the try where it was in his life (his ask, 21 Dec) */
    const hint = s.first != null && s.now != null ? "You started at " + s.first + " and you're " + s.now + " now." : "A rough guess is fine."
    const ageBad = $("p", "err", "")
    ageBad.setAttribute("role", "status")
    const sayAge = (typed) => {
      const wrong = typed !== "" && (t.age == null || !Q.tryAgeFits(s, t.age))
      ageBox.setAttribute("aria-invalid", String(wrong))
      ageBad.hidden = !wrong
      ageBad.textContent = !wrong ? "" : t.age == null ? "Type your age then, from " + Q.MIN_AGE + " to " + Q.MAX_AGE + "." : "That age is outside " + (s.first != null ? "when you started (" + s.first + ")" : "") + (s.first != null && s.now != null ? " and " : "") + (s.now != null ? "your age now (" + s.now + ")" : "") + "."
    }
    const ageBox = numberBox(b, {
      label: "How old were you?",
      hint,
      placeholder: "age",
      value: t.age,
      cls: "st-agerow",
      input: (i) => {
        t.age = Q.parseAge(i.value)
        persist()
        redrawPicture(b)
        sayAge(i.value.trim())
        refreshFoot()
      },
    })
    b.append(ageBad)
    sayAge(t.age != null ? String(t.age) : "")
    /* how long: five buttons, or any number of days in the box under them */
    const long = $("div", "field st-long")
    long.append($("label", "", "How long did it last?"))
    const row = $("div", "st-presets")
    const said = $("p", "st-said")
    said.setAttribute("aria-live", "polite")
    const sayDays = () => {
      said.textContent = t.days != null ? "That is " + Q.fmtDays(t.days) + "." : ""
    }
    const buttons = Q.PRESETS.map((p) => {
      const btn = $("button", "st-preset")
      btn.type = "button"
      btn.setAttribute("aria-label", p.n + " " + p.w)
      btn.append($("b", "", p.n), $("small", "", p.w))
      return btn
    })
    const mark = () => buttons.forEach((btn, n) => btn.setAttribute("aria-pressed", String(t.days === Q.PRESETS[n].days)))
    const days = numberBox(long, {
      label: "Or type the number of days",
      placeholder: "Number of days",
      value: t.days,
      cls: "st-days",
      input: (i) => {
        const r = Q.parseDays(i.value)
        i.setAttribute("aria-invalid", String(r.kind === "bad"))
        t.days = r.kind === "ok" ? r.days : null
        bad.hidden = r.kind !== "bad"
        persist()
        redrawPicture(b)
        mark()
        sayDays()
        refreshFoot()
      },
    })
    const bad = $("p", "err", "Type a whole number of days, from 1 to " + Q.MAX_DAYS.toLocaleString("en-US") + ".")
    bad.hidden = true
    bad.setAttribute("role", "status")
    buttons.forEach((btn, n) => {
      btn.onclick = () => {
        t.days = Q.PRESETS[n].days
        days.value = String(t.days)
        days.setAttribute("aria-invalid", "false")
        bad.hidden = true
        persist()
        redrawPicture(b)
        mark()
        sayDays()
        refreshFoot()
      }
      row.append(btn)
    })
    long.insertBefore(row, long.children[1])
    long.append(bad, said)
    b.append(long)
    mark()
    sayDays()
  },
  ok: (arg) => {
    const t = find(arg)
    return !!(t && t.days != null && t.age != null && Q.tryAgeFits(story(), t.age))
  },
  inner: (arg, dir) => (dir < 0 ? toHub() : false),
}

/* ---------- 5 · a try: what made you able to stop ---------- */
const madePlaceholder = () =>
  ({
    nicotine: "e.g. I was going on holiday with my parents, and I knew I couldn't vape there",
    alcohol: "e.g. I had a big race coming up and wanted to feel sharp for it",
    weed: "e.g. I moved flats and had no dealer nearby for a while",
    porn: "e.g. I'd just met someone and didn't want it in my head",
    gaming: "e.g. exams were coming and I gave the console to my brother",
    gambling: "e.g. I'd lost my rent money and told my partner the same night",
    phone: "e.g. I was on a hiking trip with no signal",
  })[S.add] || "e.g. I had a reason that mattered to me then"
const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : list.concat(id))

SCR.st_tm = {
  title: () => "What made it work",
  render(b, arg) {
    const t = find(arg)
    if (!t) {
      toHub()
      draw()
      return
    }
    pictureTop(b, false, +arg)
    headTry(b, +arg, t.days != null ? "What made you able to stop for " + Q.fmtDays(t.days) + " back then?" : "What made you able to stop back then?", null)
    b.append(
      (() => {
        const f = field("In your own words", "", t.made, (v) => {
          t.made = v.slice(0, Q.MAX_MADE)
          persist()
        }, { area: true, ph: madePlaceholder() })
        f.classList.add("st-own", "st-big")
        return f
      })(),
    )
    /* a few to tap, under his own words */
    const few = $("div", "field st-few")
    few.append($("label", "", "Any of these too? Tap any."))
    few.append(
      chips(
        Q.optionsFor("made", S.add)
          .slice(0, 4)
          .map((o) => ({ id: o.id, label: o.label })),
        t.madeIds,
        (id) => {
          t.madeIds = toggle(t.madeIds, id)
          persist()
          draw()
        },
        true,
      ),
    )
    b.append(few)
  },
}

/* ---------- 6 · a try: what pulled you back ("I was ..., I felt ..., and I told myself ...") ---------- */
/* One screen, no second page (his ask, 21 Dec): a tapped gap opens its list right under it (his own words at the top,
   then the things to tap). Tapping another gap closes it and opens that one; tapping it again closes it. */
const ASK = { where: "Where were you, what was going on?", think: "What did you tell yourself?", after: "What happened after?" }
/* 22 Dec (his note, 21 Dec: the takeaway is "we gave in at a party, because we told ourselves we could just use one"):
   the moment, the excuse, and how one slip became the habit again. */
const LEAD = { where: "I was", think: "and I told myself", after: "Then" }
const OWN_PH = "Type your own"
const EMPTY_GAP = "tap to choose"
/* which gap is open, on which try */
let openGap = null
const TIGHT = ["sf1", "sf2", "sf3", "sf4", "sf5"]

SCR.st_tb = {
  title: () => "What pulled you back",
  render(b, arg) {
    const i = +arg
    const t = find(arg)
    if (!t) {
      toHub()
      draw()
      return
    }
    if (openGap && openGap.i !== i) openGap = null
    pictureTop(b, false, i)
    headTry(b, i, "What pulled you back?", "The moment you started again. Tap a gap.")
    const sentence = $("div", "st-sent")
    b.append(sentence)
    /* only the sentence is rebuilt on a tap, so the screen does not jump */
    const paint = () => {
      const k0 = openGap ? openGap.k : null
      b.classList.toggle("st-opened", !!k0)
      sentence.replaceChildren()
      Q.BLANKS.forEach((k) => {
        const blank = t[k]
        const row = $("div", "st-srow")
        const lead = $("span", "st-lead", LEAD[k])
        if (k !== k0) {
          /* a closed gap: one line, his words or "tap to choose" */
          let words = k === "where" ? [Q.blankWords("where", blank), Q.blankWords("feel", t.feel)].filter(Boolean).join(", ") : Q.blankWords(k, blank)
          /* "Didn't think, just did it" tapped alone still shows in its gap (the sentence leaves it out of "told myself") */
          if (!words && k === "think" && blank.ids.includes("none")) words = Q.labelOf("think", "none")
          const gap = $("button", "st-gap" + (words ? " set" : ""), words || EMPTY_GAP)
          gap.type = "button"
          gap.setAttribute("aria-expanded", "false")
          gap.setAttribute("aria-label", LEAD[k] + ": " + (words || EMPTY_GAP))
          gap.onclick = () => {
            openGap = { i, k }
            paint()
          }
          row.append(lead, gap)
          sentence.append(row)
          return
        }
        /* the open gap: the gap itself is the box for his own words, the things to tap sit right under it */
        row.classList.add("open")
        const close = $("button", "st-close", "Close")
        close.type = "button"
        close.setAttribute("aria-label", "Close " + LEAD[k])
        close.onclick = () => {
          openGap = null
          paint()
        }
        const top = $("div", "st-otop")
        top.append(lead, close)
        const own = $("input", "st-gap st-blankown")
        own.type = "text"
        own.maxLength = Q.MAX_BLANK_OWN
        own.autocomplete = "off"
        own.placeholder = OWN_PH
        own.value = blank.own
        own.setAttribute("aria-label", ASK[k] + " Type your own")
        own.addEventListener("input", () => {
          blank.own = own.value.slice(0, Q.MAX_BLANK_OWN)
          persist()
        })
        const opts = Q.optionsFor(k, S.add)
        const list = chips(
          opts.map((o) => ({ id: o.id, label: o.label })),
          blank.ids,
          (id) => {
            blank.ids = toggle(blank.ids, id)
            persist()
            list.querySelectorAll(".chip").forEach((c, n) => c.setAttribute("aria-pressed", String(blank.ids.includes(opts[n].id))))
          },
          true,
        )
        list.classList.add("st-drop")
        list.setAttribute("aria-label", ASK[k])
        row.append(top, own, list)
        sentence.append(row)
      })
      /* the takeaway, once he gave the moment or the excuse: what to watch for next time */
      const d = Q.tryDanger(t)
      if (d.length && !k0) {
        const box = $("div", "st-take")
        box.append($("span", "st-takek", "Try " + (i + 1) + " ended with"), $("b", "", d.join(" + ")))
        sentence.append(box)
      }
      tighten()
    }
    /* a long list, or long words in the gaps, on a small phone: tighten in steps until Back and Next are inside the window
       (story.css, .sf1 to .sf5) */
    const fit = () => {
      b.classList.remove(...TIGHT)
      const list = b.querySelector(".st-drop")
      if (list) {
        list.querySelectorAll(".chip").forEach((c) => (c.hidden = false))
        list.querySelector(".st-more")?.remove()
      }
      const foot = b.querySelector(":scope > .foot")
      if (!foot || innerWidth >= 720) return
      const over = () => foot.getBoundingClientRect().bottom + scrollY > innerHeight
      for (const c of TIGHT) {
        if (!over()) break
        b.classList.add(c)
      }
      if (list && over()) inPages(list, over)
    }
    /* still too long when all is tight (16 places on a 320 x 568 phone): the choices that fit, then a "More" button that
       shows the rest in their place, so the screen never scrolls (his rule: every screen fits one phone screen) */
    const inPages = (list, over) => {
      const all = [...list.querySelectorAll(".chip")]
      const more = $("button", "st-more")
      more.type = "button"
      list.append(more)
      let first = all.length
      const label = () => (more.textContent = all[first - 1].hidden ? "\u2039 The first ones" : "More (" + (all.length - first) + ") \u203a")
      while (first > 1 && over()) {
        all[first - 1].hidden = true
        first--
        label()
      }
      more.onclick = () => {
        const onFirst = !all[0].hidden
        all.forEach((c, n) => (c.hidden = onFirst ? n < first : n >= first))
        label()
      }
    }
    /* on a tap Back and Next are already there; on the first paint they come just after, so it runs again a frame later */
    const tighten = () => {
      fit()
      requestAnimationFrame(fit)
    }
    paint()
  },
  next: () => "Done with this try",
  inner: (arg, dir) => {
    openGap = null
    return dir > 0 ? toHub() : false
  },
}

/* ---------- 7 · what his tries teach him ---------- */
SCR.st_you = {
  title: () => "What your tries teach you",
  render(b) {
    pictureTop(b, true)
    head(b, "What you can learn from your past tries", null)
    /* one card per try, in his order: what helped, then what pulled him back (his ask, 21 Dec: "see the positive
       and negative for each attempt, then the next attempt") */
    const lessons = Q.tryLessons(story())
    if (!lessons.length) {
      b.append($("p", "lead", "Add a try and fill it in, and what worked for you shows up here."))
    }
    const half = (title, cls, rows) => {
      if (!rows.length) return null
      const box = $("div", "st-half " + cls)
      box.append($("p", "st-sh", title))
      const ul = $("ul", "st-ll")
      rows.forEach((r) => ul.append($("li", "", r)))
      box.append(ul)
      return box
    }
    /* 22 Dec: what came back in more than one try, then one card per try that leads with how it ended */
    const rep = Q.repeats(story())
    if (rep.length) {
      const st = $("div", "st-rep")
      st.append($("p", "st-sh", "Came back more than once"))
      const row = $("div", "st-repr")
      rep.slice(0, 4).forEach((r) => row.append($("span", "st-repc", r.text + " \u00b7 tries " + r.tries.join(", "))))
      st.append(row)
      b.append(st)
    }
    lessons.forEach((x) => {
      const card = $("section", "st-try")
      card.setAttribute("aria-label", x.tag)
      const hd = $("p", "st-tryhead")
      hd.append(flagNo(x.index), document.createTextNode(x.tag.replace(/^Try \d+ · /, "")))
      card.append(hd)
      if (x.danger.length) {
        const dg = $("p", "st-danger")
        dg.append($("span", "", "Ended with "), $("b", "", x.danger.join(" + ")))
        card.append(dg)
      }
      const ok = half("\u2713 Helped", "st-ok", x.worked)
      const wt = half("\u21a9 How it ended", "st-wt", x.back)
      if (ok) card.append(ok)
      if (wt) card.append(wt)
      b.append(card)
    })
    if (lessons.length) b.append($("p", "small", "Your plan starts from these."))
    const change = $("button", "linkbtn", "Add or change a try")
    change.type = "button"
    change.onclick = () => {
      toHub()
      draw(true)
    }
    b.append(change)
    const clear = $("button", "linkbtn st-clear", "Clear my story")
    clear.type = "button"
    clear.onclick = () => {
      if (!clear.dataset.sure) {
        clear.dataset.sure = "1"
        clear.textContent = "Tap again to clear this story"
        return
      }
      STORIES[kind()] = Q.emptyStory()
      persist()
      shown = ""
      S.at = "tried"
      S.tried = null
      save()
      draw(true)
    }
    b.append(clear)
  },
  inner: (arg, dir) => (dir < 0 ? toHub() : false),
}

/* what the next tools read: QuitStory.forPlan(QuitStory.current()) (see core.ts) */
window.QuitStory = { forPlan: Q.storyForPlan, stories: () => STORIES, current: story }
