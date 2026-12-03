#!/usr/bin/env node
// Reel gate (docs/content/kits/README.md). A Claude Code PreToolUse hook on the Artifact tool.
// It refuses a publish that carries sound or video unless <page folder>/checks.json, written by
// ~/.cache/daygame-research/content/kits/run_checks.py, passes and lists every media file being
// published with the same content hash (so a file changed after the checks is caught).
// Pages without sound or video, asset uploads and server-side copies of already published files pass.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const MEDIA = /\.(mp4|mov|webm|mp3|wav|ogg|m4a)$/i;
let raw = "";
for await (const c of process.stdin) raw += c;
let inp;
try { inp = JSON.parse(raw); } catch { process.exit(0); }
if (inp.tool_name !== "Artifact") process.exit(0);
const t = inp.tool_input || {};
if ((t.action || "publish") !== "publish" || t.asset) process.exit(0);

const cwd = inp.cwd || process.cwd();
const base = t.root ? path.resolve(cwd, t.root) : cwd;
const pairs = [];
const f = t.files;
if (Array.isArray(f)) {
  for (const e of f) { const p = typeof e === "string" ? e : e?.path; if (p) pairs.push([p, path.resolve(base, p)]); }
} else if (f && typeof f === "object") {
  for (const [k, v] of Object.entries(f)) {
    if (v == null) continue;
    if (typeof v === "string") pairs.push([k, path.resolve(base, v)]);
    else if (v.from) pairs.push([k, path.resolve(base, v.from)]);
  }
}
const media = pairs.filter(([k]) => MEDIA.test(k));
if (!media.length) process.exit(0);

const block = (msg) => {
  process.stderr.write(`Reel gate: ${msg}\nRun python3 ~/.cache/daygame-research/content/kits/run_checks.py <page folder> ` +
    `[--exempt v/last.mp4:old] in the folder you publish, fix what fails, then publish with root = that folder ` +
    `(docs/content/kits/README.md).\n`);
  process.exit(2);
};
const pageDir = t.root ? base : t.file_path ? path.dirname(path.resolve(cwd, t.file_path)) : base;
const cj = path.join(pageDir, "checks.json");
if (!fs.existsSync(cj)) block(`no checks.json in ${pageDir}`);
let c;
try { c = JSON.parse(fs.readFileSync(cj, "utf8")); } catch { block("checks.json is not readable JSON"); }
const sha1 = (p) => crypto.createHash("sha1").update(fs.readFileSync(p)).digest("hex");
const bad = [];
for (const [k, src] of media) {
  const r = c.media?.[k];
  if (!r) { bad.push(`${k}: not checked`); continue; }
  let h;
  try { h = sha1(src); } catch { bad.push(`${k}: file not found`); continue; }
  if (r.sha1 !== h) { bad.push(`${k}: changed after the checks ran`); continue; }
  if (r.status === "exempt") continue;
  if (r.status !== "pass") bad.push(`${k}: ${r.why || r.status}`);
}
if (c.pass !== true) bad.push("checks.json fails: " + (c.fail_reasons || []).slice(0, 6).join("; "));
if (bad.length) block(bad.slice(0, 12).join("\n"));
process.exit(0);
