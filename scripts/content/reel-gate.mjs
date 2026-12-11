#!/usr/bin/env node
// Reel gate (content kits: ~/research/private-docs/content/kits/checks.md, private). A Claude Code PreToolUse hook on the Artifact tool.
// It refuses a publish that carries sound or video unless all of these hold:
//  1. <page folder>/checks.json, written by ~/.cache/daygame-research/content/kits/run_checks.py, passes and lists
//     every media file being published with the same content hash (a file changed after the checks is caught).
//  2. checks.json is the exact file run_checks.py wrote: its sha256 is in run_checks.py's run log, so a hand-edited
//     result is refused (lock added 2026-12-04, his ask: checks that cannot be talked around).
//  3. Every exempt file (an old version or a reel we copy) is named on the page itself, inside the element marked
//     data-gate="exempt", so an excuse is never hidden from him. Only the reasons "old" and "ref" are accepted.
//  4. A file checked as a short option clip is at most 20 s long.
//  5. The page shows a red box (data-gate="open-faults") naming every known fault left in, from
//     <page>/open-faults.json, and a change list (data-gate="changes") where every item names one of his note
//     codes (or says "new piece"), and the notes ledger (data-gate="notes") for the piece; checks.json names the
//     piece file, and every note in it has a status.
//  A VerKit page is read through its newest version (the one he sees first).
// Pages without sound or video and server-side copies of already published files pass. An asset upload of media, an update that
// sends only page text naming media, and an "old" exemption with no earlier passing check are all judged (6 Dec 2026, attack round 8).
// Any crash or unreadable input refuses the page (exit 2).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";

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
const CODE = /\b[A-Z][A-Za-z]{0,5}\d*-[A-Za-z0-9]+\b/;
const RUN_LOG = process.env.REEL_GATE_LOG || path.join(os.homedir(), ".cache/daygame-research/content/kits/runs.log");

let raw = "";
for await (const c of process.stdin) raw += c;
let inp;
try { inp = JSON.parse(raw); } catch { crash(new Error("its input was not readable")); }
if (inp.tool_name !== "Artifact") process.exit(0);
const t = inp.tool_input || {};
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
// it is judged as a media page (checks.json, red box, change list, notes ledger), not waved through.
const MAX_PAGE = 2 * 1024 * 1024;   // a bigger page is refused (the box search is slow on huge pages, and a timeout would let it through)
const pageText = (() => {
  if (isAsset || !t.file_path) return "";
  try {
    const p = path.resolve(cwd, t.file_path);
    if (fs.statSync(p).size > MAX_PAGE) crash(new Error("the page is bigger than 2 MB"));
    return fs.readFileSync(p, "utf8");
  } catch (e) { if (/bigger than 2 MB/.test(String(e?.message))) throw e; return ""; }
})();
const namedMedia = [...pageText.matchAll(/(?:src|href|poster|data-src)=["']([^"']+?\.(?:mp4|mov|webm|mp3|wav|ogg|m4a))(?:[?#][^"']*)?["']/gi)].map((m) => m[1]);
const sentKeys = new Set(media.map(([k]) => k));
const namedOnly = namedMedia.map((k) => k.replace(/^\.?\//, "")).filter((k) => !sentKeys.has(k));   // shown on the page, not sent now
const htmlOnly = namedOnly.length > 0;
if (!media.length && !htmlOnly) process.exit(0);

const block = (msg) => {
  process.stderr.write(`Reel gate: ${msg}\nRun python3 ~/.cache/daygame-research/content/kits/run_checks.py <page folder> ` +
    `--piece <piece file> [--exempt v/last.mp4:old] in the folder you publish, fix what fails, then publish with ` +
    `root = that folder. Never edit checks.json by hand (~/research/private-docs/content/kits/checks.md).\n`);
  process.exit(2);
};
const pageDir = isAsset && t.file_path ? path.dirname(path.resolve(cwd, t.file_path)) : t.root ? base : t.file_path ? path.dirname(path.resolve(cwd, t.file_path)) : base;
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

// Lock 5: what he must see on a page with a new video (an asset upload has no page text to check).
if (newVideo && !isAsset) {
  const faults = Array.isArray(c.open_faults) ? c.open_faults : null;
  const red = box("open-faults");
  if (faults === null) bad.push("checks.json has no open_faults list (run_checks.py too old)");
  else if (red === null) bad.push('the page has no red box (data-gate="open-faults"); it must show every known fault left in, or say none');
  else for (const x of faults) if (!red.includes(String(x).slice(0, 40))) bad.push(`open fault not shown in the red box: ${String(x).slice(0, 80)}`);

  const ch = box("changes");
  if (ch === null) bad.push('the page has no change list (data-gate="changes")');
  else {
    const items = [...ch.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => m[1].replace(/<[^>]+>/g, " "));
    if (!items.length) bad.push("the change list is empty");
    for (const it of items) if (!CODE.test(it) && !/new piece/i.test(it)) bad.push(`a change names none of his notes: "${it.trim().slice(0, 80)}"`);
  }

  if (box("notes") === null) bad.push('the page has no notes ledger (data-gate="notes")');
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
