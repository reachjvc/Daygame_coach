# Your next plan: nothing gets lost, and a button to start again

**Status (30 Dec 2026):** live since a8766d58, with all four migrations. Never put an older build live. His yes, 30 Dec: "yes, build the saving fix and the new plan button".
His yes to go live, 30 Dec: "Just make it live. Make sure my old plan is definitely saved to a database, so that i can never lose it".

His words: *"I want people to be in a flow, where what they have input never gets deleted, unless they deliberately want
that. [...] i need to know that my real (old) plan is fully saved, and i need to see a button that makes sense for
starting a new plan. The thing is, i successfully did what this season called for, so this is like a normal flow."*

## What he will see
1. Today, when the season ends (or is over): "Season done. Start your next plan". The Season page has the button at any time.
2. The flow: how it went, what changes (only the season, or the whole plan), then each old answer beside a new one: keep it
   or change it. The old plan stays active until "Start this plan". The draft is kept on the account.
3. "Earlier plans": every old plan, read only. Deleting one asks twice. "Start over" keeps the old plan there too.

## Parts
1. Save engine from branch `plan-engine` (Nov), merged. It serves `/plan/new`. Removed parts are archived, not deleted.
2. Migrations, in this order: `20261230150000` (tables), deploy, wait for the new buildId on `/api/healthz`, then
   `20261230150100` (save function: the old code cannot run beside it), then `20261230150200` (rounds and draft), then
   `20261230150300` (one copy of every written plan, so the old plan is kept before anybody presses Start).
   Done 30 Dec, after a fresh backup. The code must never go back past the first build that reads `archived_at` (older code
   would show every removed part again); undo scripts run newest first and refuse the wrong order.
3. `/plan` keeps unsent changes over a reload and lays them on the account's plan.
4. The flow at `/plan/next` (his real plan) and `/plan/new/next` (the copy); `/plan/earlier` for the old plans.

Claude's picks: old plans are kept as one whole copy each (`life_plan_rounds`); the last 20 automatic copies stay as well.

## Known limit
Two devices open at the same moment, both editing the same journal line of the same day: the later save wins. (Edits made
offline are merged: both texts are kept.) To solve before `/plan` is replaced.

## Next, after he has used it
Replace `/plan` with the new version, in the order he picks.
