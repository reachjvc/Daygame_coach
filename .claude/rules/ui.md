---
paths:
  - "src/**/components/**"
  - "app/**"
---
# Screens

- His screen rules (mobile first; every screen fits one phone screen with no scrolling, small phones too; only long reading
  screens scroll): `CLAUDE.md`, "Rules". Check at 390 and 1280 wide; no sideways scroll.
- Check UI changes in the headless browser (Playwright MCP). Fresh users land on `/dashboard`; go straight to the target URL. (Claude)
- localhost:3000 is his dev server on the LIVE database. For anything that saves, run your own server on the test stack (`testing.md`). (Claude)
- Walk the whole lifecycle: do it, undo it, empty state, leave and come back. (Claude)
- Reuse the nearest sibling component and its container width before inventing new ones. (Claude)
- Ask him before reusing an existing icon in a new context. Registry: `src/shared/iconRoles.ts`. (Claude)
- Time Log: a phone change in a shared file stays behind `isMobile`/`sm:`, with PC screenshots before and after (keeps his PC rule, `timelog.md`). (Claude)
- Screenshots go in `.playwright-mcp/`; delete throwaways. (Claude)

## Look rules
Brand, name, his look words and the five look rules R1-R5 (colours from tokens, part colour by address, one name and logo,
page titles, shared building blocks): `docs/product/look.md`. Each is held by a test, except R5 (review on every UI change).
