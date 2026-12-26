/*
 * "Tools for quitting": where the page's answers are kept, and saving them only
 * when the person asks (his ask, 2026-12-17: "a user should see a button, that
 * will have them make an account and then save the data, and we shouldnt save
 * it unless they want. I do not want a note that they can see all the time."
 * Plan: Plans/save-with-consent.md).
 *
 * The quit page (public/quit-tool.html, built outside this repo) keeps its
 * answers in localStorage under keys that start with "qf". This script loads
 * first, in the page's <head>, and decides where those keys really live:
 *   - Until the person chooses (mode "tab"): in this tab only (sessionStorage).
 *     Reloading keeps them; closing the tab ends them. Nothing reaches us.
 *   - "phone": they asked to keep them on this phone (localStorage). Nothing
 *     reaches us.
 *   - "account": they made an account and ticked the box, from the sign-up on
 *     (the email link opens a new tab, which must find what was answered since).
 *     A copy stays on the phone, and the server keeps the account's copy (/api/quit/answers), which
 *     comes back on any device.
 * It adds a small "Save" button to the page's header. The sheet offers all three
 * ways, free either way. When the belief tool hands over the book, the page shows
 * its own "Your book is ready" (src/quit/page/js/51-book-ready.js), which opens
 * this sheet's sign-up, and asks here for the book to be emailed.
 *
 * After a sign-up this page keeps asking whether the email's link was tapped
 * (/api/quit/signup/check): the link often opens in another browser, and this one
 * then logs itself in with the password typed here, held in memory only.
 *
 * Its own keys: "qfmode" (localStorage: "phone" or "account"; absent = tab),
 * "qfsync" (beside the answers: who they belong to, the server's last save
 * time, unsent changes). Keys in sessionStorage without the "qf" prefix
 * ("quit-offer", "quit-want", "quit-reloaded") are never answers.
 * Rules for what the server accepts: src/quit/answers.ts. Tests:
 * tests/unit/quit/quitSave.test.ts (decide), tests/e2e/quit/tools-for-quitting.spec.ts.
 */
