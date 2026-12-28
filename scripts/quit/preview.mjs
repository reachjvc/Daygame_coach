#!/usr/bin/env node
/**
 * The quit page's private preview (his ask, 2026-12-21: shipping every small change "feels like a bunch of
 * unnecessary work when this is just a prototype"; "can we make sure it is always like the live version?";
 * notes "on this preview version, without it being on the live version").
 *
 *   npm run quit:preview            serves this checkout's quit page on http://localhost:4310/quit
 *
 * What it does:
 *   - Rebuilds the page (scripts/quit/build-page.mjs) whenever a file in src/quit/ changes; an open page reloads itself.
 *   - Stays like live: every minute it fetches GitHub's main and moves this checkout onto it (fast-forward, or a
 *     rebase of this branch's own commits). It never touches uncommitted work; then it says "behind live" instead.
 *   - Adds a notes button to the page it serves (scripts/quit/preview-notes.js). The button is never in the
 *     built file, so it can never reach the live site. Notes go to ~/research/quit-preview/notes.jsonl, each with
 *     where it was written (tool, screen, what was tapped or selected) and a copy of the screen in shots/<id>.html.
 *   - Answers every /api/ call with 401, so the preview never writes to the live database: answers stay in the phone.
 *   - Phone view (his ask, 2026-12-21): on a computer, a switch at the bottom left shows the page in a phone-sized
 *     frame (390x844 or a small 360x640) or full width. The choice is the "pvv" cookie; the frame is preview-view.html.
 *   - Needs a key: open /quit?k=<key> once (the key is in ~/.cache/daygame-research/quit-preview/key); without it, 404.
 *   - With QUIT_WAITING=1 (his ask, 2026-12-26: look first, then it goes live) it shows main plus every change that waits
 *     for his yes, and /changes lists them with Show me, Yes and Not yet (scripts/quit/waiting.mjs). Run it from the
 *     worktree waiting/repo, which it makes again whenever main or a waiting branch moves.
 *   - /changes/all?b=<branch> (his ask, 2026-12-28) shows that change's screen for every addiction side by side
 *     (preview-all.html). Each phone is /quit?demo=<n>: the page with made-up answers kept in memory, never in his own.
 *   - Before / After (his ask, 2026-12-26): with the cookie "pvb" on 1 it serves main's page, without the waiting
 *     changes. The switch is on the page's left edge (preview-notes.js).
 * The phone link comes from a tunnel (ngrok) to this port, started next to this server: docs/tech/shipping.md.
 */
import { execFile } from "node:child_process"
import { randomBytes } from "node:crypto"
import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync, watch, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { combine, say, waiting } from "./waiting.mjs"

const run = promisify(execFile)
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const PORT = Number(process.env.QUIT_PREVIEW_PORT || 4310)
const HOME = os.homedir()
const KEY_FILE = path.join(HOME, ".cache/daygame-research/quit-preview/key")
const NOTES_DIR = path.join(HOME, "research/quit-preview")
const NOTES = path.join(NOTES_DIR, "notes.jsonl")
const SHOTS = path.join(NOTES_DIR, "shots")
const PAGE = path.join(ROOT, "public/quit-tool.html")
const NOTES_JS = path.join(ROOT, "scripts/quit/preview-notes.js")
const WAITING = process.env.QUIT_WAITING === "1"
const CHANGES_HTML = path.join(path.dirname(fileURLToPath(import.meta.url)), "preview-changes.html")
const ALL_HTML = path.join(path.dirname(CHANGES_HTML), "preview-all.html")
const VIEW_HTML = path.join(ROOT, "scripts/quit/preview-view.html")
/** Demo mode: this phone's answers come from the page around it (preview-all.html) and stay in memory. */
const DEMO = `<script>(() => {
  const store = (start) => {
    const m = new Map(Object.entries(start))
    return { getItem: (k) => m.get(String(k)) ?? null, setItem: (k, v) => void m.set(String(k), String(v)), removeItem: (k) => void m.delete(String(k)), clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size } }
  }
  const give = (name, value) => Object.defineProperty(window, name, { value, configurable: true })
  give("localStorage", store({ qf4: parent.demoAnswers(location.hash.slice(1)) }))
  give("sessionStorage", store({ "quit-coach": "1", "quit-offer": "1" }))
})()</script><style>#pvs-btn,#pvc-btn,#pvv,#pvb{display:none!important}</style>`
/** Phone sizes for the phone view: a common phone, and a small one (every screen must fit both). */
const VIEWS = { phone: [390, 844], small: [360, 640] }

