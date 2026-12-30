---
paths:
  - "tests/**"
---
# Tests

His rules: `CLAUDE.md` ("Technical safety": tests never write to the live database; and the line on ample, not brittle tests
that check one clearly defined thing). The rest are Claude's engineering rules.

## Writing a test
- `*.test.ts`: Vitest, `tests/unit/`. `*.integration.test.ts`: Vitest, `tests/integration/`. `*.spec.ts`: Playwright, `tests/e2e/`.
- One clear thing per test. Its name says what it proves.
- Same result every run: no random data, no real clock (freeze it), no fixed sleeps (wait for a condition).
- Not brittle: check what the user sees or what the data says, not class names or exact layout.
- Call the code users trigger (the repo or service function), not raw SQL.
- Never pass by doing nothing: no silent `return`; use `test.skip(condition, reason)`. Setup helpers throw when setup fails.
- A refused write names its constraint or SQLSTATE, never a bare `.rejects.toThrow()`.
- Each test makes its own user (`newUser()`, `tests/db/harness.ts`). Nothing is wiped, so files run in parallel.
  With `TEST_SHARED_USER=1` the cross-user tests must go red.
- Every e2e spec imports `test` from `tests/e2e/fixtures/test.ts`. Tags in `playwright.config.ts` add devices: `@phone`, `@engine`, `@timing`.
- Quit tool specs use `...STILL` (no animations; the hero's walk costs 5 s a test). A test about movement calls `moving(page)`
  first. A test that waits for the clock jumps it with `page.clock.fastForward`, not `runFor` over minutes.
- Every `spawnSync` in a test gets `NODE_ENV: "test"`.
- A bug gets a test that fails before the fix and passes after it. A failing test: fix the cause in the code, not the test.
- Ratchets only fall: `eslint-baseline.json`, `tsc-baseline.json`, `tests/support/writeCoverage.baseline.json`. Lower a baseline
  in the same change as the fix. Never raise one to get past a failure you caused.
- Time Log guard tests and photos have their own rules: `timelog.md`.

## The test database and dev servers
- One shared test database (Docker `supabase_db_daygame-tests`) for every checkout. `test-stack.mjs up`, or the integration
  config, run from a new worktree can rebuild it under other sessions' runs.
- Its base is `tests/db/baseline.sql` plus newer migrations (`supabase db reset` fails). Refresh with `scripts/db/baseline.sh`
  once production has newer migrations (`--check` shows drift). Never hand-write a test schema: one once hid a feature that never saved.
- A migration older than the baseline stamp is skipped unless named in `OLDER_NOT_YET_LIVE` (`scripts/db/test-stack.mjs`).
  Remove an entry once it is live, at the next baseline refresh.
- Test a new migration: `docker exec -i supabase_db_daygame-tests psql -U postgres -v ON_ERROR_STOP=1 < file`, then a copy of
  the integration config without `globalSetup`, with `TEST_STACK_ENV` set.
- A test acts as if your migration is missing: check the column with psql, delete `tests/db/supabase/.temp/assembled.sha256`,
  then `node scripts/db/test-stack.mjs up`.
- The app from a worktree: `next dev --webpack -p <port>` with `NEXT_DIST_DIR=.next-<name>`. Give it the test stack's keys
  (`node scripts/db/test-stack.mjs env`), never `.env.local`: that is the live database.
- Playwright beside a dev server: set `E2E_STACK_ENV` and `PW_BASE_URL`, own `--output`, `--workers=1`. Check the port is free.
- The service worker (offline Time Log) runs only in a production build: `npm run build && npx next start -p 3200`.
- Look at the Time Log without his data: signed out, cookies cleared, `localhost:3000/test/toggl`.
- Stop dev servers before a full typecheck or vitest run: the machine runs out of memory.
