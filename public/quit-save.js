/*
 * "Tools for quitting": saves the page's answers on the server as you go, and
 * brings them back on another device or after signing in (his ask, 2026-12-17:
 * "save immediately for the user, and on signup save for the account").
 *
 * The quit page (public/quit-tool.html, built outside this repo) keeps its
 * answers in localStorage under keys that start with "qf". This script loads
 * first, in the page's <head>, and does not touch the page itself:
 *   1. It asks /api/quit/answers for the saved copy (the visitor's, or the
 *      account's when signed in), then decides with `decide` below whether to
 *      send this browser's answers, take the server's (and reload once), or
 *      do nothing.
 *   2. It notices every write the page makes to a "qf" key and sends all of
 *      them about a second later, and once more when the page is hidden.
 * Its own bookkeeping lives under "qfsync": who the answers in this browser
 * belong to (an account id, null for a visitor), the server's time of the last
 * save, and whether there are changes the server has not got yet.
 * Rules for what is accepted: src/quit/answers.ts. Tests: tests/unit/quit/quitSave.test.ts.
 */
;(function () {
  "use strict"

  var SYNC = "qfsync"
  var OWN = /^qf[a-z0-9_-]{0,30}$/i
  var API = "/api/quit/answers"
  var WAIT_MS = 800
  var RETRY_MS = [3000, 10000, 30000, 60000]
  var RELOAD_GUARD = "qfsync-reloaded"

  function owned(key) {
    return typeof key === "string" && OWN.test(key) && key !== SYNC
  }

  /**
   * What to do once the server's copy is known.
   *   meta:     this browser's bookkeeping. meta.owner is undefined when this
   *             browser never saved (answers from before saving existed).
   *   hasLocal: this browser holds answers.
   *   server:   { account, answers, savedAt } from GET /api/quit/answers.
   * Returns "push" (send ours), "pull" (take the server's), "clear" (drop
   * ours, they are another person's), or "none".
   */
  function decide(meta, hasLocal, server) {
    // The answers here belong to an account that is not the one asking now
    // (signed out, or someone else signed in): never send them, never keep showing them.
    if (typeof meta.owner === "string" && meta.owner !== server.account) {
      if (server.answers) return "pull"
      return hasLocal ? "clear" : "none"
    }
    // Never saved from this browser: the server's copy wins if there is one.
    if (meta.owner === undefined) {
      if (server.answers) return "pull"
      return hasLocal ? "push" : "none"
    }
    // Same owner, or a visitor who just signed in.
    // The server's copy changed since this browser last saw it (another device,
    // or an account that already had answers when this visitor logged in): it
    // wins, so a stale browser never overwrites newer answers.
    if (server.answers && server.savedAt !== meta.savedAt) return "pull"
    // Edits this browser has not sent yet, deleting everything included.
    if (meta.dirty) return "push"
    if (!server.answers && hasLocal) return "push"
    return "none"
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { decide: decide, owned: owned }
    return
  }

  var store
  try {
    store = window.localStorage
    store.getItem(SYNC)
  } catch {
    return // storage blocked: the page keeps answers in memory only, nothing to save
  }

  var setItem = Storage.prototype.setItem
  var removeItem = Storage.prototype.removeItem
  var clear = Storage.prototype.clear

  function readMeta() {
    try {
      var m = JSON.parse(store.getItem(SYNC) || "{}")
      return m && typeof m === "object" ? m : {}
    } catch {
      return {}
    }
  }
  function writeMeta(m) {
    try {
      setItem.call(store, SYNC, JSON.stringify(m))
    } catch {
      // storage full: the next save tries again
    }
  }
  function snapshot() {
    var out = {}
    for (var i = 0; i < store.length; i++) {
      var k = store.key(i)
      if (owned(k)) out[k] = store.getItem(k)
    }
    return out
  }
  function sameAnswers(a, b) {
    var ka = Object.keys(a).sort()
    var kb = Object.keys(b).sort()
    if (ka.join("\n") !== kb.join("\n")) return false
    for (var i = 0; i < ka.length; i++) if (a[ka[i]] !== b[ka[i]]) return false
    return true
  }

  // The bookkeeping as this page found it, before the page's own start-up
  // writes: only edits left unsent by an earlier visit count as "ours is newer".
  var metaAtLoad = readMeta()
  var ready = false // the server's copy has been read and acted on
  var account = null // who the server says is asking (null: a visitor)
  var edits = 0 // counts the page's writes, so a save knows whether more came in while it was on its way
  var timer = null
  var sending = false
  var failures = 0
  var base = null // the server's save time this browser last saw; a save says it, and is refused if the server moved on
  var stopped = false // the server's copy is in storage but the page still shows the old one: send nothing until a reload
  var checkedAt = 0

  function changed() {
    edits++
    var m = readMeta()
    if (!m.dirty) {
      m.dirty = true
      writeMeta(m)
    }
    if (ready) later(WAIT_MS)
  }

  Storage.prototype.setItem = function (key, value) {
    var mine = this === store && owned(String(key))
    var same = mine && store.getItem(key) === String(value)
    setItem.call(this, key, value)
    if (mine && !same) changed()
  }
  Storage.prototype.removeItem = function (key) {
    var had = this === store && owned(String(key)) && store.getItem(key) !== null
    removeItem.call(this, key)
    if (had) changed()
  }
  Storage.prototype.clear = function () {
    clear.call(this)
    if (this === store) changed()
  }

  function later(ms) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(push, ms)
  }

  function body() {
    return JSON.stringify({ answers: snapshot(), account: account, base: base })
  }

  /** A refusal that sending again cannot change (bad request, too big): stop until the next visit. */
  function hopeless(status) {
    return status >= 400 && status < 500 && status !== 408 && status !== 409 && status !== 429
  }

  function push() {
    timer = null
    if (!ready || stopped) return
    if (sending) return later(WAIT_MS)
    sending = true
    var sentAt = edits
    fetch(API, { method: "PUT", headers: { "content-type": "application/json" }, body: body(), credentials: "same-origin" })
      .then(function (res) {
        sending = false
        // Signed in or out since, or the server's copy is newer: read it again.
        if (res.status === 409) return start()
        if (hopeless(res.status)) return
        if (!res.ok) throw new Error(String(res.status))
        return res.json().then(function (r) {
          failures = 0
          base = r.savedAt
          writeMeta({ owner: r.account, savedAt: r.savedAt, dirty: edits !== sentAt })
          if (edits !== sentAt) later(WAIT_MS)
        })
      })
      .catch(function () {
        sending = false
        later(RETRY_MS[Math.min(failures++, RETRY_MS.length - 1)])
      })
  }

  // Leaving the page: send what the server has not got, if it is small enough to go with the page closing.
  function flush() {
    if (!ready || stopped || sending || !readMeta().dirty) return
    var b = body()
    if (new Blob([b]).size > 60000) return // the most a request may carry while the page closes
    if (timer) clearTimeout(timer)
    timer = null
    try {
      fetch(API, { method: "PUT", headers: { "content-type": "application/json" }, body: b, keepalive: true, credentials: "same-origin" }).catch(function () {
        // the page is closing; the next visit sends what is left
      })
    } catch {
      // the page is closing; the next visit sends what is left
    }
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") return flush()
    // Back to a tab that sat open a while: another device may have saved since.
    if (ready && !sending && Date.now() - checkedAt > 30000) start()
  })
  window.addEventListener("pagehide", flush)

  function apply(answers) {
    var keys = Object.keys(snapshot())
    for (var i = 0; i < keys.length; i++) if (!(keys[i] in answers)) removeItem.call(store, keys[i])
    for (var k in answers) if (owned(k)) setItem.call(store, k, answers[k])
  }

  // Once per 10 seconds at most, so a server that keeps changing cannot reload
  // the page in a loop. When it may not reload, the page still shows the old
  // answers while storage holds the new ones: nothing is sent until it reloads,
  // so the old answers on screen cannot be saved over the newer ones.
  function reload() {
    try {
      var last = Number(sessionStorage.getItem(RELOAD_GUARD) || 0)
      if (Date.now() - last >= 10000) {
        sessionStorage.setItem(RELOAD_GUARD, String(Date.now()))
        location.reload()
        return
      }
    } catch {
      // no session storage: same as a reload that may not happen
    }
    stopped = true
  }

  function start() {
    ready = false
    fetch(API, { credentials: "same-origin", cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error(String(res.status))
        return res.json()
      })
      .then(function (server) {
        checkedAt = Date.now()
        account = server.account
        base = server.savedAt
        var before = snapshot()
        var hasLocal = Object.keys(before).length > 0
        var meta = metaAtLoad || readMeta()
        metaAtLoad = null
        var todo = decide(meta, hasLocal, server)
        if (todo === "pull" || todo === "clear") {
          apply(todo === "pull" ? server.answers : {})
          if (todo === "clear") base = null
          writeMeta({ owner: server.account, savedAt: todo === "pull" ? server.savedAt : null, dirty: false })
          if (!sameAnswers(before, snapshot())) reload()
        } else if (todo === "none") {
          writeMeta({ owner: server.account, savedAt: server.savedAt, dirty: edits > 0 })
        }
        ready = true
        failures = 0
        // Ours goes up, and so do edits made while the server was being asked.
        if (todo === "push" || (todo === "none" && edits > 0)) push()
      })
      .catch(function () {
        setTimeout(start, RETRY_MS[Math.min(failures++, RETRY_MS.length - 1)])
      })
  }

  start()
})()