mkdirSync(path.dirname(KEY_FILE), { recursive: true })
mkdirSync(NOTES_DIR, { recursive: true })
if (!existsSync(KEY_FILE)) writeFileSync(KEY_FILE, randomBytes(9).toString("base64url") + "\n", { mode: 0o600 })
const KEY = readFileSync(KEY_FILE, "utf8").trim()

/** What the page shows about itself: its build number and how it stands next to live. */
const state = { version: Date.now(), live: "checking", error: "" }

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)

let building = null
let again = false
async function build() {
  if (building) {
    again = true
    return building
  }
  building = run("node", [path.join(ROOT, "scripts/quit/build-page.mjs")], { cwd: ROOT })
    .then(() => {
      state.error = ""
      state.version = Date.now()
      log("built")
    })
    .catch((e) => {
      state.error = String(e.stderr || e.message).split("\n").slice(0, 3).join(" ")
      state.version = Date.now()
      log("build failed:", state.error)
    })
    .finally(() => {
      building = null
      if (again) {
        again = false
        build()
      }
    })
  return building
}

let timer = null
watch(path.join(ROOT, "src/quit"), { recursive: true }, () => {
  clearTimeout(timer)
  timer = setTimeout(build, 300)
})
watch(NOTES_JS, () => {
  state.version = Date.now()
})

const git = (...args) => run("git", args, { cwd: ROOT }).then((r) => r.stdout.trim())

/** Main plus every waiting change, made again when main or one of the branches moved. */
let made = ""
let off = {}
async function followWaiting() {
  try {
    await git("fetch", "-q", "origin", "main")
    const list = waiting()
    const now = [await git("rev-parse", process.env.WAITING_BASE || "origin/main"), ...list.map((w) => w.branch + w.print)].join(" ")
    if (now === made) return
    off = combine(ROOT, "waiting", list.map((w) => w.branch))
    made = now
    state.live = `live + ${list.length - Object.keys(off).length} waiting`
    log("made again:", state.live, Object.keys(off).length ? `left off ${JSON.stringify(off)}` : "")
  } catch (e) {
    state.live = "could not add the waiting changes"
    log("waiting:", String(e.stderr || e.message).split("\n")[0])
  }
}

/** A file as main has it, without the waiting changes: what "Before" shows. Null when main has no such file. */
const olds = new Map()
let oldSha = ""
async function before(file) {
  const sha = await git("rev-parse", process.env.WAITING_BASE || "origin/main")
  if (sha !== oldSha) {
    olds.clear()
    oldSha = sha
  }
  if (!olds.has(file)) {
    const r = run("git", ["show", `${sha}:${file}`], { cwd: ROOT, encoding: "buffer", maxBuffer: 64 * 1024 * 1024 })
    olds.set(file, r.then((x) => x.stdout, () => null))
  }
  return olds.get(file)
}

