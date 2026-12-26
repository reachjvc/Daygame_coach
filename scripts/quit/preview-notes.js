/*
 * Notes on the quit page's private preview (his ask, 2026-12-21). Only scripts/quit/preview.mjs adds this script to
 * the page it serves; the built page (public/quit-tool.html) never holds it, so it can never show on the live site.
 *
 * One tap on the orange tab (right edge) opens a small box with the cursor in it; one tap on Save stores the note and
 * closes the box (his ask, 21 Dec: "click a button once to make that note, since the metadata should already show
 * where i was"). Each note records by itself where it was written: the tool and screen (the page's own saved "at" and
 * "tool"), the screen's title, the last thing tapped, words selected, the phone size, and a copy of the screen
 * (shots/<id>.html next to notes.jsonl). While the box is open, a tap on the page points at that spot instead of
 * pressing it. Words with a note are marked on the page. The page reloads after each rebuild, never while the box is open.
 * Marks only show for notes written since this page was opened (his note, 2026-12-21: an old note's words were "still
 * highlighted yellow from a previous note. Make sure that doesnt happen, as it is confusing"). A rebuild or a reload
 * clears them; the notes themselves stay listed in the box.
 */
(() => {
  const css = `
  #pvn-btn{position:fixed;top:62%;right:0;z-index:2147483000;width:24px;height:44px;border-radius:10px 0 0 10px;border:1px solid #fff8;
    border-right:0;background:#e8590c;color:#fff;font:600 14px/44px system-ui;opacity:.85;box-shadow:0 1px 4px #0005;padding:0}
  #pvn-btn b{position:absolute;top:-8px;left:-8px;min-width:16px;height:16px;border-radius:8px;background:#111;
    font:700 10px/16px system-ui;color:#fff}
  #pvn-btn.err{background:#c92a2a;opacity:.9}
  #pvn{position:fixed;left:0;right:0;bottom:0;z-index:2147483001;background:#fff;color:#111;max-height:46dvh;overflow:auto;
    border-radius:14px 14px 0 0;box-shadow:0 -4px 24px #0004;padding:10px 12px calc(12px + env(safe-area-inset-bottom));
    font:15px/1.35 system-ui;max-width:560px;margin:0 auto}
  #pvn[hidden]{display:none}
  #pvn .top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;color:#666}
  #pvn .where{flex:1;min-width:0;font-weight:600;color:#111;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #pvn .aim{font-size:13px;margin:6px 0;color:#444}
  #pvn .aim q{background:#fff3bf;padding:1px 4px;border-radius:4px}
  #pvn .aim button{border:0;background:none;color:#888;font-size:13px;padding:0 4px}
  #pvn textarea{width:100%;box-sizing:border-box;min-height:64px;font:16px/1.4 system-ui;padding:8px;border:1px solid #ccc;border-radius:8px;background:#fff!important;color:#111!important}
  #pvn .row{display:flex;gap:8px;margin-top:6px}
  #pvn .row button{padding:10px;border-radius:8px;border:1px solid #111;background:#fff;font:600 15px system-ui;color:#111}
  #pvn .row .save{flex:1;background:#111;color:#fff}
  #pvn details{margin-top:8px;font-size:13px}
  #pvn details div{padding:5px 0;border-bottom:1px solid #f1f1f1}
  #pvn details small{color:#888}
  #pvn details .x{float:right;border:0;background:none;color:#888;font-size:12px}
  #pvn .err{color:#c92a2a;font-size:13px}
  #pvn-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483002;background:#111;color:#fff;
    font:600 14px system-ui;padding:8px 14px;border-radius:18px;pointer-events:none}
  .pvn-aimed{outline:3px solid #e8590c!important;outline-offset:2px}
  mark.pvn-mark{background:#fff3bf;color:inherit}`
  const st = document.createElement("style")
  st.textContent = css
  document.head.append(st)

  const btn = document.createElement("button")
  btn.id = "pvn-btn"
  btn.type = "button"
  btn.setAttribute("aria-label", "Notes (preview only)")
  btn.textContent = "✎"
  const box = document.createElement("div")
  box.id = "pvn"
  box.hidden = true
  document.body.append(btn, box)

  let notes = []
  let state = {}
  let words = ""
  let pickedAt = 0
  let tapped = null // the last thing tapped on the page: { text, at }
  let aim = null // what this note points at: { kind: "words" | "tap" | "pointed", text, el }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
  const ours = (el) => el && el.closest && el.closest("#pvn, #pvn-btn, #pvs-btn, #pvc-btn, #pvv, #pvb, #pvn-toast")
  const saved = () => {
    try {
      return JSON.parse(localStorage.getItem("qf4") || "null") || {}
    } catch {
      return {}
    }
  }

  /** Short words for a tapped thing: its label, else its text, else its kind. */
  function describe(el) {
    const t = el.closest("button, a, label, [role=button], [role=radio], .tile, .chip, .mrow, li, p, h1, h2, h3") || el
    const s = (t.getAttribute("aria-label") || t.textContent || t.getAttribute("placeholder") || "").trim().replace(/\s+/g, " ")
    return { el: t, text: (s || t.tagName.toLowerCase()).slice(0, 160) }
  }

  // phones drop the selection when a button is tapped, so the last one is kept for a while
  document.addEventListener("selectionchange", () => {
    const s = String(window.getSelection() || "").trim()
    if (s && !box.contains(window.getSelection().anchorNode)) {
      words = s.slice(0, 2000)
      pickedAt = Date.now()
    }
  })

  // the last tap on the page; while the box is open a tap points at that spot instead of pressing it
  document.addEventListener(
    "click",
    (e) => {
      if (ours(e.target)) return
      if (!box.hidden) {
        e.preventDefault()
        e.stopPropagation()
        setAim({ kind: "pointed", ...describe(e.target) })
        return
      }
      tapped = { ...describe(e.target), at: Date.now() }
    },
    true,
  )

  function screen() {
    const app = document.querySelector(".app") || document.body
    const h = app.querySelector(".scr h1, .scr h2, .scr h3, h1, h2")
    const t = h && h.textContent.trim() ? h.textContent : ""
    const s = saved()
    return (t || [s.tool, s.at].filter(Boolean).join(" › ") || document.title).trim().replace(/\s+/g, " ").slice(0, 200)
  }
  function step() {
    const s = document.querySelector(".app .stepn, .app .crumbs, .app .phname")
    return s ? s.textContent.trim().replace(/\s+/g, " ").slice(0, 100) : ""
  }
  /** Where the note was written, in words: tool › screen title. */
  function where() {
    const s = saved()
    return [s.tool || (s.at === "menu" ? "map" : ""), screen()].filter(Boolean).join(" › ")
  }

  let before = null // ids of the notes that were already there when this page opened: never marked
  function mark() {
    const here = notes.filter((n) => n.screen === screen() && n.words && before && !before.has(n.id))
    if (!here.length) return
    const app = document.querySelector(".app") || document.body
    const walker = document.createTreeWalker(app, NodeFilter.SHOW_TEXT)
    const hits = []
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (t.parentElement.closest("#pvn, mark.pvn-mark, script, style")) continue
      for (const n of here) {
        const w = n.words.split("\n")[0].trim().slice(0, 80)
        const i = w.length > 2 ? t.data.indexOf(w) : -1
        if (i >= 0) hits.push([t, i, w.length])
      }
    }
    for (const [t, i, len] of hits) {
      if (!t.isConnected || t.data.length < i + len) continue
      const r = document.createRange()
      r.setStart(t, i)
      r.setEnd(t, i + len)
      const m = document.createElement("mark")
      m.className = "pvn-mark"
      try {
        r.surroundContents(m)
      } catch {
        // the words cross a tag: left unmarked
      }
    }
  }

  function count() {
    const n = notes.filter((x) => x.screen === screen()).length
    btn.innerHTML = "✎" + (n ? `<b>${n}</b>` : "")
    btn.classList.toggle("err", !!state.error)
  }

  async function load() {
    try {
      notes = await (await fetch("/__preview/notes", { cache: "no-store" })).json()
      if (!before) before = new Set(notes.map((n) => n.id))
    } catch {
      // server away: keep the notes shown before
    }
    count()
    mark()
  }

  function setAim(a) {
    document.querySelectorAll(".pvn-aimed").forEach((e) => e.classList.remove("pvn-aimed"))
    aim = a
    if (aim && aim.el) aim.el.classList.add("pvn-aimed")
    const line = box.querySelector(".aim")
    if (!line) return
    line.innerHTML = aim
      ? `${aim.kind === "words" ? "On the words" : aim.kind === "pointed" ? "Pointing at" : "On what you tapped"}: <q>${esc(
          aim.text.slice(0, 90),
        )}</q><button type="button" class="drop" aria-label="Not about this">✕</button>`
      : "<small>Tap the page to point at something (optional)</small>"
    const drop = line.querySelector(".drop")
    if (drop) drop.onclick = () => setAim(null)
  }

  function toast(t) {
    const d = document.createElement("div")
    d.id = "pvn-toast"
    d.textContent = t
    document.body.append(d)
    setTimeout(() => d.remove(), 1400)
  }

  function close() {
    box.hidden = true
    setAim(null)
  }

  function open() {
    const here = notes.filter((n) => n.screen === screen()).reverse()
    box.innerHTML = `
      <div class="top"><span class="where">📍 ${esc(where())}</span><span style="white-space:nowrap">${esc(state.live || "")}</span>
        <button type="button" class="close" style="border:0;background:none;font-size:18px" aria-label="Close">✕</button></div>
      ${state.error ? `<div class="err">The last change did not build: ${esc(state.error)}</div>` : ""}
      <div class="aim"></div>
      <textarea placeholder="Your note"></textarea>
      <div class="row"><button type="button" class="like" aria-label="Thumbs up">👍</button><button type="button" class="save">Save note</button></div>
      ${here.length ? `<details><summary>${here.length} note${here.length > 1 ? "s" : ""} on this screen</summary>${here
        .map(
          (n) =>
            `<div><button type="button" class="x" data-id="${n.id}">remove</button>${n.like ? "👍 " : ""}${
              n.words || n.aim ? `<q>${esc(n.words || n.aim)}</q> ` : ""
            }${esc(n.note)} <small>${new Date(n.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></div>`,
        )
        .join("")}</details>` : ""}`
    box.hidden = false
    const fresh = Date.now() - pickedAt < 60000 && words
    setAim(fresh ? { kind: "words", text: words } : tapped && Date.now() - tapped.at < 20000 && tapped.el.isConnected ? { kind: "tap", ...tapped } : null)
    const ta = box.querySelector("textarea")
    ta.focus()
    box.querySelector(".close").onclick = close
    const save = async (like) => {
      const note = ta.value.trim()
      if (!note && !like) return ta.focus()
      const s = saved()
      const app = document.querySelector(".app") || document.body
      const body = {
        screen: screen(),
        step: step(),
        place: where(),
        tool: s.tool || "",
        stage: s.at || "",
        add: s.add || "",
        words: aim && aim.kind === "words" ? aim.text : "",
        aim: aim && aim.kind !== "words" ? aim.text : "",
        note,
        like,
        phone: `${innerWidth}x${innerHeight}`,
        view:
          (window !== window.top ? "phone view" : innerWidth < 700 ? "phone" : "browser") +
          (/(?:^|;\s*)pvb=1/.test(document.cookie) ? ", before" : ""),
        snap: app.outerHTML.slice(0, 1500000),
      }
      ta.disabled = true
      try {
        await fetch("/__preview/notes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
        words = ""
        pickedAt = 0
        tapped = null
        close()
        toast(like ? "👍 saved" : "Note saved ✓")
        await load()
      } catch {
        ta.disabled = false
        toast("Not saved: the preview is away. Try again.")
      }
    }
    box.querySelector(".save").onclick = () => save(false)
    box.querySelector(".like").onclick = () => save(true)
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save(false)
      if (e.key === "Escape") close()
    })
    box.querySelectorAll(".x").forEach((x) => {
      x.onclick = async () => {
        await fetch("/__preview/notes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ removed: x.dataset.id }) })
        await load()
        open()
      }
    })
  }
  btn.onclick = () => (box.hidden ? open() : close())

  // new screen: new count and marks
  let last = ""
  new MutationObserver(() => {
    const s = screen()
    if (s !== last) {
      last = s
      count()
      const w = box.querySelector(".where")
      if (w && !box.hidden) w.textContent = "📍 " + where()
      setTimeout(mark, 50)
    }
  }).observe(document.querySelector(".app") || document.body, { childList: true, subtree: true })

  // reload after a rebuild, unless a note is being written
  let version = null
  async function poll() {
    try {
      state = await (await fetch("/__preview/state", { cache: "no-store" })).json()
      if (version && state.version !== version && box.hidden) return location.reload()
      version = version || state.version
      count()
    } catch {
      // server away for a moment: ask again
    }
    setTimeout(poll, 1500)
  }
  poll()
  load()
})()

