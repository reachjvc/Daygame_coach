#!/usr/bin/env node
/**
 * Builds the live quit page, `public/quit-tool.html`, from its one source in `src/quit/page/`.
 *
 *   node scripts/quit/build-page.mjs           writes public/quit-tool.html
 *   node scripts/quit/build-page.mjs --check   changes nothing; exits 1 when the page is not what the source builds
 *   (npm: `npm run quit:build`, `npm run quit:check`)
 *
 * The source (src/quit/page/):
 *   shell.html           the page's HTML; each `@@name@@` is where a file below goes in
 *   base.css, public.css, feelgroups.css   the styles, as they are written into the page
 *   data/<key>.json      the page's data (one file per part, readable). data/order.json lists the parts in the page's order
 *   notes-kit.js         the small script before the main one
 *   js/00-warrior.js, js/10-... to js/89-..., js/99-fit.js   the main script, read in this order (code is cut in
 *                        the middle by content, not by who wrote it; every file opens with an eslint-disable line)
 * Your story (src/quit/story/) and the If-then plan (src/quit/ifthen/) have their own sources; this build runs their
 * two injections after it has put the page together (scripts/quit/inject-story.mjs, inject-ifthen.mjs).
 *
 * The page's code and data are written in one line each (smaller, and the form the page was first made in); every
 * source file here is the readable form of the same text. Pieces that never go through a tool (the styles) are copied
 * byte for byte, so a stray space at their end shows in the page too.
 * `tests/unit/quit/pageBuild.test.ts` runs the check, so a change to the source that was never built fails a test.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { transformSync } from "esbuild"
import { buildIfthenPage } from "./inject-ifthen.mjs"
import { buildStoryPage } from "./inject-story.mjs"
import { compactJsonText, parseJsonText } from "./lib-json-text.mjs"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
export const PAGE = path.join(ROOT, "public/quit-tool.html")
export const SRC = path.join(ROOT, "src/quit/page")

const read = (...p) => readFileSync(path.join(SRC, ...p), "utf8")

/** The same way the page's code was first made: comments gone, spaces gone, names and text as written. */
function minify(js) {
  return transformSync(js, { loader: "js", minifyWhitespace: true, legalComments: "none", charset: "utf8" }).code
}

/**
 * "Talk to a coach" shows the price, the days and the guarantee line from `src/quit/data/offer.json` and the call and
 * check-in lines from `src/quit/data/coaching.json`, the files his decisions live in. They are put into the page's
 * `coach` part here, so there is one copy of each number and the page never holds its own.
 */
function withSharedData(key, tree) {
  if (key !== "coach") return tree
  const shared = (file) => parseJsonText(readFileSync(path.join(ROOT, "src/quit/data", file), "utf8"))
  tree.entries.push(['"offer"', shared("offer.json")], ['"coaching"', shared("coaching.json")])
  return tree
}

/** The page's data object, one line, parts in the order of data/order.json. */
export function buildData() {
  const order = JSON.parse(read("data/order.json"))
  const files = readdirSync(path.join(SRC, "data")).filter((f) => f.endsWith(".json") && f !== "order.json")
  const keys = files.map((f) => f.slice(0, -5))
  const extra = keys.filter((k) => !order.includes(k))
  const gone = order.filter((k) => !keys.includes(k))
  if (extra.length || gone.length) throw new Error(`src/quit/page/data and data/order.json disagree: not listed ${extra}, no file ${gone}`)
  const parts = order.map((k) => JSON.stringify(k) + ": " + compactJsonText(withSharedData(k, parseJsonText(read("data", k + ".json")))))
  // a "<" inside the data would end the script tag; it is written as \u003c
  return ("{" + parts.join(", ") + "}").replace(/</g, "\\u003c")
}

/** The main script: the first piece, then the block of parts, then the last piece. */
export function buildMainScript() {
  const files = readdirSync(path.join(SRC, "js")).filter((f) => f.endsWith(".js")).sort()
  const first = files.find((f) => f.startsWith("00-"))
  const last = files.find((f) => f.startsWith("99-"))
  if (!first || !last) throw new Error("src/quit/page/js needs 00-... (first) and 99-... (last)")
  const middle = files.filter((f) => f !== first && f !== last)
  const inner = minify(read("js", first) + "\n{\n" + middle.map((f) => read("js", f)).join("\n") + "\n}\n")
  return inner.trimEnd() + "\n\n;" + minify(read("js", last))
}

/** The page before Your story and the If-then plan are put in. */
export function buildBasePage() {
  const pieces = {
    "base.css": read("base.css"),
    "public.css": read("public.css"),
    "feelgroups.css": read("feelgroups.css"),
    data: buildData(),
    "notes-kit.js": minify(read("notes-kit.js")),
    "main.js": buildMainScript(),
  }
  let page = read("shell.html")
  const wanted = [...page.matchAll(/@@([A-Za-z.-]+)@@/g)].map((m) => m[1])
  const unknown = wanted.filter((n) => !(n in pieces))
  if (unknown.length) throw new Error(`shell.html names a place no file fills: ${unknown}`)
  for (const name of Object.keys(pieces)) {
    if (wanted.filter((n) => n === name).length !== 1) throw new Error(`shell.html must hold @@${name}@@ exactly once`)
  }
  // one pass over the shell, so text inside a piece is never read as a place
  page = page.replace(/@@([A-Za-z.-]+)@@/g, (_, name) => pieces[name])
  return page
}

/** The whole page, the way it is served. */
export function buildPage() {
  return buildIfthenPage(buildStoryPage(buildBasePage()))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const built = buildPage()
  if (process.argv.includes("--check")) {
    if (built !== readFileSync(PAGE, "utf8")) {
      console.error("public/quit-tool.html is not what src/quit/page builds. Run: npm run quit:build")
      process.exit(1)
    }
    console.log("quit page matches its source")
  } else {
    writeFileSync(PAGE, built)
    console.log(`wrote ${path.relative(ROOT, PAGE)} (${Math.round(built.length / 1024)} KB)`)
  }
}
