#!/usr/bin/env node
/**
 * Puts the If-then plan screen (src/quit/ifthen/) into the quit page, `public/quit-tool.html`.
 *
 *   node scripts/quit/inject-ifthen.mjs           rewrites the page
 *   node scripts/quit/inject-ifthen.mjs --check   changes nothing; exits 1 when the page is not what the source builds
 *
 * Same way as Your story (inject-story.mjs): the page is one built file; this screen's code goes into its main script,
 * right in front of the story's block (or in front of `setView2(S.view||"phone");` when there is none), so it can use the
 * page's own pieces (S, SCR, D, $, IC, ...), and its look goes in a style block of its own. Both are cut out and put in
 * again on every run, so running it twice changes nothing, and a change to the source (core.ts, page.js, insteads.json,
 * ifthen.css) reaches the page by running it once. The code runs when the page loads and replaces `SCR.ifthen`.
 * `npm run quit:build` (scripts/quit/build-page.mjs) builds the whole page from src/quit/page/ and runs this injection as its last steps.
 * `tests/unit/quit/ifthenPage.test.ts` runs the check, so a source change that was never built fails a test.
 *
 * The page's earlier If-then screen (one pick per moment, rows from beliefs) is cut out of the page text, so no second
 * copy of its words is left behind. The helper it used (`ifRows2`) stays; nothing calls it.
 */
import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { buildSync, transformSync } from "esbuild"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
export const PAGE = path.join(ROOT, "public/quit-tool.html")
const SRC = path.join(ROOT, "src/quit/ifthen")

const HOOK = 'setView2(S.view||"phone");'
const STORY_START = "/*story:start*/"
const JS_START = "/*ifthen:start*/"
const JS_END = "/*ifthen:end*/"
const CSS_BLOCK = /\n<style id="ifthen">[\s\S]*?<\/style>/

/** The page's earlier screen: from its start to the start of the next one. */
const OLD_START = 'SCR.ifthen={title:()=>"Your if-then plan",render(b){b.append($("p","kick","Your plan")'
const OLD_END = ";SCR.feel={"

function assertOnce(html, needle) {
  const n = html.split(needle).length - 1
  if (n !== 1) throw new Error(`expected exactly one ${JSON.stringify(needle.slice(0, 60))} in the page, found ${n}. If the page text changed, update this file.`)
}

/** The page with this screen's code and style taken out again (what the build starts from). */
export function withoutIfthen(html) {
  const a = html.indexOf(JS_START)
  if (a !== -1) {
    const z = html.indexOf(JS_END, a)
    if (z === -1) throw new Error("if-then start marker without an end marker")
    html = html.slice(0, a) + html.slice(z + JS_END.length)
  }
  return html.replace(CSS_BLOCK, "")
}

function bundle() {
  const out = buildSync({
    entryPoints: [path.join(SRC, "page.js")],
    bundle: true,
    write: false,
    format: "iife",
    target: "es2020",
    minify: true,
    legalComments: "none",
    charset: "utf8",
    logLevel: "silent",
  })
  const code = out.outputFiles[0].text.trim()
  if (/<\/script|<!--/i.test(code)) throw new Error("the if-then code holds text that would end the page's script")
  return code
}

function style() {
  const css = readFileSync(path.join(SRC, "ifthen.css"), "utf8")
  return transformSync(css, { loader: "css", minify: true, legalComments: "none" }).code.trim()
}

/** The page without its earlier If-then screen. A page that no longer has it is left as it is. */
function withoutOldScreen(page) {
  const a = page.indexOf(OLD_START)
  if (a === -1) return page
  assertOnce(page, OLD_START)
  const z = page.indexOf(OLD_END, a)
  if (z === -1) throw new Error("the page's earlier If-then screen has no end that this file knows")
  return page.slice(0, a) + page.slice(z + 1)
}

/** The page with the If-then plan built in. */
export function buildIfthenPage(html) {
  let page = withoutOldScreen(withoutIfthen(html))
  const at = page.includes(STORY_START) ? STORY_START : HOOK
  assertOnce(page, at)
  page = page.replace(at, () => JS_START + bundle() + JS_END + at)
  // the page has no </head>; its own last style block is `<style id="public">`; the story's look (when there) comes next, this one after it
  assertOnce(page, '<style id="public">')
  const css = `\n<style id="ifthen">${style()}</style>`
  const mark = page.includes('<style id="story">') ? '<style id="story">' : '<style id="public">'
  assertOnce(page, mark)
  const end = page.indexOf("</style>", page.indexOf(mark)) + "</style>".length
  return page.slice(0, end) + css + page.slice(end)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = readFileSync(PAGE, "utf8")
  const built = buildIfthenPage(html)
  if (process.argv.includes("--check")) {
    if (built !== html) {
      console.error("public/quit-tool.html is not what src/quit/ifthen builds. Run: node scripts/quit/inject-ifthen.mjs")
      process.exit(1)
    }
    console.log("quit page matches its if-then source")
  } else {
    writeFileSync(PAGE, built)
    console.log(`wrote ${path.relative(ROOT, PAGE)} (${Math.round(built.length / 1024)} KB)`)
  }
}