/*
 * Skip button, preview only (his ask, 2026-12-21: "allow me to skip ahead in steps. The belief tool is 1 step, the story
 * is 1 step. I need a button only on the preview page that allows me to move on").
 * Inside a tool: marks that tool done and goes back to the map. On the map: marks the next open tool done.
 * Before the map (his note, 2026-12-21: "i still do not see the skip function"): moves one screen on; a screen that
 * needs an answer gets its first choice picked first (the first addiction, the first way of taking it).
 * It changes only this phone's saved answers (localStorage "qf4"), then reloads; the page then counts the tool as done
 * the same way as after its last Next (map tick, XP).
 */
;(() => {
  const KEY = "qf4"
  const read = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "null")
    } catch {
      return null
    }
  }
  const st = document.createElement("style")
  st.textContent = `#pvs-btn{position:fixed;top:calc(62% - 52px);right:0;z-index:2147483000;width:24px;height:44px;
    border-radius:10px 0 0 10px;border:1px solid #fff8;border-right:0;background:#1c7ed6;color:#fff;font:700 13px/44px system-ui;
    opacity:.85;box-shadow:0 1px 4px #0005;padding:0}#pvs-btn[hidden]{display:none}`
  document.head.append(st)
  const btn = document.createElement("button")
  btn.id = "pvs-btn"
  btn.type = "button"
  btn.textContent = "⏭"
  document.body.append(btn)

  // what a tap would skip: the open tool, on the map the first open tool not done yet, before the map the screen
  function target() {
    const s = read() || {}
    if (s.tool) return s.tool
    if (s.at === "menu") {
      const row = document.querySelector(".mrow[data-tool]:not(.soon):not(.tdone)")
      return row ? row.dataset.tool : null
    }
    return "screen"
  }
  function paint() {
    const t = target()
    btn.hidden = !t
    btn.setAttribute("aria-label", t ? `Skip this step: ${t} (preview only)` : "Skip (preview only)")
  }
  btn.onclick = () => {
    const t = target()
    const s = read()
    // before the map (what you quit, how, why, amounts): no addiction yet picks the first one, then the page's own Next
    if (t === "screen") {
      const heading = () => (document.querySelector(".app h1, .app h2") || {}).textContent || ""
      const h = heading()
      // a screen that needs an answer: pick its first choice when none is picked (the page may move on by itself)
      const choices = [...document.querySelectorAll(".app .tile, .app .chip")].filter((c) => c.offsetParent)
      if (choices.length && !choices.some((c) => c.getAttribute("aria-pressed") === "true")) choices[0].click()
      setTimeout(() => {
        if (heading() === h && typeof window.go === "function") window.go(1)
        setTimeout(paint, 400)
      }, 1200)
      return
    }
    if (!t || !s) return paint()
    s.seen = s.seen && typeof s.seen === "object" ? s.seen : {}
    s.seen[t] = true
    s.tool = null
    s.at = "menu"
    localStorage.setItem(KEY, JSON.stringify(s))
    location.reload()
  }
  paint()
  setInterval(paint, 700)
})()

