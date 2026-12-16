# Misses: what Claude got wrong, and what catches it now

One line per miss: his words, date, the rule it broke, the check that catches it now. Linked from
`docs/how-we-work.md`. The checks only warn, they never block (his answer, 5 Dec). Each check is proved on a real past
miss before this log says it catches it; "no check yet" means nothing catches it except Claude reading this file.

Checks live in the private research folder (`quit-round6/checks/`): 1 liked list, 2 his words, 3 one harness,
4 tap test. Their score on each past miss is in the "Proof" column once proved.

## The misses

| # | Date | His words | Rule it broke | Check now | Proof |
|---|------|-----------|---------------|-----------|-------|
| 1 | 4 Dec | "i still beleive we need more beliefs, like the ones i have previously liked" (beliefs he had liked were gone from the page) | Never drop a liked thing silently (`reading-his-notes.md`) | 1 liked list | flagged 8 of 8 liked beliefs missing from Quit Flow v1, its first saved version (time travel: liked list as of v1's build) |
| 2 | 4 Dec | "I feel like you've now missed some ... you showed me some before" (g-list) | Never drop a liked thing silently | 1 liked list | same class as row 1; not run on that page on its own |
| 3 | 5 Dec | "See, thats something that you had just quietly removed." (v3-orig-2, the fact questions) | Never drop a liked thing silently | 1 liked list, only if the dropped thing was liked first; here it came from a competitor page, so no check catches it yet | - |
| 4 | 5 Dec | "it is one of your known failures to change something without my having said to do so" (p2-bk-6) | Never change what he liked without his say; show the old liked version beside the new | 1 liked list (kept item whose text changed without a note code) | seeded test: caught |
| 5 | 5 Dec | "my rule? dont think ive said that" (c4-rule-3, on a card that said "Your rule. Nothing is picked") | Never file Claude's idea as his (`how-we-work.md`, Honesty) | 2 his words | flagged "Your rule. The \"lasts\" chips start empty" on Quit Flow v5, plus 2 more; seeded test 4 of 4 |
| 6 | 5 Dec | "Is this your mockup now? what about the animation etc? this looks worse than before" (c4-demo) | Build inside the harness, never a loose mock-up | 3 one harness | flagged the c4 demo phone on Quit Flow v4 and v5; v1 clean |
| 7 | 5 Dec | "if i click the nicotine button again, after the popup, then i want it to go away ... Thats just basic QoL stuff that should have been already checked" (v4-sw-1) | Usable before he sees it (`review-pages.md`) | 4 tap test | flagged "tapping it again leaves the popup open" on all 5 switcher phones of Quit Flow v5, at phone and computer width |
| 8 | 5 Dec | "And you should always be able to find numbers for anything" (c4-rule-2) | Every price a real researched number | no check yet | - |
| 9 | 5 Dec | "I could see you being more creative though" (v4-sw) | Research how others solve it, then ideas from at least 4 different families | no check yet (an attacker asks "one idea in different clothes?") | - |
| 10 | 5 Dec | "show me the competitors again, on the next page we make, until i say i have looked at them" (page-whole) | Competitors on each next page until he 👍s that section | no check yet | - |
| 11 | 28 Nov - 5 Dec | "why not have a new prompt fix all of these" (5 Dec, on finding it): the 28 Nov fix round of the live quit tools sat unsaved and unraised for 7 days | "You are to always just push and commit stuff as you go" (2 Dec) | no check yet (Claude's idea: a daily scan for worktrees with unsaved work older than a day) | - |
| 12 | 16 Dec | "i feel like the entire structure of it was different, when i had made like 2 comments" (belief test round 2: new scale, all book answers swapped, none flagged) | A new round changes only what his notes asked (`reading-his-notes.md`) | no check yet | - |

## How we measure the checks
- (a) Recurrences: each time one of these classes comes back after its check shipped, add a line above with the date
  and "recurred". Target: 0.
- (b) Seeded faults: one injected copy of each past miss with a check, run through the checker. Target: all caught.
  Score on 5 Dec: 3 of 3 (liked list), 2 of 2 (harness), 2 of 2 (tap test control page), 4 of 4 (his words); no
  false warning on the clean copies.

## Learning: how he chooses
His answer (5 Dec): there is no standing rule for choosing among several good options; "make that a learning point,
and simply meta test it over time". Each session logs which way it showed him options and what helped; the lines are
folded in here.
- (none yet)
