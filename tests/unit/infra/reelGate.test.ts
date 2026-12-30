// @vitest-environment node
/**
 * THE CONTENT GATE: NO CONTENT PAGE REACHES HIM WITHOUT PASSING CHECKS.
 *
 * scripts/content/reel-gate.mjs runs before every Artifact publish (a Claude Code hook; its
 * rules are in the private content docs, ~/research/private-docs/content/README.md).
 * It must let other pages through, and refuse a content page (in a content folder, marked
 * as content, or carrying sound or video) unless the page folder's checks.json passes, comes
 * from the content loop's check runner, saw this exact page file, still matches each media
 * file, is the file the runner wrote (its hash is in the run log), and the page shows him
 * every excuse and every fault left in. A page marked not-content passes only when every clip names
 * its source in a coach-video or field-recording folder and is as long as its source span.
 * Each test checks one of those answers.
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest"
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { gzipSync } from "node:zlib"

const GATE = resolve(__dirname, "../../../scripts/content/reel-gate.mjs")
let page: string
let log: string
let contentDirs = ""
let sourceRoots = ""
let ffprobe = ""

const gate = (input: object) =>
  spawnSync("node", [GATE], {
    input: JSON.stringify(input),
    encoding: "utf8",
    env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "test", REEL_GATE_LOG: log, REEL_GATE_CONTENT_DIRS: contentDirs, REEL_GATE_SOURCE_ROOTS: sourceRoots, REEL_GATE_FFPROBE: ffprobe, REEL_GATE_SEALS: join(page, "seals.log"), REEL_GATE_FULLVIEW: join(page, "fv") },
  })
const publish = (files: unknown, extra: object = {}) =>
  gate({ tool_name: "Artifact", cwd: page, tool_input: { file_path: join(page, "index.html"), root: page, files, ...extra } })
const sha1 = (s: string) => createHash("sha1").update(s).digest("hex")
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex")
// Writes checks.json the way run_checks.py does: the file, plus its hash in the run log. Like the runner, it
// records the page file as it is now, and the content loop's kit version.
const checks = (c: object, logged = true) => {
  const body = JSON.stringify({ kit: 2, html: { "index.html": sha1(readFileSync(join(page, "index.html"), "utf8")) }, ...c })
  writeFileSync(join(page, "checks.json"), body)
  if (logged) appendFileSync(log, JSON.stringify({ sha256: sha256(body) }) + "\n")
}
const html = (s: string) => writeFileSync(join(page, "index.html"), s)

beforeEach(() => {
  page = mkdtempSync(join(tmpdir(), "reel-gate-"))
  log = join(page, "runs.log")
  writeFileSync(join(page, "piece.md"), "## 2. Ladder\n- **OR5-9** not a note line\n## 3. Every note\n- **OR5-1** a note — **OPEN**\n- **OR5-2 / c1385** another — **DONE** in v3\n## 4. Liked\n")
  mkdirSync(join(page, "v"))
  writeFileSync(join(page, "index.html"), "<p>x</p>")
  writeFileSync(join(page, "v", "new.mp4"), "new reel")
  writeFileSync(join(page, "v", "last.mp4"), "old reel")
  // Not-content pages: a coach-video source folder, and a stand-in for ffprobe that prints the length in dur.txt.
  mkdirSync(join(page, "src"))
  writeFileSync(join(page, "src", "coach.mp4"), "coach video")
  sourceRoots = join(page, "src")
  ffprobe = join(page, "ffprobe.sh")
  writeFileSync(ffprobe, `#!/bin/sh\ncat "${join(page, "dur.txt")}"\n`, { mode: 0o755 })
  writeFileSync(join(page, "dur.txt"), "5.0")
})
afterEach(() => { rmSync(page, { recursive: true, force: true }); contentDirs = "" })

describe("reel gate", () => {
  it("lets a page without sound or video through", () => {
    expect(publish([{ path: "style.css" }]).status).toBe(0)
  })

  it("lets a page over 2 MB through when it names no sound or video", () => {
    html("<p>quit tool</p>" + "x".repeat(2.5 * 1024 * 1024))
    expect(publish([{ path: "style.css" }]).status).toBe(0)
  })

  it("refuses a page over 2 MB that names a video, because it is too big to check", () => {
    html('<video src="v/new.mp4"></video>' + "x".repeat(2.5 * 1024 * 1024))
    const r = publish([{ path: "style.css" }])
    expect(r.status).toBe(2)
    expect(r.stderr).toMatch(/bigger than 2 MB/)
  })

  it("refuses a page that shows a reel script and no film", () => {
    html('<div class="script"><span class="lab">hook</span><p>Write 10 goals.</p></div>')
    const r = publish([])
    expect(r.status).toBe(2)
    expect(r.stderr).toMatch(/no film/)
  })

  it("judges a film sent through publish_files like any other publish", () => {
    const files = [{ as: "index.html", path: join(page, "index.html") }, { as: "v/new.mp4", path: join(page, "v", "new.mp4") }]
    const r = gate({ tool_name: "mcp__claude-artifacts__publish_files", cwd: "/", tool_input: { files } })
    expect(r.status).toBe(2)
    expect(r.stderr).toMatch(/no checks\.json/)
  })

  it("lets a checked film through publish_files, also when only the film is sent", () => {
    checks({ pass: true, piece: join(page, "piece.md"), open_faults: [], media: { "v/new.mp4": { status: "pass", sha1: sha1("new reel") } } })
    const film = { as: "v/new.mp4", path: join(page, "v", "new.mp4") }
    const send = (files: object[]) => gate({ tool_name: "mcp__claude-artifacts__publish_files", cwd: "/", tool_input: { files } }).status
    expect(send([{ as: "index.html", path: join(page, "index.html") }, film])).toBe(0)
    expect(send([film])).toBe(0)
  })

  it("ignores other tools", () => {
    expect(gate({ tool_name: "Bash", tool_input: { command: "ls" } }).status).toBe(0)
  })

  it("ignores Artifact calls that are not a publish", () => {
    expect(gate({ tool_name: "Artifact", tool_input: { action: "read", url: "x" } }).status).toBe(0)
  })

  it("refuses media when the page has no checks.json", () => {
    const r = publish([{ path: "v/new.mp4" }])
    expect(r.status).toBe(2)
    expect(r.stderr).toMatch(/no checks\.json/)
  })

  it("refuses media when the checks failed", () => {
    checks({ pass: false, fail_reasons: ["v/new.mp4: 0.4s cut inside a word"], media: { "v/new.mp4": { status: "fail", why: "0.4s cut inside a word", sha1: sha1("new reel") } } })
    const r = publish([{ path: "v/new.mp4" }])
    expect(r.status).toBe(2)
    expect(r.stderr).toMatch(/cut inside a word/)
  })

  it("refuses a file that changed after the checks ran", () => {
    checks({ pass: true, media: { "v/new.mp4": { status: "pass", sha1: sha1("an older render") } } })
    expect(publish([{ path: "v/new.mp4" }]).stderr).toMatch(/changed after the checks ran/)
  })

  it("refuses a media file the checks never saw", () => {
    checks({ pass: true, media: { "v/new.mp4": { status: "pass", sha1: sha1("new reel") } } })
    expect(publish([{ path: "v/new.mp4" }, { path: "v/last.mp4" }]).stderr).toMatch(/v\/last\.mp4: not checked/)
  })

  const GOOD_PAGE =
    '<p data-gate="exempt">For comparison, not checked: last.mp4 (your last version)</p>'
  // An earlier run of the check runner in which the old reel passed: what makes "old" true.
  const oldReelPassedBefore = () => appendFileSync(log, JSON.stringify({ media: { "v/last.mp4": { status: "pass", sha1: sha1("old reel") } } }) + "\n")
  const passing = (extra: object = {}) => {
    oldReelPassedBefore()
    html(GOOD_PAGE)
    checks({ pass: true, piece: join(page, "piece.md"), open_faults: [], media: { "v/new.mp4": { status: "pass", sha1: sha1("new reel") }, "v/last.mp4": { status: "exempt", why: "old", sha1: sha1("old reel") } }, ...extra })
  }

  it("lets passing media and an exempt old version through", () => {
    passing()
    expect(publish([{ path: "v/new.mp4" }, { path: "v/last.mp4" }]).status).toBe(0)
  })

  it("reads the files map form of a publish the same way", () => {
    passing()
    expect(publish({ "v/new.mp4": "v/new.mp4", "v/last.mp4": { from: "v/last.mp4" } }).status).toBe(0)
  })

  it("refuses a checks.json the check runner did not write (edited by hand)", () => {
    html(GOOD_PAGE)
    checks({ pass: true, piece: join(page, "piece.md"), open_faults: [], media: { "v/new.mp4": { status: "pass", sha1: sha1("new reel") } } }, false)
    expect(publish([{ path: "v/new.mp4" }]).stderr).toMatch(/not written by run_checks/)
  })

  it("refuses an exempt file the page does not name", () => {
    passing()
    html(GOOD_PAGE.replace("last.mp4", "the old one"))
    expect(publish([{ path: "v/new.mp4" }, { path: "v/last.mp4" }]).stderr).toMatch(/does not name it/)
  })

  it("refuses an exemption for any reason but old or ref", () => {
    passing({ media: { "v/new.mp4": { status: "pass", sha1: sha1("new reel") }, "v/last.mp4": { status: "exempt", why: "looks fine", sha1: sha1("old reel") } } })
    expect(publish([{ path: "v/new.mp4" }, { path: "v/last.mp4" }]).stderr).toMatch(/only "old"/)
  })

  it("refuses a file checked as a clip that is longer than 20 seconds", () => {
    passing({ media: { "v/new.mp4": { status: "pass", clip: true, secs: 84, sha1: sha1("new reel") } } })
    expect(publish([{ path: "v/new.mp4" }]).stderr).toMatch(/clips are at most 20 s/)
  })

  it("lets a new video through with a known fault left in, without showing it on the page", () => {
    passing({ open_faults: ["0:23 the swap does not work"] })
    expect(publish([{ path: "v/new.mp4" }]).status).toBe(0)
  })

  it("refuses a page that shows a box of known faults", () => {
    passing({ open_faults: ["0:23 the swap does not work"] })
    html(GOOD_PAGE + '<div data-gate="open-faults">0:23 the swap does not work</div>')
    expect(publish([{ path: "v/new.mp4" }]).stderr).toMatch(/box of known faults/)
  })

  it("refuses a new video when a note in the piece file has no status", () => {
    passing()
    writeFileSync(join(page, "piece.md"), "## 3. Every note\n- **OR5-1** a note with no status yet\n")
    expect(publish([{ path: "v/new.mp4" }]).stderr).toMatch(/have no status/)
  })

  it("refuses an exemption as old when no earlier check of that file passed", () => {
    passing()
    writeFileSync(join(page, "runs.log"), "")   // the run log forgets the earlier pass
    checks({ pass: true, piece: join(page, "piece.md"), open_faults: [], media: { "v/new.mp4": { status: "pass", sha1: sha1("new reel") }, "v/last.mp4": { status: "exempt", why: "old", sha1: sha1("old reel") } } })
    expect(publish([{ path: "v/new.mp4" }, { path: "v/last.mp4" }]).stderr).toMatch(/no earlier check of this exact file passed/)
  })

  it("refuses when the gate cannot read its input", () => {
    const r = spawnSync("node", [GATE], { input: "not json", encoding: "utf8", env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "test", REEL_GATE_LOG: log } })
    expect(r.status).toBe(2)
  })

  it("exits 2, never 1, when the gate itself crashes", () => {
    const r = publish([{ path: "v/new.mp4" }], { root: 12345 })   // a root that is not a path breaks path.resolve
    expect(r.status).toBe(2)
  })

  it("refuses an asset upload of a video that has no passing checks", () => {
    const r = gate({ tool_name: "Artifact", cwd: page, tool_input: { action: "publish", asset: true, url: "u", file_path: join(page, "v", "new.mp4") } })
    expect(r.status).toBe(2)
    expect(r.stderr).toMatch(/no checks\.json/)
  })

  it("lets an asset upload of a checked video through (checks.json sits beside the uploaded file)", () => {
    const body = JSON.stringify({ pass: true, media: { "new.mp4": { status: "pass", sha1: sha1("new reel") } } })
    writeFileSync(join(page, "v", "checks.json"), body)
    appendFileSync(log, JSON.stringify({ sha256: sha256(body) }) + "\n")
    const upload = { tool_name: "Artifact", cwd: page, tool_input: { action: "publish", asset: true, url: "u", file_path: join(page, "v", "new.mp4") } }
    expect(gate(upload).status).toBe(0)
  })

  it("refuses an update that sends only page text which still shows a video, when the page boxes are gone", () => {
    passing()
    html('<video src="v/last.mp4"></video><p>no boxes</p>')
    const r = gate({ tool_name: "Artifact", cwd: page, tool_input: { file_path: join(page, "index.html"), root: page } })
    expect(r.status).toBe(2)
    expect(r.stderr).toMatch(/does not name it in its data-gate="exempt" box/)
  })

  it("lets a page-text-only update through when the video's checks pass and the boxes are there", () => {
    passing()
    html(GOOD_PAGE + '<video src="v/new.mp4"></video>')
    checks({ pass: true, piece: join(page, "piece.md"), open_faults: [], media: { "v/new.mp4": { status: "pass", sha1: sha1("new reel") } } })
    expect(gate({ tool_name: "Artifact", cwd: page, tool_input: { file_path: join(page, "index.html"), root: page } }).status).toBe(0)
  })

  it("reads a version-picker page through its newest version", () => {
    passing({ open_faults: ["0:23 the swap does not work"] })
    const pack = (s: string) => gzipSync(Buffer.from(s)).toString("base64")
    const vk = (newest: string) =>
      `<div id="vk-row"></div><script type="text/plain" data-vk="v2" data-label="v2">${pack(newest)}</script>` +
      `<script type="text/plain" data-vk="v1" data-label="v1">${pack(GOOD_PAGE)}</script>`
    const recheck = () => checks({ pass: true, piece: join(page, "piece.md"), open_faults: ["0:23 the swap does not work"], media: { "v/new.mp4": { status: "pass", sha1: sha1("new reel") }, "v/last.mp4": { status: "exempt", why: "old", sha1: sha1("old reel") } } })
    html(vk(GOOD_PAGE))
    recheck()
    expect(publish([{ path: "v/new.mp4" }]).status).toBe(0)
    html(vk(GOOD_PAGE + '<div data-gate="open-faults">0:23 the swap does not work</div>'))
    recheck()
    expect(publish([{ path: "v/new.mp4" }]).stderr).toMatch(/box of known faults/)
  })

  it("refuses a page that shows a video the checks never saw, even when other media is sent with it", () => {
    passing()
    html(GOOD_PAGE + '<video src="v/evil.mp4"></video>')
    checks({ pass: true, piece: join(page, "piece.md"), open_faults: [], media: { "v/new.mp4": { status: "pass", sha1: sha1("new reel") } } })
    expect(publish([{ path: "v/new.mp4" }]).stderr).toMatch(/evil\.mp4: named on the page but not in checks\.json/)
  })

  it("refuses a page bigger than 2 MB", () => {
    html("<p>" + "x".repeat(2 * 1024 * 1024 + 10) + "</p>")
    expect(publish([{ path: "v/new.mp4" }]).status).toBe(2)
  })

  it("refuses a page with no media when its folder is a content folder and has no checks", () => {
    contentDirs = page
    const r = publish([{ path: "style.css" }])
    expect(r.status).toBe(2)
    expect(r.stderr).toMatch(/no checks\.json/)
  })

  it("refuses a page with no media that is marked as content and has no checks", () => {
    html('<meta name="content-piece" content="outvoted"><p>script</p>')
    expect(publish([{ path: "style.css" }]).stderr).toMatch(/no checks\.json/)
  })

  it("lets a checked content page with no media through", () => {
    contentDirs = page
    checks({ pass: true, media: {} })
    expect(publish([{ path: "style.css" }]).status).toBe(0)
  })

  it("refuses a content page whose page file changed after the checks ran", () => {
    contentDirs = page
    checks({ pass: true, media: {} })
    html("<p>edited after the checks</p>")
    expect(publish([{ path: "style.css" }]).stderr).toMatch(/page file changed after the checks ran/)
  })

  it("refuses checks from the old runner that knows nothing of the content loop", () => {
    contentDirs = page
    checks({ pass: true, media: {}, kit: 1 })
    expect(publish([{ path: "style.css" }]).stderr).toMatch(/older run_checks\.py/)
  })

  it("no longer asks for a change list or notes ledger on the page", () => {
    passing()
    expect(publish([{ path: "v/new.mp4" }]).status).toBe(0)
  })

  it("treats a video with an unusual extension as media", () => {
    writeFileSync(join(page, "v", "sneaky.m4v"), "sneaky reel")
    expect(publish([{ path: "v/sneaky.m4v" }]).stderr).toMatch(/no checks\.json/)
  })

  it("lets harmless files (page, style, script, image) through without checks", () => {
    expect(publish([{ path: "index.html" }, { path: "app.js" }, { path: "a.png" }]).status).toBe(0)
  })
  describe("pages that are not content", () => {
    const NOT_CONTENT = '<meta name="not-content" content="label check"><video src="v/new.mp4"></video>'
    const sources = (m: object) => writeFileSync(join(page, "media-sources.json"), JSON.stringify(m))
    const fromCoach = { src: "", t0: 10, t1: 15 }
    beforeEach(() => { fromCoach.src = join(page, "src", "coach.mp4") })

    it("lets a not-content page through when each clip names its coach-video source", () => {
      html(NOT_CONTENT)
      sources({ "v/new.mp4": fromCoach })
      expect(publish([{ path: "v/new.mp4" }]).status).toBe(0)
    })

    it("refuses a not-content clip with no source", () => {
      html(NOT_CONTENT)
      sources({})
      expect(publish([{ path: "v/new.mp4" }]).stderr).toMatch(/v\/new\.mp4: no source/)
    })

    it("refuses a not-content page with no media-sources.json", () => {
      html(NOT_CONTENT)
      expect(publish([{ path: "v/new.mp4" }]).stderr).toMatch(/no readable media-sources\.json/)
    })

    it("refuses a source outside the non-content source folders", () => {
      html(NOT_CONTENT)
      sources({ "v/new.mp4": { ...fromCoach, src: join(page, "v", "last.mp4") } })
      expect(publish([{ path: "v/new.mp4" }]).stderr).toMatch(/not in a non-content source folder/)
    })

    it("refuses a clip whose length does not match its source span", () => {
      html(NOT_CONTENT)
      sources({ "v/new.mp4": fromCoach })
      writeFileSync(join(page, "dur.txt"), "30.0")
      expect(publish([{ path: "v/new.mp4" }]).stderr).toMatch(/source span is 5\.0 s/)
    })

    it("refuses a copied clip the page shows without a source", () => {
      html('<meta name="not-content" content="label check"><video src="v/old.mp4"></video>')
      sources({})
      expect(publish([{ path: "style.css" }]).stderr).toMatch(/v\/old\.mp4: no source/)
    })

    it("judges a not-content page in a content folder as content", () => {
      contentDirs = page
      html(NOT_CONTENT)
      sources({ "v/new.mp4": fromCoach })
      expect(publish([{ path: "v/new.mp4" }]).stderr).toMatch(/no checks\.json/)
    })

    it("judges a page marked both content-piece and not-content as content", () => {
      html('<meta name="content-piece" content="x">' + NOT_CONTENT)
      sources({ "v/new.mp4": fromCoach })
      expect(publish([{ path: "v/new.mp4" }]).stderr).toMatch(/no checks\.json/)
    })
  })
})

// First-look-only updates (his ask, 19 Dec 2026): a live reel page may get its "What a viewer sees first" box without a
// new round, but only that box changes, and the box holds pictures only.
const FL = (inner = '<img data-firstlook="feed" src="data:image/jpeg;base64,AA">') =>
  `<section class="card firstlook" data-gate="first-look" data-nk="firstlook">${inner}</section>`
const LIVE = '<h1>Reel</h1><video src="v/new.mp4" poster="i/p.jpg"></video>'
const seal = (s: string) => appendFileSync(join(page, "seals.log"), sha256(s.replace(/<section class="card firstlook" data-gate="first-look"[\s\S]*?<\/section>/g, "").replace(/<!--fullview-->[\s\S]*?<!--\/fullview-->/g, "")) + "\n")
const update = () => gate({ tool_name: "Artifact", cwd: page, tool_input: { url: "https://claude.ai/artifact/X", file_path: join(page, "index.html") } })

describe("first-look-only update", () => {
  it("lets a sealed live page through with only a first-look box added", () => {
    seal(LIVE); html('<h1>Reel</h1>' + FL() + '<video src="v/new.mp4" poster="i/p.jpg"></video>')
    expect(update().status).toBe(0)
  })
  it("refuses when anything else on the page changed", () => {
    seal(LIVE); html('<h1>Reel 2</h1>' + FL() + '<video src="v/new.mp4" poster="i/p.jpg"></video>')
    expect(update().status).toBe(2)
  })
  it("refuses a first-look box that carries a video", () => {
    seal(LIVE); html('<h1>Reel</h1>' + FL('<video src="v/last.mp4"></video>') + '<video src="v/new.mp4" poster="i/p.jpg"></video>')
    expect(update().status).toBe(2)
  })
  it("refuses a first-look box that carries code", () => {
    seal(LIVE); html('<h1>Reel</h1>' + FL('<img src="data:image/jpeg;base64,AA" onload="go()">') + '<video src="v/new.mp4" poster="i/p.jpg"></video>')
    expect(update().status).toBe(2)
  })
  it("refuses a box update to a link other than the one the page was sealed from", () => {
    sealFor(LIVE, "OTHER"); html('<h1>Reel</h1>' + FL() + '<video src="v/new.mp4" poster="i/p.jpg"></video>')
    expect(update().status).toBe(2)
  })
  it("refuses when the live page was never sealed", () => {
    html('<h1>Reel</h1>' + FL() + '<video src="v/new.mp4" poster="i/p.jpg"></video>')
    expect(update().status).toBe(2)
  })
  it("refuses when files are sent with the page", () => {
    seal(LIVE); html('<h1>Reel</h1>' + FL() + '<video src="v/new.mp4" poster="i/p.jpg"></video>')
    expect(gate({ tool_name: "Artifact", cwd: page, tool_input: { url: "https://claude.ai/artifact/X", file_path: join(page, "index.html"), root: page, files: { "v/new.mp4": "v/new.mp4" } } }).status).toBe(2)
  })
})

// The "See it on Instagram" kit (his note WH2-1, 21 Dec 2026): it may be added to a sealed live page, but only as the kit
// on disk, byte for byte.
const KIT = (js = "fv()") => `<!--fullview--><style>.fv{}</style><script>${js}</script><!--/fullview-->`
const sealFor = (s: string, id: string) => appendFileSync(join(page, "seals.log"), sha256(s.replace(/<section class="card firstlook" data-gate="first-look"[\s\S]*?<\/section>/g, "").replace(/<!--fullview-->[\s\S]*?<!--\/fullview-->/g, "")) + " " + id + "\n")
const kitOnDisk = () => { mkdirSync(join(page, "fv"), { recursive: true }); writeFileSync(join(page, "fv", "fullview.css"), ".fv{}"); writeFileSync(join(page, "fv", "fullview.js"), "fv()") }

describe("Instagram-view-kit-only update", () => {
  it("lets a sealed live page through with only the kit added", () => {
    kitOnDisk(); sealFor(LIVE, "X"); html(LIVE + KIT())
    expect(update().status).toBe(0)
  })
  it("lets an older kit be swapped for the kit on disk", () => {
    kitOnDisk(); sealFor(LIVE + KIT("old()"), "X"); html(LIVE + KIT())
    expect(update().status).toBe(0)
  })
  it("refuses a kit block that is not the kit on disk", () => {
    kitOnDisk(); sealFor(LIVE, "X"); html(LIVE + KIT("fv();fetch('x')"))
    expect(update().status).toBe(2)
  })
  it("refuses when anything else on the page changed", () => {
    kitOnDisk(); sealFor(LIVE, "X"); html('<h1>Reel 2</h1><video src="v/new.mp4" poster="i/p.jpg"></video>' + KIT())
    expect(update().status).toBe(2)
  })
  it("refuses a page sealed from another link", () => {
    kitOnDisk(); sealFor(LIVE, "OTHER"); html(LIVE + KIT())
    expect(update().status).toBe(2)
  })
  it("refuses a kit update sealed without a link", () => {
    kitOnDisk(); seal(LIVE); html(LIVE + KIT())
    expect(update().status).toBe(2)
  })
})