/*
 * Phone or browser view, preview only (his ask, 2026-12-21: "let me switch between phone and browser, so i can test
 * both"). On a computer at full width: a small switch at the bottom left. Phone view is served by preview.mjs
 * (preview-view.html), which holds its own switch; inside that frame and on real phones this one is not shown.
 */
;(() => {
  if (window !== window.top || innerWidth < 700) return
  const st = document.createElement("style")
  st.textContent = `#pvv{position:fixed;left:10px;bottom:10px;z-index:2147483000;display:flex;gap:4px}
    #pvv button{border:1px solid #666;background:#1d1d1d;color:#ddd;border-radius:14px;padding:5px 10px;font:600 12px system-ui;
    cursor:pointer;opacity:.85}`
  document.head.append(st)
  const bar = document.createElement("div")
  bar.id = "pvv"
  bar.innerHTML = '<button type="button" data-v="phone">📱 Phone</button><button type="button" data-v="small">📱 Small phone</button>'
  bar.querySelectorAll("button").forEach((b) => {
    b.onclick = () => {
      document.cookie = "pvv=" + b.dataset.v + "; Path=/; Max-Age=31536000; SameSite=Lax"
      location.reload()
    }
  })
  document.body.append(bar)
})()

/*
 * Back to the list of changes, preview only: a green tab under the notes tab, shown when the preview holds changes that
 * wait for his yes (/changes). Inside the phone frame it leaves the frame.
 */
