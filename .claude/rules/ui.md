---
paths:
  - "src/**/components/**"
  - "app/**"
---
# Screens

- "Mobile first: build every screen for phone width, then widen for desktop." (his CLAUDE.md)
  Check at 390 and 1280 wide; no sideways scroll. Brand, name and his look words: `docs/product/look.md`.
- Check UI changes in the headless browser (Playwright MCP). Fresh users land on `/dashboard`; go straight to the target URL. (Claude)
- localhost:3000 is his dev server on the LIVE database. For anything that saves, run your own server on the test stack (`testing.md`). (Claude)
- Walk the whole lifecycle: do it, undo it, empty state, leave and come back. (Claude)
- Reuse the nearest sibling component and its container width before inventing new ones. (Claude)
- Ask him before reusing an existing icon in a new context. Registry: `src/shared/iconRoles.ts`. (Claude)
- Time Log: a phone change in a shared file stays behind `isMobile`/`sm:`, with PC screenshots before and after (keeps his PC rule, `timelog.md`). (Claude)
- Screenshots go in `.playwright-mcp/`; delete throwaways. (Claude)

## Look rules (Claude wrote them, he kept them, 2026-11-19), each held by a test
- R1. Every colour comes from theme tokens, never a Tailwind palette class or raw hex. `tests/unit/shared/colourRatchet.test.ts` (counts may only fall).
- R2. A part's colour is chosen by its address (`data-facet={facetFor(href)}`), never by hand. `tests/unit/shared/facets.test.ts`.
- R3. The name is typed only in `src/shared/brand.ts` (and the JSON data); the mark only in `components/BrandMark.tsx`. `brandName.test.ts`.
- R4. Every page title reads "<Page> · 10K Days Club" via `metadata.title`. `pageTitles.test.ts`.
- R5. Buttons, cards, inputs and tabs come from `components/ui/`. Held by review on every UI change.
