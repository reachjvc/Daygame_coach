#!/usr/bin/env node
// Content gate (private docs: ~/research/private-docs/content/README.md, "How work is checked"). A Claude Code PreToolUse hook on
// the Artifact tool. It judges every content page: one whose folder is in a content folder (CONTENT_DIRS), one marked
// <meta name="content-piece">, and any page that carries sound or video. Such a page is refused unless all of these hold:
//  0. checks.json comes from the content loop's run_checks.py (kit 2 or newer: the "working on" line, the fresh checker,
//     his notes filed under their parts and the weekly review are all checked there), and it saw this exact page file.
//  1. <page folder>/checks.json, written by ~/.cache/daygame-research/content/kits/run_checks.py, passes and lists
//     every media file being published with the same content hash (a file changed after the checks is caught).
//  2. checks.json is the exact file run_checks.py wrote: its sha256 is in run_checks.py's run log, so a hand-edited
//     result is refused (lock added 2026-12-04, his ask: checks that cannot be talked around).
//  3. Every exempt file (an old version or a reel we copy) is named on the page itself, inside the element marked
//     data-gate="exempt", so an excuse is never hidden from him. Only the reasons "old" and "ref" are accepted.
//  4. A file checked as a short option clip is at most 20 s long.
//  5. checks.json carries the open_faults list (known faults left in, from <page>/open-faults.json) and names the piece
//     file, and every note in it has a status. Known faults never go on his page: a page with a red box
//     (data-gate="open-faults") is refused (his SG3-7, 17 Dec 2026: "i dont need all these ... "known weakspots""; it
//     was required until 18 Dec). The change list and notes ledger were dropped 11 Dec 2026 for the same reason.
//  A VerKit page is read through its newest version (the one he sees first).
// Not content (his ask, 16 Dec 2026: "so it doesnt block other work where it is not applicable"): a page outside the content
// folders, not marked content-piece, that carries <meta name="not-content" content="<what it is>">, passes without content
// checks when <page folder>/media-sources.json names, for every sound or video file it sends or shows, the source it was cut
// from ({"<published path>": {"src": <absolute path>, "t0": s, "t1": s}}): the source exists under a non-content source
// folder (coach-video downloads, his field recordings; SOURCE_ROOTS) and each file sent is as long as t1 - t0. A reel is
// edited from many pieces, so it cannot show one such source; a page marked both ways is judged as content.
// Other pages without sound or video and server-side copies of already published files pass. An asset upload of media, an update that
// sends only page text naming media, and an "old" exemption with no earlier passing check are all judged (6 Dec 2026, attack round 8).
// Any crash or unreadable input refuses the page (exit 2).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { spawnSync } from "node:child_process";

// A crash must refuse the page: Claude Code blocks on exit 2 only, and an uncaught error exits 1 (the page goes through).
const crash = (e) => { process.stderr.write(`Reel gate: the gate itself failed (${e?.message || e}); refusing the page. Tell the owner.\n`); process.exit(2); };
process.on("uncaughtException", crash);
process.on("unhandledRejection", crash);

// A file is media unless its extension is on the harmless list: a video renamed ".bin" or ".m4v" must not walk through.
const SAFE = /\.(html?|css|[cm]?js|jsx?|tsx?|json|jsonl|txt|md|py|sh|ya?ml|log|tsv|png|jpe?g|svg|webp|avif|ico|woff2?|ttf|otf|csv|map)$/i;
const AUDIO = /\.(mp3|wav|ogg|m4a|opus|flac|aac)$/i;
const MEDIA = { test: (k) => !SAFE.test(k) };
const VIDEO = { test: (k) => !SAFE.test(k) && !AUDIO.test(k) };
const CLIP_MAX_S = 20;
const EXEMPT_OK = new Set(["old", "ref"]);
const STATUS = /\*\*(DONE|OPEN|DROPPED|SUPERSEDED|UNCLEAR|VERDICT)\b/;
const KIT_MIN = 2;
const CONTENT_DIRS = (process.env.REEL_GATE_CONTENT_DIRS ??
  [".cache/daygame-research/content", ".cache/daygame-research/celeb-reels"].map((d) => path.join(os.homedir(), d)).join(path.delimiter))
  .split(path.delimiter).filter(Boolean).map((d) => path.resolve(d));
const RUN_LOG = process.env.REEL_GATE_LOG || path.join(os.homedir(), ".cache/daygame-research/content/kits/runs.log");

