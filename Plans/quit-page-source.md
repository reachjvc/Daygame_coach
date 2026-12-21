# One source for the live quit page

Status (21 Dec): built and checked; shipping with this change. Delete this plan when it is on main and leave the lines in `Plans/quit-finish.md`.

## Why
The live quit page is one built file (`public/quit-tool.html`, 1.2 MB). Its source was scattered: a private prototype folder, a
second private folder that cleaned it for the public, direct patches made to the built file on 21 Dec, and two clean in-repo
sources (Your story, If-then plan). A rebuild from the prototype would have silently dropped live changes.

## What changes (plain words)
- The page's source now lives in the repo, in `src/quit/page/`: the page's HTML shell, its styles, its data (one readable file
  per part), and its code (28 files in load order). One command builds the page: `npm run quit:build`. It also puts in Your
  story and the If-then plan with their existing builds.
- A unit test fails when `public/quit-tool.html` is not exactly what the source builds. So the page cannot be patched by hand
  again without the test saying so.
- Nothing the visitor sees changes: the first build is byte for byte the page that was live on `origin/main`.

## Claude's picks and why
- The source of truth is the live page, not the prototype. The prototype holds private research (other products' names, his notes),
  and the public copy was made from it by a clean-up that cannot be run backwards. So the repo source is the live page, split
  into readable files. Cost: the page's code has no comments (the clean-up removed them) and its files are cut by content,
  not by the prototype's own files. Cheaper than any other way that keeps every live change.
- The data keeps its numbers as first written (`2014.0` stays `2014.0`), through a tiny JSON reader in `scripts/quit/lib-json-text.mjs`.
- The prototype folder stays as it is; a README line there says the repo is now the source.

## Dead React tools (`src/quit/tools/`)
Checked below by import, route and test search; written here once checked.

## Not done
- The unshipped "feel" edits in the prototype (`app.js`, `build.py`, `feel2.css`, `feelfit.js`) are not shipped; listed in the report.
- The page's `<meta name="claude:search">` leftover line stays (removing it changes the live page; an easy later cut).
