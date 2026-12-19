/*
 * THE "DAYS SINCE QUITTING" HOME-SCREEN WIDGET, THE SITE'S SIDE (Plans/app.md,
 * step 8). Runs only inside the phone app; on the website it does nothing.
 *
 * The widget (mobile/android/.../QuitWidgetProvider.java) counts the days by
 * itself, offline, so it only needs one thing from the site: the day the user
 * started ("day 1"). This script finds it and hands it to the app's
 * QuitWidget plugin (QuitWidgetPlugin.java), which keeps it on the phone.
 *
 * Where the date lives: "Tools for quitting" (public/quit-tool.html) keeps its
 * answers under the storage key "qf4"; its field `start` is the day the user
 * tapped "I'm starting today" ("YYYY-MM-DD"). The same answers are saved on the
 * server (/api/quit/answers, table quit_answers), for the account.
 *   - On the quit pages the browser's copy is the freshest (the user just
 *     tapped), so it is read from there, a few seconds after every change.
 *   - On every other page the server's copy is read (right owner, also after
 *     a login on another device), when the page opens and when the app comes
 *     back to the front.
 * A server answer of "no answers" (signed out, or none saved) clears the
 * widget, so a logged-out phone shows no one's date. Signed in with saving off
 * (no "quit" yes) is not "none saved": the widget is left as it is. A failed request changes
 * nothing.
 *
 * Loaded by src/native/AppQuitWidget.tsx (every page) and by the quit page.
 * Tests: tests/unit/quit/appWidget.test.ts.
 */
;(function () {
  "use strict"

  var PLUGIN = "QuitWidget"
  var KEY = "qf4"
  var API = "/api/quit/answers"
  var LOCAL_EVERY_MS = 3000

  /** The start day in the page's saved answers (a JSON string), or null when there is none or it is not a real day. */
  function startOf(saved) {
    var answers
    try {
      answers = JSON.parse(saved)
    } catch {
      return null
    }
    var day = answers && typeof answers === "object" ? answers.start : null
    if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null
    var d = new Date(day + "T00:00:00Z")
    return isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== day ? null : day
  }

  /**
   * One check. `env`: { plugin, path, read(): saved qf4 string or null, get(): Promise<{ ok, json() }> }.
   * `localOnly`: never ask the server (the quit pages look at their own copy every few seconds).
   * Resolves to what was handed to the app: a day, null (cleared), or undefined (nothing known, nothing sent).
   */
  function sync(env, localOnly) {
    var onQuitPages = /^\/quit(\/|$)/.test(env.path)
    var local = onQuitPages ? env.read() : null
    if (local !== null) return send(env, startOf(local))
    if (localOnly) return Promise.resolve(undefined)
    return env
      .get()
      .then(function (res) {
        if (!res.ok) return undefined
        return res.json().then(function (server) {
          // Signed in, but saving is off (the person did not say yes): the server holds nothing for them,
          // which says nothing about the day on this phone. Leave the widget as it is; a log out empties it.
          if (server && server.account && server.consent === false) return undefined
          var saved = server && server.answers && typeof server.answers[KEY] === "string" ? server.answers[KEY] : null
          return send(env, saved === null ? null : startOf(saved))
        })
      })
      .catch(function () {
        return undefined
      })
  }

  function send(env, day) {
    return Promise.resolve(env.plugin.setStart({ start: day })).then(
      function () {
        return day
      },
      function () {
        return undefined
      },
    )
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { startOf: startOf, sync: sync }
    return
  }

  var cap = window.Capacitor
  var plugin = cap && cap.isPluginAvailable && cap.isPluginAvailable(PLUGIN) && cap.Plugins ? cap.Plugins[PLUGIN] : null
  // The website, or an older app without the widget: nothing to do.
  if (!plugin) return

  // Loaded again on a page change inside the app: look once more, add nothing twice.
  if (typeof window.__quitWidgetRun === "function") return window.__quitWidgetRun()

  var last // what was last handed over; the app is only told about a change
  var busy = false
  var onQuitPages = /^\/quit(\/|$)/.test(location.pathname)
  function run(localOnly) {
    if (busy) return
    busy = true
    sync({
      plugin: {
        setStart: function (value) {
          if (value.start === last) return Promise.resolve()
          return Promise.resolve(plugin.setStart(value)).then(function () {
            last = value.start
          })
        },
      },
      path: location.pathname,
      read: function () {
        try {
          return window.localStorage.getItem(KEY)
        } catch {
          return null
        }
      },
      get: function () {
        return fetch(API, { credentials: "same-origin", cache: "no-store" })
      },
    }, localOnly === true).then(
      function () {
        busy = false
      },
      function () {
        busy = false
      },
    )
  }

  window.__quitWidgetRun = run
  run()
  document.addEventListener("visibilitychange", function () {
    // Leaving the app: only the quit pages may have a change not yet handed over.
    if (document.visibilityState === "hidden" && !onQuitPages) return
    run()
  })
  // On the quit pages the user changes the date by tapping; the browser's copy is cheap to look at.
  if (onQuitPages) setInterval(function () { run(true) }, LOCAL_EVERY_MS)
})()
