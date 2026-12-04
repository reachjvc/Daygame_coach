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

## The video pipeline (doc 8 owns these lines)
- Read `docs/video-pipeline.md` first. The live pipeline is private, in `~/.cache/daygame-research/capture/` and `whole10/`;
  `scripts/training-data/` is the old pipeline (last run 2026-08-05).
- Old stages: `.venv/bin/python -u scripts/training-data/<stage>`, never system python; LLM runs inside `( unset CLAUDECODE; ... )`.
  Its one entrypoint is `batch/batch-pipeline.sh`.
- Fail closed: an empty LLM result is a BLOCK, never a pass. Count from the files on disk by YouTube ID, never from docstrings,
  logs or "COMPLETE" lines.
- Never create or delete `~/.cache/daygame-research/capture/prod/PAUSE_CLAUDE`: the pause is his.
- Every GPU job goes through `~/.cache/daygame-research/tools/gpu_gate.py` (his rule, 2026-11-21).
