---
paths:
  - "src/*/data/**"
  - "data/**"
  - "docs/research/**"
---
# Bulk-generated data

## Generated data (Claude's engineering rules)
- Read the generated records themselves, not a count or preview.
- Filter on the content, never on handles, filenames or truncated previews.
- Check boundary cases (largest, last, oddly named file) before assuming a mapping holds.
- Assert on meaning, not shape. Pattern: `tests/unit/vice/testimonials.test.ts`.
- The repo is public, so no verbatim source quotes, links or private data in generated files (`docs/tech.md`, "Every session must know" item 6).

## Private work
- Private research work is documented outside this public repo only (CLAUDE.md, doc 8). Never write plans, notes or
  mentions of it in this repo (his rule, 2026-12-04).
