#!/usr/bin/env node
/**
 * Puts "Your story" (src/quit/story/) into the quit page, `public/quit-tool.html`.
 *
 *   node scripts/quit/inject-story.mjs           rewrites the page
 *   node scripts/quit/inject-story.mjs --check   changes nothing; exits 1 when the page is not what the source builds
 *
 * The page is one built file. Its main script ends with `setView2(S.view||"phone");`; the story code goes in front of
 * that line, so it can use the page's own pieces (S, SCR, chips, ...). The story's look goes in a style block of its own.
 * Both are cut out and put in again on every run, so running it twice changes nothing, and a change to the source
 * (core.ts, page.js, picture.js, options.json, story.css) reaches the page by running it once.
 * `tests/unit/quit/storyPage.test.ts` runs the check, so a source change that was never built fails a test.
 */
import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { buildSync, transformSync } from "esbuild"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
export const PAGE = path.join(ROOT, "public/quit-tool.html")
const SRC = path.join(ROOT, "src/quit/story")

const HOOK = 'setView2(S.view||"phone");'
const JS_START = "/*story:start*/"
const JS_END = "/*story:end*/"
const CSS_BLOCK = /\n<style id="story">[\s\S]*?<\/style>/

/**
 * Small edits to the page's own text. Most name the part by its old name (the old part is gone); the first one is the
 * one hook the story needs in the page's code.
 * [old, new]: the run replaces the old one, or does nothing when the new one is already there.
 */
const WORDS = [
  [
    // the page lists a tool's screens in this function; the story's screens depend on his answers, so the story answers for itself
    "toolList2=function(t){const L=[];",
    'toolList2=function(t){if(t.id==="past"&&window.__storyList)return window.__storyList();const L=[];',
  ],
  [
    "Next on the road: your past attempts, so the plan knows what ended them.", // the map's note on the locked plan
    "Next on the road: your story, so the plan knows what pulled you back and what worked.",
  ],
  ['["Your past attempts","\u{1F512} not done yet"]', '["Your story","\u{1F512} not done yet"]'], // the same note's list
  ["finish Beliefs or Your past attempts, and the moments show up here.", "finish Beliefs, and the moments show up here."], // the plan's empty state (the plan does not read the story yet)
]

function assertOnce(html, needle) {
  const n = html.split(needle).length - 1
  if (n !== 1) throw new Error(`expected exactly one ${JSON.stringify(needle.slice(0, 60))} in the page, found ${n}. If the page text changed, update WORDS in this file.`)
}

/** The page with the story code and style taken out again (what the build starts from). */
export function withoutStory(html) {
  const a = html.indexOf(JS_START)
  if (a !== -1) {
    const z = html.indexOf(JS_END, a)
    if (z === -1) throw new Error("story start marker without an end marker")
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
  if (/<\/script|<!--/i.test(code)) throw new Error("the story code holds text that would end the page's script")
  return code
}

function style() {
  const css = readFileSync(path.join(SRC, "story.css"), "utf8")
  return transformSync(css, { loader: "css", minify: true, legalComments: "none" }).code.trim()
}

/** The page with Your story built in. */
export function buildStoryPage(html) {
  let page = withoutStory(html)
  for (const [oldWords, newWords] of WORDS) {
    if (page.includes(oldWords)) {
      assertOnce(page, oldWords)
      page = page.replace(oldWords, () => newWords)
    } else assertOnce(page, newWords)
  }
  assertOnce(page, HOOK)
  page = page.replace(HOOK, () => JS_START + bundle() + JS_END + HOOK)
  // the page has no </head>; its own last style block is `<style id="public">`, and the story's look comes after it
  assertOnce(page, '<style id="public">')
  const end = page.indexOf("</style>", page.indexOf('<style id="public">')) + "</style>".length
  return page.slice(0, end) + `\n<style id="story">${style()}</style>` + page.slice(end)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = readFileSync(PAGE, "utf8")
  const built = buildStoryPage(html)
  if (process.argv.includes("--check")) {
    if (built !== html) {
      console.error("public/quit-tool.html is not what src/quit/story builds. Run: node scripts/quit/inject-story.mjs")
      process.exit(1)
    }
    console.log("quit page matches its story source")
  } else {
    writeFileSync(PAGE, built)
    console.log(`wrote ${path.relative(ROOT, PAGE)} (${Math.round(built.length / 1024)} KB)`)
  }
}
