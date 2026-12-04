Audio and speech
- Do not remove noise before speech models on street audio: DeepFilter and MossFormer2 cut her voice (her word error 60-86%).
- The editor's on-screen subtitles carry her quiet replies; without them the machines find fewer of her lines (34-35 of 42 instead of 39).
- Download the original-language audio track, never an AI-dubbed one; choose formats on purpose, never the default.
- YouTube's bot check: one download at a time, a 60 s gap, slow retries (`capture/code/fetch_prod.py`).

Who said it
- When scoring who, the coach's voice-over IS the coach; scoring it as a separate person made 2% error look like 16%.
- pyannote 3.1 on cleaned audio keeps one long background turn under the short ones: read turns on an exclusive timeline (the latest start wins).
- Voice prints taken from voice-over do not match his street voice; on lines under 1 s every voice reading is noise (35% of lines are under 1 s).
- Judges see pieces of at most 240 s, so they lose context; talk to camera mid-set needs a reader of the whole set or video.

Judges and truth
- The frozen test `capture/code/settle_test.py` (sha256 beside it) is the truth check: never edit it, never tune on its answer sets.
- Sonnet judged as well as Opus for merging lines; Haiku never for anything that becomes truth; two runs of one model are not two independent votes.
- Fail closed: an empty LLM result is a BLOCK, never a pass. Count finished work from the files on disk by YouTube id, never from logs, docstrings or "COMPLETE" lines.

Machine
- Never cap a GPU job below its need (a 6 GB cap made Canary fail silently); several jobs overfilling the 8 GB card froze his PC.
- Each model stack gets its own venv; pip into an existing venv upgraded torch and broke it.
- Wait on a PID, never on `pgrep -f` or `pkill -f`. Long jobs live in `~/.cache`, never `/tmp` (see docs/tech.md).

Old pipeline only (`scripts/training-data/`)
- Run stages with `.venv/bin/python -u scripts/training-data/<stage>`, never system python. Its one entrypoint is `batch/batch-pipeline.sh`.
- Launch LLM runs inside `( unset CLAUDECODE; ... )` or they abort with a false "outage". Cron runs lack HF_TOKEN unless the script loads it. After a usage-limit stop, delete the fake fail-closed outputs before counting rejects.