;(function () {
  "use strict"
  /** Tells the visitor count (src/quit/page/js/09-count.js) what happened; never more than the name of the step. */
  function counted(what) {
    try {
      if (window.QCount) window.QCount.act(what)
    } catch {
      // counting must never break saving
    }
  }

  var MODE = "qfmode"
  var SYNC = "qfsync"
  var OWN = /^qf[a-z0-9_-]{0,30}$/i
  var API = "/api/quit/answers"
  var WANTS = "quit-want"
  var RELOAD_GUARD = "quit-reloaded"
  var WAIT_MS = 800
  var PENDING_MS = 7 * 24 * 60 * 60 * 1000
  var RETRY_MS = [3000, 10000, 30000, 60000]

  /** The words next to the box. Same text as SITE_WORDING in src/shared/consentWordings.ts (a test checks). */
  var QUIT_WORDING_ID = "site-v1"
  var QUIT_WORDING =
    "Keep what I enter in the tools in my account. This can include health, habit and dating information. It stays private to me, and I can delete it any time."
  var AGE_LINE = "You must be 18 or older to make an account."

  /** A key holding the page's answers (sent to the server once saving is on). */
  function owned(key) {
    return typeof key === "string" && OWN.test(key) && key !== SYNC && key !== MODE
  }
  /** A key that moves with the answers between tab, phone and account. */
  function travels(key) {
    return owned(key) || key === SYNC
  }

  /**
   * What to do once the server has answered.
   *   meta:     this browser's bookkeeping: owner (the account the answers were
   *             last saved for; absent when never saved), pending + pendingEmail
   *             (a sign-up sent from this page, email not confirmed yet), sent (the
   *             fingerprint of the answers that sign-up carried) + pendingAt (when) + ticket (for asking whether it is confirmed) + confirmed, savedAt, dirty.
   *   hasLocal: this browser holds answers.
   *   server:   { account, email, consent, answers, savedAt } from GET /api/quit/answers.
   * Returns "push" (send ours), "pull" (take the server's), "clear" (drop
   * ours: they belong to an account that is no longer here, or whose saving
   * was turned off), "none" (in step), or "off" (no saving for this person).
   */
  function decide(meta, hasLocal, server) {
    var synced = typeof meta.owner === "string"
    if (!server.account || !server.consent) return synced ? "clear" : "off"
    if (synced && meta.owner !== server.account) return server.answers ? "pull" : hasLocal ? "clear" : "none"
    if (!synced) {
      // Signed up from this page: what was added here since is newer than the copy the sign-up kept. Only over that
      // very copy: an email that already had an account comes back to its own, older answers, which must stay.
      if (signedUpHere(meta, server) && meta.dirty && hasLocal && meta.sent === fingerprint(server.answers)) return "push"
      // Answers made here before this account had them: the account's saved copy wins if it has one.
      return holds(server.answers) ? "pull" : hasLocal ? "push" : "none"
    }
    // The server's copy changed since this browser last saw it (another device): it wins.
    if (server.answers && server.savedAt !== meta.savedAt) return "pull"
    if (meta.dirty) return "push"
    if (!server.answers && hasLocal) return "push"
    return "none"
  }

  /** True when a saved copy holds at least one answer (an emptied copy does not wipe a phone's answers). */
  function holds(answers) {
    return !!answers && typeof answers === "object" && Object.keys(answers).length > 0
  }

  /** A short mark of a set of answers, the same for the same answers in any order; null for none. */
  function fingerprint(answers) {
    if (!holds(answers)) return null
    var text = JSON.stringify(
      Object.keys(answers)
        .sort()
        .map(function (k) {
          return [k, answers[k]]
        }),
    )
    var h = 5381
    for (var i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0
    return text.length + "-" + h
  }

  /** True when this page sent the sign-up for the account now logged in (same email). */
  function signedUpHere(meta, server) {
    return (
      meta.pending === true &&
      typeof meta.pendingEmail === "string" &&
      typeof server.email === "string" &&
      meta.pendingEmail.trim().toLowerCase() === server.email.trim().toLowerCase()
    )
  }

  /** How long to wait before asking again whether the email's link was tapped; null: stop asking (coming back to the page asks once more). */
  function nextCheckIn(waitedMs) {
    if (waitedMs < 10 * 60000) return 4000
    if (waitedMs < 60 * 60000) return 30000
    return null
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { decide: decide, fingerprint: fingerprint, signedUpHere: signedUpHere, owned: owned, nextCheckIn: nextCheckIn, QUIT_WORDING: QUIT_WORDING, AGE_LINE: AGE_LINE }
    return
  }

  // ---- where the keys live ---------------------------------------------------

  var P = Storage.prototype
  var get0 = P.getItem
  var set0 = P.setItem
  var rem0 = P.removeItem
  var key0 = P.key
  var clear0 = P.clear
  var len0 = Object.getOwnPropertyDescriptor(P, "length").get

  var real
  try {
    real = window.localStorage
    get0.call(real, MODE)
  } catch {
    return // storage blocked: the page keeps answers in memory only, nothing to keep or save
  }

  /** This tab's store; a plain map if the browser offers none. */
  var tab = (function () {
    try {
      var s = window.sessionStorage
      get0.call(s, RELOAD_GUARD)
      return s
    } catch {
      var m = {}
      return {
        getItem: function (k) {
          return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null
        },
        setItem: function (k, v) {
          m[k] = String(v)
        },
        removeItem: function (k) {
          delete m[k]
        },
        keys: function () {
          return Object.keys(m)
        },
      }
    }
  })()
  var isStorage = function (s) {
    return s instanceof Storage
  }
  function sGet(s, k) {
    return isStorage(s) ? get0.call(s, k) : s.getItem(k)
  }
  function sSet(s, k, v) {
    try {
      if (isStorage(s)) set0.call(s, k, v)
      else s.setItem(k, v)
    } catch {
      // storage full: the next write tries again
    }
  }
  function sRem(s, k) {
    if (isStorage(s)) rem0.call(s, k)
    else s.removeItem(k)
  }
  function sKeys(s) {
    if (!isStorage(s)) return s.keys()
    var out = []
    for (var i = 0; i < len0.call(s); i++) out.push(key0.call(s, i))
    return out
  }

  var mode = get0.call(real, MODE)
  if (mode !== "phone" && mode !== "account") mode = "tab"

  /** Where the answers live now. */
  function here() {
    return mode === "tab" ? tab : real
  }

  /** Move the answers (and their bookkeeping) from one store to another. */
  function move(from, to) {
    if (from === to) return
    sKeys(from)
      .filter(travels)
      .forEach(function (k) {
        sSet(to, k, sGet(from, k))
        sRem(from, k)
      })
  }

  function setMode(next) {
    var from = here()
    mode = next
    move(from, here())
    if (next === "tab") rem0.call(real, MODE)
    else sSet(real, MODE, next)
    paint()
  }

  // Answers left on this phone before it asked (16-17 Dec 2026) stay for this tab only.
  if (mode === "tab") move(real, tab)

  // The page's own reads and writes of its keys (on localStorage) go where the
  // answers live now, and every change to an answer is noticed.
  function ours(store, key) {
    return store === real && travels(key)
  }
  var edits = 0
  P.getItem = function (k) {
    var key = String(k)
    return ours(this, key) ? sGet(here(), key) : get0.call(this, k)
  }
  P.setItem = function (k, v) {
    var key = String(k)
    if (!ours(this, key)) return set0.call(this, k, v)
    var val = String(v)
    var same = sGet(here(), key) === val
    sSet(here(), key, val)
    if (owned(key) && !same) changed()
  }
  P.removeItem = function (k) {
    var key = String(k)
    if (!ours(this, key)) return rem0.call(this, k)
    var had = sGet(here(), key) !== null
    sRem(here(), key)
    if (owned(key) && had) changed()
  }
  P.clear = function () {
    if (this !== real) return clear0.call(this)
    sKeys(here()).filter(travels).forEach(function (k) {
      sRem(here(), k)
    })
    clear0.call(this)
    if (mode !== "tab") sSet(real, MODE, mode)
    changed()
  }

  // ---- bookkeeping and the server copy ------------------------------------------

  function readMeta() {
    try {
      var m = JSON.parse(sGet(here(), SYNC) || "{}")
      return m && typeof m === "object" ? m : {}
    } catch {
      return {}
    }
  }
  function writeMeta(m) {
    sSet(here(), SYNC, JSON.stringify(m))
  }
  function snapshot() {
    var out = {}
    sKeys(here())
      .filter(owned)
      .forEach(function (k) {
        out[k] = sGet(here(), k)
      })
    return out
  }
  function sameAnswers(a, b) {
    var ka = Object.keys(a).sort()
    var kb = Object.keys(b).sort()
    if (ka.join("\n") !== kb.join("\n")) return false
    for (var i = 0; i < ka.length; i++) if (a[ka[i]] !== b[ka[i]]) return false
    return true
  }

  // A sign-up whose email was never confirmed ends after 7 days, as its copy on the server does: the answers go back
  // to this tab only, so they do not stay on a phone somebody else may use.
  ;(function () {
    var m = readMeta()
    if (mode !== "account" || !m.pending || Date.now() - m.pendingAt < PENDING_MS) return
    dropPending()
  })()

  /** Forget the sign-up that waits for its email; the answers live in this tab only again. */
  function dropPending() {
    sRem(here(), SYNC)
    setMode("tab")
  }

  var metaAtLoad = readMeta()
  var server = { account: null, consent: false } // what the server last said
  var syncing = false // the account's yes stands and the server's copy has been read
  var timer = null
  var sending = false
  var failures = 0
  var base = null
  var stopped = false
  var checkedAt = 0
  var refused = false // the server turned down a save for good (too big, or not answers): the button says so
  var reading = false // a read of the server's copy is on its way
  var retryTimer = null

  function changed() {
    edits++
    var m = readMeta()
    if (!m.dirty) {
      m.dirty = true
      writeMeta(m)
    }
    if (syncing) later(WAIT_MS)
  }

  function later(ms) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(push, ms)
  }

  function body() {
    return JSON.stringify({ answers: snapshot(), account: server.account, base: base })
  }

  function hopeless(status) {
    return status >= 400 && status < 500 && status !== 408 && status !== 409 && status !== 429
  }

  function push() {
    timer = null
    if (!syncing || stopped) return
    if (sending) return later(WAIT_MS)
    send(body(), false)
  }

  /**
   * One save. `closing`: the page is being hidden or closed, so the request must
   * outlive it; if the page stays, its answer is read like any other save, so
   * the next save starts from the copy the server now holds.
   */
  function send(b, closing) {
    sending = true
    var sentAt = edits
    var request = fetch(API, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: b,
      keepalive: closing,
      credentials: "same-origin",
    })
    request
      .then(function (res) {
        sending = false
        // Saving was switched off here (deleted) while this save was on its way: its answer changes nothing.
        if (!syncing || stopped) return
        // Signed in or out since, saving turned off elsewhere, or a newer copy: read again.
        if (res.status === 409 || res.status === 401 || res.status === 403) return start()
        if (hopeless(res.status)) {
          refused = true
          return paint()
        }
        if (!res.ok) throw new Error(String(res.status))
        return res.json().then(function (r) {
          if (!syncing || stopped) return
          failures = 0
          refused = false
          base = r.savedAt
          writeMeta({ owner: r.account, savedAt: r.savedAt, dirty: edits !== sentAt })
          if (edits !== sentAt) later(WAIT_MS)
          paint()
        })
      })
      .catch(function () {
        sending = false
        if (!syncing || stopped) return
        later(RETRY_MS[Math.min(failures++, RETRY_MS.length - 1)])
      })
  }

  function flush() {
    if (!syncing || stopped || sending || !readMeta().dirty) return
    var b = body()
    if (new Blob([b]).size > 60000) return
    if (timer) clearTimeout(timer)
    timer = null
    try {
      send(b, true)
    } catch {
      sending = false // the page is closing; the next visit sends what is left
    }
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") return flush()
    if (readMeta().pending) return checkSignup()
    // Back to a tab that sat open a while: another device may have saved, or the email link was tapped.
    if (!sending && !reading && Date.now() - checkedAt > 30000) start()
  })
  // Two windows side by side: no tab was hidden, only the focus came back.
  window.addEventListener("focus", function () {
    if (readMeta().pending) checkSignup()
  })
  // Another tab of this site chose where the answers live: show that copy here too.
  window.addEventListener("storage", function (e) {
    if (e.storageArea !== real) return
    // The email link was tapped in another tab, which now saves to the account: join it, with its answers.
    if (e.key === SYNC && mode === "account" && confirmedElsewhere(e.oldValue, e.newValue)) return reload()
    if (e.key !== MODE) return
    var next = e.newValue === "phone" || e.newValue === "account" ? e.newValue : "tab"
    if (next !== mode) reload()
  })
  window.addEventListener("pagehide", flush)

  /** The bookkeeping went from "waiting for the email" to "saved for an account". */
  function confirmedElsewhere(before, after) {
    try {
      return JSON.parse(before || "{}").pending === true && typeof JSON.parse(after || "{}").owner === "string"
    } catch {
      return false
    }
  }

  // ---- after a sign-up: has the link in the email been tapped? -------------------

  var typed = null // the password typed on this page's sign-up: in memory only, gone once logged in or the tab closes
  var askTimer = null
  var asking = false
  var askedFrom = Date.now()

  function askLater() {
    if (askTimer) clearTimeout(askTimer)
    askTimer = null
    var wait = nextCheckIn(Date.now() - askedFrom)
    if (wait !== null && readMeta().pending && readMeta().ticket) askTimer = setTimeout(checkSignup, wait)
  }

  function ask(withPassword) {
    var b = { ticket: readMeta().ticket }
    if (withPassword) b.password = typed
    return fetch("/api/quit/signup/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(b),
    }).then(function (res) {
      if (!res.ok) throw new Error(String(res.status))
      return res.json()
    })
  }

  function checkSignup() {
    if (asking || !readMeta().pending) return
    // A sign-up from before 26 Dec 2026 has no ticket: only a login in this browser can end its wait.
    if (!readMeta().ticket) return reading ? undefined : start()
    if (document.visibilityState === "hidden") return askLater()
    asking = true
    ask(false)
      .then(function (r) {
        return r.state === "confirmed" && typed !== null ? ask(true) : r
      })
      .then(function (r) {
        asking = false
        if (r.state === "in") {
          typed = null
          return start()
        }
        if (r.state === "confirmed") {
          // Confirmed, but this page cannot log itself in (it was reloaded since): the person types the password once.
          typed = null
          var m = readMeta()
          if (m.pending && !m.confirmed) {
            m.confirmed = true
            writeMeta(m)
            paint()
            if (sheet && sheet.waiting) renderPending()
          }
        }
        askLater()
      })
      .catch(function () {
        asking = false
        askLater()
      })
  }

  // ---- the book by email (src/quit/bookMail.ts) -----------------------------------

  var mailing = false

  /** True when this account can be sent its book: logged in, saving on, and the server can send email. */
  function canMailBook() {
    return mode === "account" && syncing && !stopped && server.canEmail === true
  }

  /** Emails the book. `again`: the person asked for it; otherwise it goes once per account. Resolves to true when sent. */
  function mailBook(again) {
    var make = window.QuitSave && window.QuitSave.book
    if (!canMailBook() || mailing || !make || (!again && server.bookSent)) return Promise.resolve(!again && server.bookSent === true)
    var book = make()
    if (!book) return Promise.resolve(false)
    mailing = true
    return fetch("/api/quit/book", {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ book: book, again: again }),
    }).then(
      function (res) {
        mailing = false
        if (res.ok) {
          server.bookSent = true
          counted("book:emailed")
        }
        return res.ok
      },
      function () {
        mailing = false
        return false
      },
    )
  }

  function apply(answers) {
    var s = here()
    sKeys(s)
      .filter(owned)
      .forEach(function (k) {
        if (!(k in answers)) sRem(s, k)
      })
    for (var k in answers) if (owned(k)) sSet(s, k, answers[k])
  }

  function reload() {
    try {
      var last = Number(sGet(tab, RELOAD_GUARD) || 0)
      if (Date.now() - last >= 10000) {
        sSet(tab, RELOAD_GUARD, String(Date.now()))
        location.reload()
        return
      }
    } catch {
      // no reload possible: same as one that may not happen
    }
    stopped = true
  }

  function start() {
    if (retryTimer) clearTimeout(retryTimer)
    retryTimer = null
    syncing = false
    reading = true
    fetch(API, { credentials: "same-origin", cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error(String(res.status))
        return res.json()
      })
      .then(function (s) {
        reading = false
        checkedAt = Date.now()
        // Another tab here moved the answers into the account while this read was on its way: show that copy, never
        // write this older one over it.
        if (mode === "tab" && get0.call(real, MODE) === "account") return reload()
        // Another tab here saved while this read was on its way: what came back is already old, so read again.
        var seen = readMeta()
        if (s.account && seen.owner === s.account && seen.savedAt && s.savedAt && Date.parse(s.savedAt) < Date.parse(seen.savedAt)) return start()
        server = s
        base = s.savedAt
        var waited = !!(metaAtLoad || readMeta()).pending
        var before = snapshot()
        var meta = metaAtLoad || readMeta()
        metaAtLoad = null
        var todo = decide(meta, Object.keys(before).length > 0, s)
        failures = 0
        if (todo === "off") {
          if (s.account && !s.consent && sGet(tab, WANTS)) {
            sRem(tab, WANTS)
            openSheet()
          }
          if (waited) askLater()
          return paint()
        }
        if (todo === "clear") {
          apply({})
          sRem(here(), SYNC)
          setMode("tab")
          if (!sameAnswers(before, snapshot())) reload()
          return paint()
        }
        // The account's yes stands: its answers live on this phone and on the server.
        sRem(tab, WANTS)
        if (mode !== "account") setMode("account")
        if (todo === "pull") {
          apply(s.answers)
          writeMeta({ owner: s.account, savedAt: s.savedAt, dirty: false })
          if (!sameAnswers(before, snapshot())) return reload()
        } else if (todo === "none") {
          writeMeta({ owner: s.account, savedAt: s.savedAt, dirty: false })
        } else {
          var m = readMeta()
          // The copy just read is the one being replaced. Without its time, another tab that reads before this save
          // lands would take that older copy over the newer answers.
          if (m.pending) writeMeta({ owner: s.account, savedAt: s.savedAt, dirty: true })
        }
        // What was read is now the starting point: only edits made from here on still need sending.
        if (todo === "pull" || todo === "none") edits = 0
        syncing = true
        if (todo === "push" || edits > 0) push()
        paint()
        if (waited && sheet && sheet.waiting) renderIn()
        mailBook(false)
      })
      .catch(function () {
        reading = false
        retryTimer = setTimeout(start, RETRY_MS[Math.min(failures++, RETRY_MS.length - 1)])
      })
  }

  // ---- the Save button and its sheet ---------------------------------------------

  var CLOUD =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.2 9.1 4.5 4.5 0 0 0 7 18z"/></svg>'
  var TICK =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'

  var CSS =
    ".qs-btn{position:relative;margin-left:auto;display:inline-flex;align-items:center;gap:5px;font:700 13px var(--f,system-ui);color:var(--ink,#e8e8e8);background:transparent;border:1px solid #4a5262;border-radius:999px;padding:5px 11px;cursor:pointer;white-space:nowrap;flex:none}" +
    ".qs-btn::before{content:'';position:absolute;inset:-7px -4px}" +
    ".qs-btn.qs-on{color:var(--ok,#4ade80);border-color:#2f6b45}" +
    ".qs-btn:focus-visible,.qs-sheet button:focus-visible,.qs-sheet input:focus-visible,.qs-sheet a:focus-visible{outline:2px solid var(--accent,#ff6b35);outline-offset:2px}" +
    ".qs-dim{position:fixed;inset:0;background:rgba(0,0,0,.3);z-index:2147483000}" +
    ".qs-sheet{position:fixed;left:0;right:0;bottom:0;margin:0 auto;max-width:520px;max-height:92dvh;overflow:auto;background:var(--card2,#171b22);color:var(--ink,#e8e8e8);border:1px solid var(--line,#323a46);border-bottom:0;border-radius:20px 20px 0 0;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));z-index:2147483001;font:15px/1.45 var(--f,system-ui);box-sizing:border-box}" +
    ".qs-sheet *{box-sizing:border-box}" +
    ".qs-grab{width:36px;height:4px;border-radius:4px;background:#3a414d;margin:0 auto 12px}" +
    ".qs-x{position:absolute;top:8px;right:8px;width:44px;height:44px;display:flex;align-items:center;justify-content:center;border:0;border-radius:999px;background:transparent;color:var(--muted,#a3abb8);font:400 26px/1 var(--f,system-ui);cursor:pointer}" +
    ".qs-sheet{transition:transform .2s ease}.qs-sheet.qs-drag{transition:none}" +
    ".qs-sheet h2{font-size:20px;line-height:1.2;margin:0 0 4px;padding-right:40px}" +
    ".qs-sheet:focus{outline:none}" +
    ".qs-sub{color:var(--muted,#a3abb8);font-size:14px;margin:0 0 14px}" +
    ".qs-free{color:var(--ok,#4ade80);font-weight:700}" +
    ".qs-opt{display:block;width:100%;text-align:left;background:var(--card,#1d222b);color:inherit;border:1px solid var(--line,#323a46);border-radius:14px;padding:12px 14px;margin:0 0 10px;font:inherit;cursor:pointer;min-height:56px}" +
    ".qs-opt b{display:block;font-size:16px}.qs-opt span{display:block;color:var(--muted,#a3abb8);font-size:13.5px;margin-top:2px}" +
    ".qs-main{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;border:0;border-radius:13px;background:var(--accent,#ff6b35);color:var(--accent-ink,#121212);font:700 16px var(--f,system-ui);cursor:pointer;margin-top:12px}" +
    ".qs-main[disabled]{opacity:.45;cursor:default}" +
    ".qs-quiet{display:flex;align-items:center;justify-content:center;width:100%;min-height:44px;border:0;background:transparent;color:var(--muted,#a3abb8);font:600 14px var(--f,system-ui);cursor:pointer;margin-top:4px;text-decoration:none}" +
    ".qs-link{color:var(--accent,#ff6b35)}" +
    ".qs-red{color:#f87171}" +
    ".qs-sheet label.qs-field{display:block;font-size:13px;color:var(--muted,#a3abb8);margin-top:10px}" +
    ".qs-sheet input[type=email],.qs-sheet input[type=password]{display:block;width:100%;margin-top:4px;min-height:44px;font:16px var(--f,system-ui);color:var(--ink,#e8e8e8);background:var(--app,#121212);border:1px solid var(--line,#323a46);border-radius:10px;padding:10px 12px}" +
    ".qs-tick{display:flex;gap:10px;align-items:flex-start;margin-top:14px;font-size:14px;line-height:1.45;cursor:pointer}" +
    ".qs-tick input{flex:none;width:22px;height:22px;margin:1px 0 0;accent-color:var(--accent,#ff6b35)}" +
    ".qs-small{font-size:12.5px;color:var(--muted,#a3abb8);margin:8px 0 0;text-align:center}" +
    ".qs-err{color:#fca5a5;font-size:14px;margin:10px 0 0}" +
    ".qs-row{display:flex;justify-content:space-between;align-items:center;gap:10px;border-bottom:1px solid var(--line,#323a46);padding:12px 2px;font-size:14.5px}"

  function el(tag, cls, text) {
    var e = document.createElement(tag)
    if (cls) e.className = cls
    if (text != null) e.textContent = text
    return e
  }

  /** The XP the page shows ("40 / 100 XP"), or 0. */
  function xp() {
    var n = document.querySelector(".w-num")
    var m = n && /(\d+)\s*\/\s*\d+\s*XP/.exec(n.textContent || "")
    return m ? Number(m[1]) : 0
  }

  function pendingEmail() {
    return readMeta().pendingEmail || null
  }

  function buttonLabel() {
    if (mode === "account" && syncing && refused) return { on: false, text: "Not saved" }
    if (mode === "account" && syncing) return { on: true, text: "Saved" }
    if (readMeta().pending) return { on: false, text: readMeta().confirmed ? "Log in" : "Check email" }
    if (mode === "phone") return { on: true, text: "On this phone" }
    return { on: false, text: "Save" }
  }

  function paint() {
    var row = document.querySelector("#app .ahead .arow")
    if (!row) return
    var b = row.querySelector(".qs-btn")
    if (!b) {
      b = el("button", "qs-btn")
      b.type = "button"
      b.setAttribute("data-testid", "save-button")
      b.addEventListener("click", function () {
        openSheet()
      })
      row.appendChild(b)
    }
    var l = buttonLabel()
    var html = (l.on ? TICK : CLOUD) + "<span></span>"
    if (b.getAttribute("data-label") !== l.text) {
      b.innerHTML = html
      b.lastChild.textContent = l.text
      b.setAttribute("data-label", l.text)
      b.classList.toggle("qs-on", l.on)
    }
  }

  var sheet = null
  var lastFocus = null

  function closeSheet() {
    if (!sheet) return
    sheet.dim.remove()
    sheet.box.remove()
    document.removeEventListener("keydown", onKey, true)
    sheet = null
    if (lastFocus && lastFocus.focus) lastFocus.focus()
  }
  function onKey(e) {
    if (e.key === "Escape") closeSheet()
  }

  /** The sheet; `why` is "offer" when the person has just closed their book. */
  function openSheet(why) {
    closeSheet()
    counted(why === "offer" ? "save:offered" : "save:opened")
    lastFocus = document.activeElement
    var dim = el("div", "qs-dim")
    var box = el("div", "qs-sheet")
    box.setAttribute("role", "dialog")
    box.setAttribute("aria-modal", "true")
    box.setAttribute("data-testid", "save-sheet")
    dim.addEventListener("click", closeSheet)
    swipeDownCloses(box)
    sheet = { dim: dim, box: box }
    document.body.append(dim, box)
    document.addEventListener("keydown", onKey, true)
    render(why)
  }

  /** Pulling the sheet down (more than 80 px, from its top or when not scrolled) closes it, as on any phone. */
  function swipeDownCloses(box) {
    var y0 = null
    var dy = 0
    box.addEventListener(
      "touchstart",
      function (e) {
        y0 = box.scrollTop <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null
        dy = 0
      },
      { passive: true },
    )
    box.addEventListener(
      "touchmove",
      function (e) {
        if (y0 === null) return
        dy = Math.max(0, e.touches[0].clientY - y0)
        box.classList.add("qs-drag")
        box.style.transform = dy ? "translateY(" + dy + "px)" : ""
      },
      { passive: true },
    )
    box.addEventListener("touchend", function () {
      if (y0 === null) return
      y0 = null
      box.classList.remove("qs-drag")
      if (dy > 80) return closeSheet()
      box.style.transform = ""
    })
  }

  function head(title, sub) {
    var box = sheet.box
    box.textContent = ""
    sheet.waiting = false
    box.append(el("div", "qs-grab"))
    var x = el("button", "qs-x", "\u00d7")
    x.type = "button"
    x.setAttribute("aria-label", "Close")
    x.setAttribute("data-testid", "save-close")
    x.addEventListener("click", closeSheet)
    box.append(x)
    var h = el("h2", "", title)
    h.id = "qs-title"
    box.setAttribute("aria-labelledby", "qs-title")
    box.append(h)
    if (sub) box.append(sub)
    return box
  }

  function freeLine(text) {
    var p = el("p", "qs-sub")
    p.append(el("span", "qs-free", "Free"), document.createTextNode(" " + text))
    return p
  }

  function render(why) {
    if (!sheet) return
    if (mode === "account" && syncing) return renderSaved()
    if (readMeta().pending) return renderPending()
    if (server.account && !server.consent) return renderAgree()
    renderChoices(why)
  }

  function titleFor(why) {
    var n = xp()
    if (why === "offer") return "Keep your book?"
    return n > 0 ? "Save your " + n + " XP and answers" : "Save your answers"
  }

  function renderChoices(why) {
    var box = head(
      titleFor(why),
      freeLine(why === "offer" ? "either way. Without saving, your answers are gone when you close this tab." : "either way. Pick how."),
    )
    var acct = el("button", "qs-opt")
    acct.type = "button"
    acct.append(el("b", "", "Make a free account"), el("span", "", mailsBook() ? "We email you your book. Your answers and XP on any phone or computer." : "Your answers and XP on any phone or computer."))
    acct.addEventListener("click", renderSignup)
    var phone = el("button", "qs-opt")
    phone.type = "button"
    if (mode === "phone") {
      phone.append(el("b", "", "Kept on this phone"), el("span", "", "Tap to keep them in this tab only again."))
      phone.addEventListener("click", function () {
        setMode("tab")
        render()
      })
    } else {
      phone.append(el("b", "", "Keep on this phone only"), el("span", "", "Nothing is sent to us. Gone if you clear your browser."))
      phone.addEventListener("click", function () {
        setMode("phone")
        counted("save:phone")
        closeSheet()
      })
    }
    var later = el("button", "qs-quiet", why === "offer" ? "Continue without saving" : "Not now")
    later.type = "button"
    later.addEventListener("click", closeSheet)
    box.append(acct, phone, later)
    // Focus the sheet, not a choice: no button looks picked before the person picks.
    box.tabIndex = -1
    box.focus({ preventScroll: true })
  }

  function tickBox(onChange) {
    var lab = el("label", "qs-tick")
    var box = el("input")
    box.type = "checkbox"
    box.id = "qs-agree"
    box.setAttribute("data-testid", "save-agree")
    box.addEventListener("change", onChange)
    lab.append(box, el("span", "", QUIT_WORDING))
    return { label: lab, input: box }
  }

  /** May the sign-up promise the book by email? Only when the server can send it. */
  function mailsBook() {
    return server.canEmail === true
  }

  function renderSignup() {
    var box = head(
      titleFor(),
      freeLine(mailsBook() ? "account. We keep your answers, and email you your book with your answers in it." : "account. Your answers come back on any phone you log in on."),
    )
    var form = el("form")
    form.noValidate = true
    var l1 = el("label", "qs-field", "Email")
    var email = el("input")
    email.type = "email"
    email.autocomplete = "email"
    email.id = "qs-email"
    l1.append(email)
    var l2 = el("label", "qs-field", "Password")
    var pass = el("input")
    pass.type = "password"
    pass.autocomplete = "new-password"
    pass.id = "qs-pass"
    l2.append(pass)
    var go = el("button", "qs-main", "Create free account and save")
    go.type = "submit"
    var tick = tickBox(sync)
    function sync() {
      go.disabled = !tick.input.checked
    }
    sync()
    var err = el("p", "qs-err")
    err.setAttribute("role", "alert")
    err.hidden = true
    var age = el("p", "qs-small", AGE_LINE)
    var login = el("a", "qs-quiet qs-link", "I have an account · Log in")
    login.href = "/auth/login?next=" + encodeURIComponent("/quit")
    login.addEventListener("click", function () {
      sSet(tab, WANTS, "1")
    })
    form.append(l1, l2, tick.label, go, err, age)
    form.addEventListener("submit", function (e) {
      e.preventDefault()
      if (!tick.input.checked) return
      err.hidden = true
      go.disabled = true
      go.textContent = "Making your account…"
      var tz = null
      try {
        tz = Intl.DateTimeFormat().resolvedOptions().timeZone || null
      } catch {
        tz = null
      }
      var address = email.value.trim()
      var password = pass.value
      var answers = snapshot()
      var sentAt = edits
      fetch("/api/quit/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: address, password: password, answers: answers, timezone: tz, consent: QUIT_WORDING_ID }),
      })
        .then(function (res) {
          return res.json().then(
            function (r) {
              return { ok: res.ok, r: r }
            },
            function () {
              return { ok: false, r: {} }
            },
          )
        })
        .then(function (x) {
          if (x.ok && x.r.pending) {
            counted("save:signup")
            writeMeta({ pending: true, pendingEmail: address, pendingAt: Date.now(), sent: fingerprint(answers), ticket: x.r.ticket, savedAt: null, dirty: edits !== sentAt })
            // The email link opens a new tab: it can only carry on from here if the answers are not in this tab alone.
            setMode("account")
            typed = password
            askedFrom = Date.now()
            askLater()
            return renderPending()
          }
          err.textContent = x.r.error || "Could not make your account. Try again."
          err.hidden = false
          go.textContent = "Create free account and save"
          sync()
        })
        .catch(function () {
          err.textContent = "No connection. Try again."
          err.hidden = false
          go.textContent = "Create free account and save"
          sync()
        })
    })
    box.append(form, login)
    email.focus()
  }

  function renderAgree() {
    var box = head(titleFor(), freeLine("to save. Your answers come back on any phone you log in on."))
    var go = el("button", "qs-main", "Save")
    go.type = "button"
    var tick = tickBox(function () {
      go.disabled = !tick.input.checked
    })
    go.disabled = true
    var err = el("p", "qs-err")
    err.setAttribute("role", "alert")
    err.hidden = true
    go.addEventListener("click", function () {
      go.disabled = true
      fetch("/api/consent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ wording: QUIT_WORDING_ID }),
      })
        .then(function (res) {
          if (!res.ok) throw new Error(String(res.status))
          closeSheet()
          start()
        })
        .catch(function () {
          err.textContent = "Could not save your choice. Try again."
          err.hidden = false
          go.disabled = false
        })
    })
    var later = el("button", "qs-quiet", "Not now")
    later.type = "button"
    later.addEventListener("click", closeSheet)
    box.append(tick.label, go, err, later)
    tick.input.focus()
  }

  function renderPending() {
    var mail = pendingEmail()
    var toLogin = "/auth/login?next=" + encodeURIComponent("/quit")
    if (readMeta().confirmed) {
      var done = head("Your email is confirmed", el("p", "qs-sub", "Log in once on this browser and your answers are saved here too."))
      var into = el("a", "qs-main", "Log in")
      into.href = toLogin
      into.style.textDecoration = "none"
      into.addEventListener("click", function () {
        sSet(tab, WANTS, "1")
      })
      done.append(into)
      into.focus()
      return
    }
    var box = head("One tap left", null)
    sheet.waiting = true
    box.append(
      el(
        "p",
        "qs-sub",
        "We sent a link to " + (mail || "your email") + ". Tap it, in any browser, and this page logs in by itself. Your answers so far are kept for 7 days until you do.",
      ),
    )
    var ok = el("button", "qs-main", "Keep going")
    ok.type = "button"
    ok.addEventListener("click", closeSheet)
    // The same message shows when the email already had an account (nobody can test which emails do).
    var login = el("a", "qs-quiet qs-link", "Already have an account? Log in")
    login.href = "/auth/login?next=" + encodeURIComponent("/quit")
    login.addEventListener("click", function () {
      sSet(tab, WANTS, "1")
    })
    // The wait outlives this tab, so there is a way out: for a mistyped address, or to leave nothing on this phone.
    var again = el("button", "qs-quiet", "Wrong email? Start again")
    again.type = "button"
    again.addEventListener("click", function () {
      typed = null
      dropPending()
      render()
    })
    box.append(ok, login, again)
    ok.focus()
  }

  /** The link was tapped while this sheet waited for it. */
  function renderIn() {
    var box = head("You're in", el("p", "qs-sub", "Your answers are saved. New ones save by themselves."))
    var ok = el("button", "qs-main", "Keep going")
    ok.type = "button"
    ok.addEventListener("click", closeSheet)
    box.append(ok)
    ok.focus()
  }

  function renderSaved() {
    var box = head("Your saved answers", null)
    var r1 = el("div", "qs-row")
    r1.append(el("span", "", "Saving"), el("span", "qs-free", "On"))
    box.append(r1, el("p", "qs-sub", "New answers save by themselves, on any phone you log in on."))
    var del = el("button", "qs-quiet qs-red", "Delete my saved answers")
    del.type = "button"
    del.setAttribute("data-testid", "save-delete")
    del.addEventListener("click", function () {
      var b2 = head("Delete your saved answers?", el("p", "qs-sub", "They are erased for good and saving stops. What is on this screen stays until you close this tab."))
      var yes = el("button", "qs-main", "Delete for good")
      yes.type = "button"
      yes.setAttribute("data-testid", "save-delete-confirm")
      var no = el("button", "qs-quiet", "Keep them")
      no.type = "button"
      no.addEventListener("click", function () {
        render()
      })
      var err = el("p", "qs-err")
      err.setAttribute("role", "alert")
      err.hidden = true
      yes.addEventListener("click", function () {
        yes.disabled = true
        fetch(API, { method: "DELETE", credentials: "same-origin" })
          .then(function (res) {
            if (!res.ok) throw new Error(String(res.status))
            syncing = false
            server.consent = false
            sRem(here(), SYNC)
            setMode("tab")
            var done = head("Deleted", el("p", "qs-sub", "Your saved answers are erased, and saving is off. You can save again any time."))
            var ok = el("button", "qs-main", "OK")
            ok.type = "button"
            ok.addEventListener("click", closeSheet)
            done.append(ok)
            ok.focus()
          })
          .catch(function () {
            err.textContent = "Could not delete. Try again."
            err.hidden = false
            yes.disabled = false
          })
      })
      b2.append(yes, err, no)
      no.focus()
    })
    var ok = el("button", "qs-main", "Done")
    ok.type = "button"
    ok.addEventListener("click", closeSheet)
    box.append(ok, del)
    ok.focus()
  }

  function boot() {
    var style = el("style")
    style.textContent = CSS
    document.head.appendChild(style)
    paint()
    // The page redraws its header often; put the button back each time.
    new MutationObserver(function () {
      if (!document.querySelector("#app .ahead .arow .qs-btn")) paint()
    }).observe(document.body, { childList: true, subtree: true })
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot)
  else boot()

  // For the page's own tools: "Talk to a coach" asks for an account first (js/22-coach.js), and opens this sheet's
  // sign-up for it. A sign-up already on its way, or an account already here, gets the sheet's own screen instead.
  window.QuitSave = {
    signUp: function () {
      openSheet()
      if (!server.account && !readMeta().pending) renderSignup()
    },
    /** A sign-up from this page waits for its email to be confirmed. */
    pending: function () {
      return !!readMeta().pending
    },
    /** The answers are not kept anywhere yet, and no sign-up is on its way. */
    unsaved: function () {
      return mode === "tab" && !readMeta().pending
    },
    /** Offers the three ways to keep the answers, after the book was read. */
    offer: function () {
      if (!sheet) openSheet("offer")
    },
    /** May a sign-up promise the book by email? */
    mailsBook: mailsBook,
    canMailBook: canMailBook,
    mailBook: mailBook,
    /** The page sets this: the book as src/quit/bookMail.ts reads it, or null while there is none. */
    book: null,
  }

  start()
})()