/** Moves this checkout onto GitHub's main when that is safe; otherwise only says how far apart they are. */
async function followLive() {
  try {
    await git("fetch", "-q", "origin", "main")
    const dirty = (await git("status", "--porcelain", "--untracked-files=no"))
      .split("\n")
      .filter((l) => l && !l.endsWith("public/quit-tool.html"))
    const [ahead, behind] = (await git("rev-list", "--left-right", "--count", "HEAD...origin/main")).split(/\s+/).map(Number)
    if (behind > 0 && dirty.length === 0) {
      await git("checkout", "-q", "--", "public/quit-tool.html").catch(() => {})
      if (ahead === 0) await git("merge", "-q", "--ff-only", "origin/main")
      else
        await git("rebase", "-q", "origin/main").catch(async (e) => {
          await git("rebase", "--abort").catch(() => {})
          throw e
        })
      log("moved onto live main")
      await build()
      return followLive()
    }
    const b = Number(await git("rev-list", "--count", "HEAD..origin/main"))
    // only changes to the page count; the preview's own files (scripts/quit/preview*) are not on the page
    const pageCommits = Number(await git("rev-list", "--count", "origin/main..HEAD", "--", "src/quit", "public"))
    const pageDirty = dirty.some((l) => /src\/quit|public\//.test(l))
    const changes = pageCommits + (pageDirty ? 1 : 0)
    state.live = b > 0 ? "behind live" : changes === 0 ? "same as live" : "live + your changes"
  } catch (e) {
    state.live = "could not check live"
    log("follow live:", String(e.stderr || e.message).split("\n")[0])
  }
}

function readNotes() {
  if (!existsSync(NOTES)) return []
  const all = readFileSync(NOTES, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l))
  const gone = new Set(all.filter((n) => n.removed).map((n) => n.removed))
  return all.filter((n) => !n.removed && !gone.has(n.id))
}

function body(req, limit = 20000) {
  return new Promise((resolve, reject) => {
    let s = ""
    req.on("data", (c) => {
      s += c
      if (s.length > limit) reject(new Error("too big"))
    })
    req.on("end", () => resolve(s))
  })
}

