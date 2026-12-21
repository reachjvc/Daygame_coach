/*
 * Notes on the quit page's private preview (his ask, 2026-12-21). Only scripts/quit/preview.mjs adds this script to
 * the page it serves; the built page (public/quit-tool.html) never holds it, so it can never show on the live site.
 *
 * A small round button, top right. Select words first (optional), then tap it: write a note, or give a thumbs up.
 * Each note keeps the screen it was written on and the words picked. Notes of this screen are listed under the box;
 * words with a note are marked on the page. The page reloads itself after each rebuild (never while the box is open).
 */
(() => {
  const css = `
  #pvn-btn{position:fixed;top:62%;right:0;z-index:2147483000;width:24px;height:44px;border-radius:10px 0 0 10px;border:1px solid #fff8;
    border-right:0;background:#e8590c;color:#fff;font:600 14px/44px system-ui;opacity:.85;box-shadow:0 1px 4px #0005;padding:0}
  #pvn-btn b{position:absolute;top:-8px;left:-8px;min-width:16px;height:16px;border-radius:8px;background:#111;
    font:700 10px/16px system-ui;color:#fff}
  #pvn-btn.err{background:#c92a2a;opacity:.9}
  #pvn{position:fixed;left:0;right:0;bottom:0;z-index:2147483001;background:#fff;color:#111;max-height:80dvh;overflow:auto;
    border-radius:14px 14px 0 0;box-shadow:0 -4px 24px #0004;padding:12px 14px calc(14px + env(safe-area-inset-bottom));
    font:15px/1.4 system-ui;max-width:560px;margin:0 auto}
  #pvn[hidden]{display:none}
  #pvn .top{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:#666}
  #pvn .scr{font-weight:600;margin:4px 0 8px}
  #pvn q{display:block;background:#fff3bf;padding:6px 8px;border-radius:6px;margin-bottom:8px;font-size:14px}
  #pvn q button{float:right;border:0;background:none;font-size:14px}
  #pvn textarea{width:100%;box-sizing:border-box;min-height:84px;font:16px/1.4 system-ui;padding:8px;border:1px solid #ccc;border-radius:8px;background:#fff!important;color:#111!important}
  #pvn .row{display:flex;gap:8px;margin-top:8px}
  #pvn .row button{flex:1;padding:10px;border-radius:8px;border:1px solid #111;background:#fff;font:600 15px system-ui;color:#111}
  #pvn .row .save{background:#111;color:#fff}
  #pvn .old{margin-top:12px;border-top:1px solid #eee;padding-top:8px;font-size:14px}
  #pvn .old div{padding:6px 0;border-bottom:1px solid #f1f1f1}
  #pvn .old small{color:#888}
  #pvn .old .x{float:right;border:0;background:none;color:#888;font-size:13px}
  #pvn .err{color:#c92a2a;font-size:13px}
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
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])

  // phones drop the selection when a button is tapped, so the last one is kept for a while
  document.addEventListener("selectionchange", () => {
    const s = String(window.getSelection() || "").trim()
    if (s && !box.contains(window.getSelection().anchorNode)) {
      words = s.slice(0, 2000)
      pickedAt = Date.now()
    }
  })

  function screen() {
    const app = document.querySelector(".app") || document.body
    const h = app.querySelector(".scr h1, .scr h2, .scr h3, h1, h2")
    return (h ? h.textContent : document.title).trim().replace(/\s+/g, " ").slice(0, 200)
  }
  function step() {
    const s = document.querySelector(".app .stepn, .app .crumbs, .app .phname")
    return s ? s.textContent.trim().replace(/\s+/g, " ").slice(0, 100) : ""
  }

  function mark() {
    const here = notes.filter((n) => n.screen === screen() && n.words)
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
    } catch {
      // server away: keep the notes shown before
    }
    count()
    mark()
  }

  function open() {
    const fresh = Date.now() - pickedAt < 60000 ? words : ""
    const here = notes.filter((n) => n.screen === screen()).reverse()
    box.innerHTML = `
      <div class="top"><span>Preview only · ${esc(state.live || "")}</span><button type="button" class="close" style="border:0;background:none;font-size:18px">✕</button></div>
      ${state.error ? `<div class="err">The last change did not build: ${esc(state.error)}</div>` : ""}
      <div class="scr">${esc(screen())}</div>
      ${fresh ? `<q>${esc(fresh)}<button type="button" class="drop" aria-label="Drop these words">✕</button></q>` : ""}
      <textarea placeholder="Your note on ${fresh ? "these words" : "this screen"}"></textarea>
      <div class="row"><button type="button" class="like">👍</button><button type="button" class="save">Save note</button></div>
      <div class="old">${here.length ? "" : "<small>No notes on this screen yet.</small>"}${here
        .map(
          (n) =>
            `<div><button type="button" class="x" data-id="${n.id}">remove</button>${n.like ? "👍 " : ""}${
              n.words ? `<q>${esc(n.words)}</q>` : ""
            }${esc(n.note)} <small>${new Date(n.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></div>`,
        )
        .join("")}</div>`
    box.hidden = false
    let picked = fresh
    const ta = box.querySelector("textarea")
    box.querySelector(".close").onclick = () => (box.hidden = true)
    const drop = box.querySelector(".drop")
    if (drop) drop.onclick = () => {
      picked = ""
      drop.parentElement.remove()
    }
    const save = async (like) => {
      const note = ta.value.trim()
      if (!note && !like) return ta.focus()
      await fetch("/__preview/notes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ screen: screen(), step: step(), words: picked, note, like, phone: `${innerWidth}x${innerHeight}` }),
      })
      words = ""
      pickedAt = 0
      await load()
      open()
    }
    box.querySelector(".save").onclick = () => save(false)
    box.querySelector(".like").onclick = () => save(true)
    box.querySelectorAll(".x").forEach((x) => {
      x.onclick = async () => {
        await fetch("/__preview/notes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ removed: x.dataset.id }) })
        await load()
        open()
      }
    })
  }
  btn.onclick = () => (box.hidden ? open() : (box.hidden = true))

  // new screen: new count and marks
  let last = ""
  new MutationObserver(() => {
    const s = screen()
    if (s !== last) {
      last = s
      count()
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