;(async () => {
  if (!(await fetch("/__preview/changes", { cache: "no-store" })).ok) return
  const a = document.createElement("a")
  a.id = "pvc-btn"
  a.href = "/changes"
  a.target = "_top"
  a.textContent = "✓"
  a.setAttribute("aria-label", "Back to the changes that wait for your yes (preview only)")
  a.style.cssText = `position:fixed;top:calc(62% + 52px);right:0;z-index:2147483000;width:24px;height:44px;border-radius:10px 0 0 10px;
    border:1px solid #fff8;border-right:0;background:#2b8a3e;color:#fff;font:700 14px/44px system-ui;text-align:center;text-decoration:none;opacity:.85`
  document.body.append(a)
})()

/*
 * Before / After, preview only (his ask, 2026-12-26: "where do i see specifically the changes made"): a switch on the
 * left edge, in the page's margin so it covers no button. Before = the page without the waiting changes. Both open on
 * the same screen with the same answers. Back on After he is where he was, unless he moved on in Before.
 */
;(async () => {
  if (!(await fetch("/__preview/changes", { cache: "no-store" })).ok) return
  const KEY = "qf4", FROM = "preview-before", TAB = "preview-tab"
  const OPEN_TAB = ".app [role=tab][aria-selected=true]"
  const old = /(?:^|;\s*)pvb=1/.test(document.cookie)
  const at = (json) => {
    try {
      const s = JSON.parse(json) || {}
      return (s.tool || "") + " " + (s.at || "")
    } catch {
      return ""
    }
  }
  const bar = document.createElement("div")
  bar.id = "pvb"
  bar.setAttribute("role", "group")
  bar.setAttribute("aria-label", "Before or after the waiting changes (preview only)")
  bar.innerHTML = `<button type="button" aria-pressed="${old}">Before</button><button type="button" aria-pressed="${!old}">After</button>`
  const st = document.createElement("style")
  st.textContent = `#pvb{position:fixed;left:0;top:calc(62% - 52px);z-index:2147483000;display:flex;flex-direction:column;border:1px solid #fff8;
    border-left:0;border-radius:0 10px 10px 0;overflow:hidden;box-shadow:0 1px 4px #0005}
    #pvb button{writing-mode:vertical-rl;transform:rotate(180deg);width:17px;height:74px;padding:0;border:0;background:#1d1d1d;color:#ddd;
    font:700 11px/17px system-ui;text-align:center;cursor:pointer}
    #pvb button[aria-pressed=true]{background:#fff;color:#111}
    #pvb-new{position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:2147483002;width:max-content;max-width:92vw;background:#fff;
    color:#111;font:600 14px/1.3 system-ui;padding:8px 14px;border-radius:12px;box-shadow:0 2px 10px #0008}`
  document.head.append(st)
  document.body.append(bar)

  const read = () => {
    try {
      return JSON.parse(sessionStorage.getItem(FROM) || "null")
    } catch {
      return null
    }
  }
  const flip = (toOld) => {
    if (toOld === old) return
    const now = localStorage.getItem(KEY)
    const from = read()
    if (toOld) sessionStorage.setItem(FROM, JSON.stringify({ answers: now }))
    else {
      if (from && from.answers && at(now) === from.landed) localStorage.setItem(KEY, from.answers)
      sessionStorage.removeItem(FROM)
    }
    const tab = document.querySelector(OPEN_TAB)
    if (tab) sessionStorage.setItem(TAB, tab.textContent)
    document.cookie = `pvb=${toOld ? 1 : 0}; Path=/; Max-Age=86400; SameSite=Lax`
    location.reload()
  }
  const [b, a] = bar.querySelectorAll("button")
  b.onclick = () => flip(true)
  a.onclick = () => flip(false)

  // The page does not save which tab was open (Until day 1): open it again.
  const tab = sessionStorage.getItem(TAB)
  sessionStorage.removeItem(TAB)
  if (tab) [...document.querySelectorAll(".app [role=tab]")].find((x) => x.textContent === tab)?.click()

  // Just switched to Before: remember where it opened. A tool main does not have yet opens the old page on its first
  // question (no "Menu > tool" line on top); then show the old map instead, and say why.
  const from = old && read()
  if (from && from.landed === undefined) {
    setTimeout(() => {
      const now = localStorage.getItem(KEY)
      const s = JSON.parse(now || "{}")
      const keep = () => sessionStorage.setItem(FROM, JSON.stringify(from))
      if (s.tool && !/menu/i.test((document.querySelector(".app .phname") || {}).textContent || "")) {
        localStorage.setItem(KEY, JSON.stringify({ ...s, tool: null, at: "menu" }))
        from.isNew = true
        keep()
        return location.reload()
      }
      from.landed = at(now)
      keep()
      if (!from.isNew) return
      const d = document.createElement("div")
      d.id = "pvb-new"
      d.setAttribute("role", "status")
      d.textContent = "This tool is new, so Before shows the old map."
      document.body.append(d)
      setTimeout(() => d.remove(), 6000)
    }, 600)
  }
})()