const TYPES = { ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml",
  ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" }

const send = (res, code, text, type = "text/plain; charset=utf-8") => {
  res.writeHead(code, { "content-type": type, "cache-control": "no-store", "x-robots-tag": "noindex" })
  res.end(text)
}

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x")
  const cookieOk = (req.headers.cookie || "").split(/;\s*/).includes("pv=" + KEY)
  if (url.searchParams.get("k") === KEY) {
    res.writeHead(302, {
      "set-cookie": `pv=${KEY}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax; Secure`,
      location: url.pathname,
    })
    return res.end()
  }
  if (!cookieOk) return send(res, 404, "Not found")
  const showOld = WAITING && /(?:^|;\s*)pvb=1/.test(req.headers.cookie || "")

  try {
    if (url.pathname === "/__preview/state") return send(res, 200, JSON.stringify(state), "application/json")
    if (url.pathname === "/__preview/notes.js") return send(res, 200, readFileSync(NOTES_JS), TYPES[".js"])
    if (url.pathname === "/__preview/notes" && req.method === "GET")
      return send(res, 200, JSON.stringify(readNotes()), "application/json")
    if (url.pathname === "/__preview/notes" && req.method === "POST") {
      const n = JSON.parse(await body(req, 3_000_000))
      const note = n.removed
        ? { removed: String(n.removed), at: new Date().toISOString() }
        : {
            id: randomBytes(6).toString("hex"),
            at: new Date().toISOString(),
            screen: String(n.screen || "").slice(0, 300),
            step: String(n.step || "").slice(0, 100),
            words: String(n.words || "").slice(0, 2000),
            note: String(n.note || "").slice(0, 5000),
            like: !!n.like,
            phone: String(n.phone || "").slice(0, 40),
            // where it was written, recorded by the page itself (preview-notes.js): no typing needed
            place: String(n.place || "").slice(0, 300),
            tool: String(n.tool || "").slice(0, 60),
            stage: String(n.stage || "").slice(0, 100),
            add: String(n.add || "").slice(0, 40),
            aim: String(n.aim || "").slice(0, 300),
            view: String(n.view || "").slice(0, 20),
          }
      // a copy of the screen as it was: shots/<id>.html (the page's .app only; the page's styles are not in it)
      if (!n.removed && n.snap) {
        mkdirSync(SHOTS, { recursive: true })
        writeFileSync(path.join(SHOTS, note.id + ".html"), String(n.snap).slice(0, 2_000_000))
        note.shot = "shots/" + note.id + ".html"
      }
      appendFileSync(NOTES, JSON.stringify(note) + "\n")
      return send(res, 200, JSON.stringify(note), "application/json")
    }
    if (WAITING && url.pathname === "/changes") return send(res, 200, readFileSync(CHANGES_HTML), "text/html; charset=utf-8")
    if (WAITING && url.pathname === "/changes/all") return send(res, 200, readFileSync(ALL_HTML), "text/html; charset=utf-8")
    if (WAITING && url.pathname === "/quit" && url.searchParams.has("demo")) {
      if (building) await building
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "private, max-age=3600", "x-robots-tag": "noindex" })
      return res.end(readFileSync(PAGE, "utf8").replace("<head>", () => "<head>" + DEMO) + '\n<script src="/__preview/notes.js" defer></script>\n')
    }
    if (WAITING && url.pathname === "/__preview/changes" && req.method === "GET")
      return send(res, 200, JSON.stringify(waiting().map((w) => ({ ...w, off: !!off[w.branch] }))), "application/json")
    if (WAITING && url.pathname === "/__preview/changes" && req.method === "POST") {
      say(JSON.parse(await body(req)))
      return send(res, 200, "{}", "application/json")
    }
    // The coach page's form: the preview answers "sent" so he can see the last screen, and stores nothing.
    if (url.pathname === "/api/quit/coach" && req.method === "POST") return send(res, 200, '{"sent":true}', "application/json")
    if (url.pathname.startsWith("/api/")) return send(res, 401, '{"error":"preview: nothing is saved online"}', "application/json")
    if (url.pathname === "/" || url.pathname === "/quit") {
      // phone view on a computer: the page inside a phone-sized frame (preview-view.html), chosen by the "pvv" cookie
      const view = ((req.headers.cookie || "").match(/(?:^|;\s*)pvv=(\w+)/) || [])[1]
      if (VIEWS[view] && url.searchParams.get("in") !== "1") {
        const [w, h] = VIEWS[view]
        const html = readFileSync(VIEW_HTML, "utf8").replaceAll("@@w@@", w).replaceAll("@@h@@", h).replaceAll("@@view@@", view)
        return send(res, 200, html, "text/html; charset=utf-8")
      }
      if (building) await building
      // the built page has no </body>; a script at its very end runs last, after the page's own
      // "Talk to a coach" is hidden on the live page until he says go (src/quit/page/js/22-coach.js); his preview shows it.
      const old = showOld ? await before("public/quit-tool.html") : null
      const page =
        (old ? old.toString("utf8") : readFileSync(PAGE, "utf8")).replace("<head>", "<head><script>try{sessionStorage.setItem('quit-coach','1')}catch(e){}</script>") +
        '\n<script src="/__preview/notes.js" defer></script>\n'
      return send(res, 200, page, "text/html; charset=utf-8")
    }
    const file = path.join(ROOT, "public", path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, ""))
    // the page's own scripts belong to its version too
    const old = showOld && /\.(js|css|json)$/.test(file) ? await before(path.relative(ROOT, file)) : null
    if (old) return send(res, 200, old, TYPES[path.extname(file)])
    if (file.startsWith(path.join(ROOT, "public")) && existsSync(file) && statSync(file).isFile())
      return send(res, 200, readFileSync(file), TYPES[path.extname(file)] || "application/octet-stream")
    return send(res, 404, "Not found")
  } catch (e) {
    log("error:", e.message)
    return send(res, 500, "Preview error: " + e.message)
  }
}).listen(PORT, "127.0.0.1", () => log(`quit preview on http://localhost:${PORT}/quit?k=${KEY}`))

const follow = WAITING ? followWaiting : followLive
await build()
await follow()
setInterval(follow, 60_000)
