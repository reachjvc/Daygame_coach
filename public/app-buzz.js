/*
 * THE SMALL BUZZ AT THE QUIT TOOL'S KEY MOMENTS, THE SITE'S SIDE (Plans/app.md,
 * step 8). Runs only inside the phone app; on the website it does nothing.
 *
 * "Tools for quitting" (public/quit-tool.html) is built by a private script and
 * rebuilt often, so this is a separate small script that only LOOKS at the
 * page's saved answers (storage key "qf4"), the way public/app-widget.js does.
 * The page itself knows nothing about it. It buzzes when it sees:
 *   - a craving ridden out: `crav` (the count behind "cravings ridden out") went
 *     up, i.e. the user tapped "Gone, or almost"            -> strong buzz
 *   - a slip saved: the screen (`at`) moved from "slip" to "slipdone", the
 *     "Saved. Your clean days stay yours." screen            -> light buzz (a
 *     slip is not a celebration, so it only answers the tap, gently)
 *   - a milestone day: the day number counted from `start` is 1, 7, 14, 30, 60,
 *     90, 180 or 365, seen for the first time on this phone  -> strong buzz
 * What it finds when the page opens is only the starting point: reopening the
 * page never replays an old craving or slip. A milestone day buzzes once (kept in
 * the phone's own "qbuzz1": which start day, which milestones were done), when the
 * quit page is open on that day.
 *
 * Buzz is the phone's own touch feedback (BuzzPlugin.java, src/native/buzz.ts).
 * Like src/native/nativePart.ts it asks first: only in the app (its browser name
 * carries "10kDaysClubApp", src/native/appMode.ts), only when the app has the
 * part "Buzz". Otherwise nothing is started and nothing is called.
 *
 * Loaded by the quit page (a script tag that rebuilds of public/quit-tool.html
 * must keep; tests/unit/quit/appBuzz.test.ts fails if it is lost).
 * Tests: tests/unit/quit/appBuzz.test.ts.
 */
;(function () {
  "use strict"

  var PLUGIN = "Buzz"
  var APP_MARK = "10kDaysClubApp"
  var KEY = "qf4"
  var DONE_KEY = "qbuzz1"
  var MILESTONES = [1, 7, 14, 30, 60, 90, 180, 365]
  var LOOK_EVERY_MS = 500

  /** The page's saved answers (a JSON string) as an object, or null. */
  function parse(saved) {
    try {
      var a = JSON.parse(saved)
      return a && typeof a === "object" ? a : null
    } catch {
      return null
    }
  }

  function screenOf(a) {
    return a && typeof a.at === "string" ? a.at.split(":")[0] : ""
  }

  /**
   * What changed between two looks at the answers, as a list of kinds ("strong" or "light").
   * `before` null (the first look) never buzzes: it is only the starting point.
   */
  function changes(before, after) {
    var out = []
    if (!before || !after) return out
    if (typeof before.crav === "number" && typeof after.crav === "number" && after.crav > before.crav) out.push("strong")
    if (screenOf(before) === "slip" && screenOf(after) === "slipdone") out.push("light")
    return out
  }

  function pad(n) {
    return (n < 10 ? "0" : "") + n
  }

  /** `date` as local "YYYY-MM-DD". */
  function dayString(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate())
  }

  /** The day number on `today` for a quit that began on `start` (day 1 is the start day); null if there is no real start, or it is still ahead. */
  function dayNumber(start, today) {
    if (typeof start !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(start)) return null
    var s = start.split("-")
    var t = today.split("-")
    var from = Date.UTC(+s[0], +s[1] - 1, +s[2])
    if (new Date(from).toISOString().slice(0, 10) !== start) return null
    var n = Math.round((Date.UTC(+t[0], +t[1] - 1, +t[2]) - from) / 864e5) + 1
    return n >= 1 ? n : null
  }

  /**
   * Today's milestone, if it has not buzzed yet for this start day.
   * `done`: what the phone remembers, { start, days: [..] } or null.
   * Returns { buzz: true|false, done: the new thing to remember }.
   */
  function milestone(start, today, done) {
    var n = dayNumber(start, today)
    var kept = done && done.start === start && Array.isArray(done.days) ? done.days : []
    if (n === null) return { buzz: false, done: done }
    if (MILESTONES.indexOf(n) < 0 || kept.indexOf(n) >= 0) return { buzz: false, done: done }
    return { buzz: true, done: { start: start, days: kept.concat([n]) } }
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { parse: parse, changes: changes, dayNumber: dayNumber, milestone: milestone, MILESTONES: MILESTONES }
    return
  }

  // The website: no app around the page.
  if (typeof navigator === "undefined" || navigator.userAgent.indexOf(APP_MARK) < 0) return
  var cap = window.Capacitor
  var plugin = cap && cap.isPluginAvailable && cap.isPluginAvailable(PLUGIN) && cap.Plugins ? cap.Plugins[PLUGIN] : null
  // An older app, or the iPhone until it has the part: nothing to do.
  if (!plugin) return
  // Loaded twice: look once.
  if (window.__quitBuzzOn) return
  window.__quitBuzzOn = true

  function buzz(kind) {
    try {
      Promise.resolve(plugin.buzz({ kind: kind })).catch(function () {})
    } catch {
      // a buzz that fails is not worth a message
    }
  }

  function read() {
    try {
      return window.localStorage.getItem(KEY)
    } catch {
      return null
    }
  }

  function readDone() {
    try {
      return parse(window.localStorage.getItem(DONE_KEY))
    } catch {
      return null
    }
  }

  function writeDone(done) {
    try {
      window.localStorage.setItem(DONE_KEY, JSON.stringify(done))
    } catch {
      // not kept: at worst the day buzzes again on the next visit
    }
  }

  var lastRaw = null
  var last = null
  function look() {
    if (document.visibilityState === "hidden") return
    var raw = read()
    if (raw === lastRaw) return
    var now = raw === null ? null : parse(raw)
    var kinds = changes(last, now)
    lastRaw = raw
    last = now
    // One buzz per look: a strong one wins over a light one.
    if (kinds.length) buzz(kinds.indexOf("strong") >= 0 ? "strong" : "light")
    checkMilestone(now)
  }

  function checkMilestone(answers) {
    var m = milestone(answers ? answers.start : null, dayString(new Date()), readDone())
    if (!m.buzz) return
    writeDone(m.done)
    buzz("strong")
  }

  // The starting point: what is saved now never buzzes, except a milestone day not yet marked.
  lastRaw = read()
  last = lastRaw === null ? null : parse(lastRaw)
  checkMilestone(last)
  setInterval(look, LOOK_EVERY_MS)
  // Back from another app on the next day: the day number may have moved on.
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") checkMilestone(last)
  })
})()
