/*
 * THE BELIEFS PICK, THE LOGIC (his notes, 2026-12-20: "should be pick up to 5. The five or whatever amount should go
 * first in the book"; "Let us wait with picking them apart").
 *
 * After the belief rating screens, the person picks up to 5 of the beliefs he rated 4 or 5 (his own words too). The picks
 * go first in the book, in the order he picked them. The quit page (public/quit-tool.html) is built by a private script
 * and rebuilt often, so the rules that can be tested on their own live here, in a small script the page loads in its
 * <head>. A rebuild that drops the script tag fails tests/unit/quit/quitPicks.test.ts.
 *
 * A "key" names one belief: its id in the page's data, or "w:" and the words for a belief he wrote himself. The page
 * saves the picks as a list of keys (`pick7` in its saved answers); `parsePicks` is what reads them back.
 * Tests: tests/unit/quit/quitPicks.test.ts (the rules), tests/e2e/quit/tools-for-quitting.spec.ts (the screen).
 */
;(function () {
  "use strict"

  /** The most beliefs he can pick. */
  var MAX_PICKS = 5
  /** The longest key kept (his own words are at most 140 characters; the rest are short ids). */
  var MAX_KEY = 200
  /** A belief counts as agreed with at this rating or higher (1 to 5). */
  var AGREE = 4

  /**
   * The saved picks, checked: only a list, only text keys, no repeats, none that is not a belief he can pick now
   * (`valid`, a list of keys; leave it out to check the shape only), at most 5. Anything else is dropped, never an error:
   * an older save without picks gives an empty list.
   */
  function parsePicks(raw, valid) {
    if (!Array.isArray(raw)) return []
    var allowed = Array.isArray(valid) ? valid : null
    var out = []
    for (var i = 0; i < raw.length && out.length < MAX_PICKS; i++) {
      var k = raw[i]
      if (typeof k !== "string" || k === "" || k.length > MAX_KEY) continue
      if (out.indexOf(k) >= 0) continue
      if (allowed && allowed.indexOf(k) < 0) continue
      out.push(k)
    }
    return out
  }

  /**
   * One tap on a belief: picks it, or takes it off the picks. With 5 picked, a sixth is refused (`result` "full") and
   * the list stays as it was, so he takes one off first.
   */
  function togglePick(picks, key) {
    var at = picks.indexOf(key)
    if (at >= 0) return { picks: picks.slice(0, at).concat(picks.slice(at + 1)), result: "removed" }
    if (picks.length >= MAX_PICKS) return { picks: picks.slice(), result: "full" }
    return { picks: picks.concat([key]), result: "added" }
  }

  /**
   * The beliefs he can pick from: those rated 4 or 5, strongest first. Within one rating his own words come first, then
   * the page's order. `items` are { key, n (the rating), own (true for his own words) }.
   */
  function pickable(items) {
    return items
      .map(function (x, i) {
        return { x: x, i: i }
      })
      .filter(function (o) {
        return o.x.n >= AGREE
      })
      .sort(function (a, b) {
        return b.x.n - a.x.n || (b.x.own ? 1 : 0) - (a.x.own ? 1 : 0) || a.i - b.i
      })
      .map(function (o) {
        return o.x
      })
  }

  /**
   * The book's chapters with the picked beliefs first: one new chapter named `title` holding them in the order picked,
   * taken out of the chapters they were in (a chapter left empty goes), the rest as they were. `chapters` are
   * { name, items }, `keyOf` gives an item its key. A pick that is in no chapter is skipped; with none found the
   * chapters come back unchanged.
   */
  function putPickedFirst(chapters, picks, keyOf, title) {
    var found = Object.create(null)
    chapters.forEach(function (c) {
      c.items.forEach(function (it) {
        var k = keyOf(it)
        if (k !== null && !(k in found)) found[k] = it
      })
    })
    var first = parsePicks(picks).filter(function (k) {
      return k in found
    })
    if (!first.length) return chapters
    // Only the one belief moved is taken out of its chapter: a second belief with the same key stays where it was.
    var moved = first.map(function (k) {
      return found[k]
    })
    // The chapter objects of the page carry more than a name and items (the page's own flags): keep them.
    var rest = []
    chapters.forEach(function (c) {
      var items = c.items.filter(function (it) {
        return moved.indexOf(it) < 0
      })
      if (items.length) rest.push(Object.assign({}, c, { items: items }))
    })
    return [{ name: title, items: moved }].concat(rest)
  }

  var api = { MAX_PICKS: MAX_PICKS, AGREE: AGREE, parsePicks: parsePicks, togglePick: togglePick, pickable: pickable, putPickedFirst: putPickedFirst }
  if (typeof module === "object" && module.exports) module.exports = api
  else window.QuitPicks = api
})()
