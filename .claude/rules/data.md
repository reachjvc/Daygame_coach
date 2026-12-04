---
paths:
  - "src/*/data/**"
  - "scripts/training-data/**"
  - "data/**"
  - "docs/research/**"
  - "docs/pipeline/**"
---
# Bulk-generated data and the old pipeline

## Generated data (Claude's engineering rules)
- Read the generated records themselves, not a count or preview.
- Filter on the content, never on handles, filenames or truncated previews.
- Check boundary cases (largest, last, oddly named file) before assuming a mapping holds.
- Assert on meaning, not shape. Pattern: `tests/unit/vice/testimonials.test.ts`.
- The repo is public: no verbatim source quotes, links or private data in generated files.

## The old data scripts
- `scripts/training-data/` (old, last run 2026-08-05): run its stages with `.venv/bin/python -u`, never system python; LLM
  runs inside `( unset CLAUDECODE; ... )`. Fail closed: an empty LLM result is a BLOCK, never a pass.
- Private work of this kind is documented outside this public repo only (CLAUDE.md, doc 8). Never write plans, notes or
  mentions of it in this repo (his rule, 2026-12-04).