let raw = "";
for await (const c of process.stdin) raw += c;
let inp;
try { inp = JSON.parse(raw); } catch { crash(new Error("its input was not readable")); }
// The artifacts server has its own publish tool, publish_files ({files: [{as: served path, path: file on disk}], slug}). It
// reached him past this gate until 30 Dec 2026; it is judged as the same publish now.
const viaServer = inp.tool_name === "mcp__claude-artifacts__publish_files";
if (inp.tool_name !== "Artifact" && !viaServer) process.exit(0);
const fromServer = (i) => {
  const sent = (Array.isArray(i.files) ? i.files : []).filter((e) => e?.as).map((e) => {
    if (typeof e.path !== "string") crash(new Error(`${e.as} names no file on disk`));
    return { as: e.as.replace(/^\.?\//, ""), path: path.resolve(inp.cwd || process.cwd(), e.path) };
  });
  const page = sent.find((e) => e.as === "index.html");
  const whole = sent.find((e) => e.path.endsWith(path.sep + e.as));   // the page folder, when only its media is sent
  const root = page ? path.dirname(page.path) : whole ? whole.path.slice(0, -(whole.as.length + 1)) : undefined;
  return { action: "publish", root, file_path: page?.path, files: Object.fromEntries(sent.map((e) => [e.as, e.path])) };
};
const t = viaServer ? fromServer(inp.tool_input || {}) : inp.tool_input || {};
if ((t.action || "publish") !== "publish") process.exit(0);
const isAsset = !!t.asset;

const cwd = inp.cwd || process.cwd();
const base = t.root ? path.resolve(cwd, t.root) : cwd;
const pairs = [];
const f = t.files;
if (isAsset) {
  // An asset upload carries the file itself (file_path, or file_paths). Copies from another artifact (from_url) were
  // gated when first published. The checks.json sits in the folder of the uploaded file.
  for (const p of [t.file_path, ...(Array.isArray(t.file_paths) ? t.file_paths : [])]) {
    if (typeof p === "string" && MEDIA.test(p)) pairs.push([path.basename(p), path.resolve(cwd, p)]);
  }
} else if (Array.isArray(f)) {
  for (const e of f) { const p = typeof e === "string" ? e : e?.path; if (p) pairs.push([p, path.resolve(base, p)]); }
} else if (f && typeof f === "object") {
  for (const [k, v] of Object.entries(f)) {
    if (v == null) continue;
    if (typeof v === "string") pairs.push([k, path.resolve(base, v)]);
    else if (v.from) pairs.push([k, path.resolve(base, v.from)]);
  }
}
const media = pairs.filter(([k]) => MEDIA.test(k));
// An update that sends only the page text still shows media published earlier: when the page names a media file,
// it is judged as a media page (checks.json, exempt box, piece file), not waved through.
const MAX_PAGE = 2 * 1024 * 1024;   // the box search is slow on huge pages, and a timeout would let it through
// A page over 2 MB is not searched in detail. A quick plain scan (no slow pattern) looks for any sign of sound or video:
// none found = it is not a reel page and passes like any other page; any sign = refused, because it is too big to check.
const MEDIA_SIGN = /\.(?:mp4|mov|webm|mp3|wav|ogg|m4a)\b|<video|<audio|data:(?:video|audio)\//i;
const pageText = (() => {
  if (isAsset || !t.file_path) return "";
  try {
    const p = path.resolve(cwd, t.file_path);
    const text = fs.readFileSync(p, "utf8");
    if (text.length > MAX_PAGE) {
      if (MEDIA_SIGN.test(text)) crash(new Error("the page is bigger than 2 MB and names sound or video, so it cannot be checked"));
      return "";
    }
    return text;
  } catch (e) { if (/bigger than 2 MB/.test(String(e?.message))) throw e; return ""; }
})();
const namedMedia = [...pageText.matchAll(/(?:src|href|poster|data-src)=["']([^"']+?\.(?:mp4|mov|webm|mp3|wav|ogg|m4a))(?:[?#][^"']*)?["']/gi)].map((m) => m[1]);
const sentKeys = new Set(media.map(([k]) => k));
const namedOnly = namedMedia.map((k) => k.replace(/^\.?\//, "")).filter((k) => !sentKeys.has(k));   // shown on the page, not sent now
const htmlOnly = namedOnly.length > 0;
const pageDir = isAsset && t.file_path ? path.dirname(path.resolve(cwd, t.file_path)) : t.root ? base : t.file_path ? path.dirname(path.resolve(cwd, t.file_path)) : base;
const inContentDir = CONTENT_DIRS.some((d) => pageDir === d || pageDir.startsWith(d + path.sep));
const marked = /<meta[^>]+name=["']content-piece["']/i.test(pageText);
const contentPage = !isAsset && !!t.file_path && (inContentDir || marked);
// He reviews finished films, never scripts to choose from (his ask, 30 Dec 2026: "I dont want to read a bunch of scripts, i want to
// look at a bunch of finished films"). A page built outside the content folders that lays out a reel script (a script box with
// a "hook" part) and carries no film is refused.
const scriptOnly = /(?:class|aria-label)=["']script["']/i.test(pageText) && />\s*hook\s*</i.test(pageText);
if (!media.length && !htmlOnly && !contentPage && scriptOnly) {
  process.stderr.write("Content gate: this page shows a reel script and no film. Build the film first (a stand-in voice is fine), in the " +
    "content folder, and show the script in its own tab beside it (~/research/private-docs/content/README.md).\n");
  process.exit(2);
}
if (!media.length && !htmlOnly && !contentPage) process.exit(0);

// Not content: every sound or video file must come from a non-content source (see the top of this file).
const notContent = /<meta[^>]+name=["']not-content["']/i.test(pageText);
if (notContent && !contentPage && !isAsset && !inContentDir) {
  const SOURCE_ROOTS = (process.env.REEL_GATE_SOURCE_ROOTS ??
    [".cache/daygame-research/capture/src", "research/recordings-usb"].map((d) => path.join(os.homedir(), d)).join(path.delimiter))
    .split(path.delimiter).filter(Boolean).map((d) => { try { return fs.realpathSync(d); } catch { return path.resolve(d); } });
  const FFPROBE = process.env.REEL_GATE_FFPROBE || "ffprobe";
  const refuse = (msg) => {
    process.stderr.write(`Content gate (not-content page): ${msg}\nA page marked not-content needs <page folder>/media-sources.json: ` +
      `{"<published path>": {"src": "<source file>", "t0": <s>, "t1": <s>}} for every sound or video file, each source under ` +
      `${SOURCE_ROOTS.join(" or ")}. A content page drops the marker and runs the content checks instead.\n`);
    process.exit(2);
  };
  let src;
  try { src = JSON.parse(fs.readFileSync(path.join(pageDir, "media-sources.json"), "utf8")); } catch { refuse(`no readable media-sources.json in ${pageDir}`); }
  const seconds = (p) => {
    const r = spawnSync(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], { encoding: "utf8" });
    const d = parseFloat(r.stdout);
    if (r.status !== 0 || !Number.isFinite(d)) throw new Error(`could not read the length of ${p}`);
    return d;
  };
  const wrong = [];
  for (const [k, file] of [...media, ...namedOnly.map((n) => [n, null])]) {
    const e = src[k];
    if (!e || typeof e.src !== "string") { wrong.push(`${k}: no source in media-sources.json`); continue; }
    let real;
    try { real = fs.realpathSync(e.src); } catch { wrong.push(`${k}: its source ${e.src} does not exist`); continue; }
    if (!SOURCE_ROOTS.some((d) => real.startsWith(d + path.sep))) { wrong.push(`${k}: its source ${e.src} is not in a non-content source folder`); continue; }
    if (file) {
      const span = e.t1 - e.t0;
      if (!(span > 0)) { wrong.push(`${k}: t0 and t1 are missing or out of order`); continue; }
      const d = seconds(file);
      if (Math.abs(d - span) > 1) wrong.push(`${k}: it is ${d.toFixed(1)} s long, but its source span is ${span.toFixed(1)} s`);
    }
  }
  if (wrong.length) refuse(wrong.slice(0, 14).join("\n"));
  process.exit(0);
}

// A first-look-only update (his ask, 19 Dec 2026: "looking at the reel tracker page or any reel, ... i can see what it
// would look like on IG"). An update of a page already published (url given) that sends no files passes when, with every
// first-look box taken out, it is byte for byte a page copy sealed by `firstlook.py seal <saved live page>` (the sha256 of
// that copy, its own boxes taken out, is a line in kits/firstlook-seals.log), and every box holds pictures only.
// So nothing on the page changes but the boxes, and a box cannot carry sound or video in.
// The same holds for the "See it on Instagram" / "Full size" kit (his note WH2-1, 21 Dec 2026: "for every single page, i
// need to be able to see it like on instagram"): a block <!--fullview-->...<!--/fullview--> may be added or swapped, but
// only when it is byte for byte the kit as it is on disk (kits/fullview: fullview.css and fullview.js), so nothing else
// rides in with it. The seal strips old kit blocks too, so a page with an older kit can get the new one.
const FL_BOX = /<section class="card firstlook" data-gate="first-look"[\s\S]*?<\/section>/g;
const FV_BLOCK = /<!--fullview-->[\s\S]*?<!--\/fullview-->/g;
// A box is pictures and words only: no code, frame or embed that could fetch sound or video after load.
const BOX_CODE = /<(?:script|iframe|object|embed|link|style|meta|base|form)\b|\son[a-z]+\s*=|javascript:/i;
const SEALS = process.env.REEL_GATE_SEALS || path.join(os.homedir(), ".cache/daygame-research/content/kits/firstlook-seals.log");
const FV_DIR = process.env.REEL_GATE_FULLVIEW || path.join(os.homedir(), ".cache/daygame-research/kits/fullview");
const fvKit = () => {
  try {
    return `<!--fullview--><style>${fs.readFileSync(path.join(FV_DIR, "fullview.css"), "utf8")}</style>` +
      `<script>${fs.readFileSync(path.join(FV_DIR, "fullview.js"), "utf8")}</script><!--/fullview-->`;
  } catch { return null; }
};
if (!isAsset && t.url && t.file_path && !pairs.length && pageText) {
  const boxes = pageText.match(FL_BOX) || [];
  const kits = pageText.match(FV_BLOCK) || [];
  const kit = kits.length ? fvKit() : null;
  if ((boxes.length || kits.length) && boxes.every((b) => !MEDIA_SIGN.test(b) && !BOX_CODE.test(b)) && kits.every((k) => k === kit)) {
    let seals = "";
    try { seals = fs.readFileSync(SEALS, "utf8"); } catch { /* none sealed */ }
    const bare = crypto.createHash("sha256").update(pageText.replace(FL_BOX, "").replace(FV_BLOCK, ""), "utf8").digest("hex");
    // A kit update must go to the page it was sealed from: the seal line then carries that page's link id (21 Dec 2026,
    // two helpers shared a file name and sent one reel's sealed page to another reel's link).
    const id = (String(t.url).match(/artifact\/([A-Za-z0-9_-]+)/) || [])[1] || "";
    const lines = seals.split("\n").map((l) => l.trim());
    // A box-only update also takes an old seal without a link; a seal with a link counts only for that link.
    if (lines.includes(`${bare} ${id}`) || (!kits.length && lines.includes(bare))) process.exit(0);
  }
}

const block = (msg) => {
  process.stderr.write(`Content gate: ${msg}\nRun python3 ~/.cache/daygame-research/content/kits/run_checks.py <page folder> ` +
    `--piece <piece file> [--exempt v/last.mp4:old] in the folder you publish, fix what fails, then publish with ` +
    `root = that folder. Never edit checks.json by hand (~/research/private-docs/content/README.md).\n`);
  process.exit(2);
};
const cj = path.join(pageDir, "checks.json");
if (!fs.existsSync(cj)) block(`no checks.json in ${pageDir}`);
const cjBytes = fs.readFileSync(cj);
let c;
try { c = JSON.parse(cjBytes.toString("utf8")); } catch { block("checks.json is not readable JSON"); }

// Lock 2: the result must be the one run_checks.py wrote.
const sha256 = (b) => crypto.createHash("sha256").update(b).digest("hex");
let log = "";
try { log = fs.readFileSync(RUN_LOG, "utf8"); } catch { /* no runs yet */ }
if (!log.includes(sha256(cjBytes))) block("checks.json was not written by run_checks.py (edited by hand, or copied). Run the checks again.");

const html = (() => {
  const p = t.file_path && !isAsset ? path.resolve(cwd, t.file_path) : null;
  let s = "";
  try { s = p ? fs.readFileSync(p, "utf8") : ""; } catch { return ""; }
  // A VerKit page (one page, every version, picker on top) keeps each version gzip+base64 in a
  // <script data-vk> block, newest first. He sees the newest by default, so the boxes are read from it.
  const vk = /<script[^>]*data-vk=["']v\d+["'][^>]*>([A-Za-z0-9+/=\s]+)<\/script>/.exec(s);
  if (vk) { try { return zlib.gunzipSync(Buffer.from(vk[1], "base64")).toString("utf8"); } catch { return ""; } }
  return s;
})();
// The inner text of the first element carrying data-gate="<name>" (up to its matching close is overkill: the
// box runs to the next data-gate marker or the end, which is enough to find names inside it).
const box = (name) => {
  const i = html.search(new RegExp(`data-gate=["']${name}["']`));
  if (i < 0) return null;
  const rest = html.slice(i + 1);
  const j = rest.search(/data-gate=["']/);
  return j < 0 ? rest : rest.slice(0, j);
};

// Every run of run_checks.py is a line in the log; an "old" file is one that passed in an earlier run.
const passedBefore = (hash) => log.split("\n").some((l) => {
  try { return Object.values(JSON.parse(l).media || {}).some((m) => m.sha1 === hash && m.status === "pass"); } catch { return false; }
});
const sha1 = (p) => crypto.createHash("sha1").update(fs.readFileSync(p)).digest("hex");
const bad = [];
let newVideo = false;
if (htmlOnly) {
  for (const k of namedOnly) {
    const r = c.media?.[k];
    if (!r) { bad.push(`${k}: named on the page but not in checks.json`); continue; }
    if (r.status === "exempt") { const ex = box("exempt"); if (ex === null || !ex.includes(path.basename(k))) bad.push(`${k}: exempt, but the page does not name it in its data-gate="exempt" box`); continue; }
    if (VIDEO.test(k)) newVideo = true;
    if (r.status !== "pass") bad.push(`${k}: ${r.why || r.status}`);
  }
}
for (const [k, src] of media) {
  const r = c.media?.[k];
  if (!r) { bad.push(`${k}: not checked`); continue; }
  let h;
  try { h = sha1(src); } catch { bad.push(`${k}: file not found`); continue; }
  if (r.sha1 !== h) { bad.push(`${k}: changed after the checks ran`); continue; }
  if (r.status === "exempt") {
    if (r.why === "old" && !passedBefore(r.sha1)) bad.push(`${k}: exempt as "old", but no earlier check of this exact file passed (an old version must have been checked and published before)`);
    if (!EXEMPT_OK.has(r.why)) bad.push(`${k}: exempt as "${r.why}"; only "old" (an earlier version) or "ref" (a reel we copy) may be exempt`);
    const ex = box("exempt");
    if (ex === null || !ex.includes(path.basename(k))) bad.push(`${k}: exempt, but the page does not name it in its data-gate="exempt" box`);
    continue;
  }
  if (VIDEO.test(k)) newVideo = true;
  if (r.clip && !(typeof r.secs === "number" && r.secs <= CLIP_MAX_S)) bad.push(`${k}: checked as a clip but is ${r.secs ?? "?"} s long (clips are at most ${CLIP_MAX_S} s)`);
  if (r.status !== "pass") bad.push(`${k}: ${r.why || r.status}`);
}
if (c.pass !== true) bad.push("checks.json fails: " + (c.fail_reasons || []).slice(0, 6).join("; "));

// Lock 0: a content page went through the content loop's checks, and the checks saw this exact page file.
if (!isAsset && t.file_path) {
  if (!(typeof c.kit === "number" && c.kit >= KIT_MIN)) bad.push(`checks.json is from an older run_checks.py (kit ${c.kit ?? 1}); run it again`);
  let ph = null;
  try { ph = sha1(path.resolve(cwd, t.file_path)); } catch { /* unreadable page */ }
  if (!ph || !Object.values(c.html || {}).includes(ph)) bad.push("the page file changed after the checks ran (or the checks never saw it); run the checks again");
}

// Lock 5: what he must see on a page with a new video (an asset upload has no page text to check).
if (newVideo && !isAsset) {
  if (!Array.isArray(c.open_faults)) bad.push("checks.json has no open_faults list (run_checks.py too old)");
  if (box("open-faults") !== null) bad.push('the page shows a box of known faults (data-gate="open-faults"); known faults stay in open-faults.json and the piece file, never on his page');

  let piece = "";
  try { piece = c.piece ? fs.readFileSync(c.piece, "utf8") : ""; } catch { /* missing */ }
  if (!piece) bad.push("checks.json names no readable piece file (run_checks.py --piece <file>)");
  else {
    // Section "## 3." of the piece file holds every note, one line each, starting "- **<code>".
    const sec = piece.split(/^## /m).find((x) => x.startsWith("3.")) || "";
    const notes = sec.split("\n").filter((l) => l.startsWith("- **"));
    const open = notes.filter((l) => !STATUS.test(l));
    if (!notes.length) bad.push('the piece file lists no notes under "## 3."');
    if (open.length) bad.push(`${open.length} notes in the piece file have no status, e.g. ${open[0].trim().slice(0, 60)}`);
  }
}
if (bad.length) block(bad.slice(0, 14).join("\n"));
process.exit(0);
