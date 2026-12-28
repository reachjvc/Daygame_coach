# The live site and the servers on his PC

## The live site

- Vercel, from main: https://10kdaysclub.com (also https://daygame-coach.vercel.app). Database and login: Supabase.
- Vercel Pro ($20/month, $20 of use included), active since 2026-12-25, because the site sells coaching. When it builds: `shipping.md`.
- What is live: `https://10kdaysclub.com/api/healthz` gives `buildId`. It may be behind `origin/main` (`shipping.md`, "When main goes live").
- The site shows visitors only the launch site (quit tools + Time Log; `src/shared/siteScope.ts`). Accounts in the
  Vercel setting `FULL_SITE_ACCOUNTS` (his) see everything, and get a tab on the left edge ("My view" / "Visitor view") that switches to exactly
  what a signed-in visitor sees and back (`SWITCH_COOKIE`; it keeps his own data, so a brand-new account still needs a
  private window). The quit page is the same for everyone and has no tab. His PC's servers need the same setting to show him everything.
- After each production deploy `.github/workflows/live-check.yml` opens the public pages, read-only.
- Visitors: his dashboard at `/admin/visitors` (a Home tile for his account only). Anonymous visits in `site_visits`, one
  compact row each, stored only on the live site, kept 30 days, then daily totals (nightly job `site-visits-roll-up`).
  What a page may send: `src/visits/events.ts`. The quit page's part: `src/quit/page/js/09-count.js`.
- Crashes: `npx tsx scripts/list-errors.ts --hours 24` (table `error_reports`, kept 30 days, no typed text or emails).
- Notifications ring from one database clock, `notifications-clock`, every minute. Stop all: `select cron.unschedule('notifications-clock');`
  (deletes nothing). Start: `select cron.schedule('notifications-clock', '* * * * *', 'select public.notifications_clock_tick()');`.
- The welcome email (`src/email/welcomeEmail.ts`, his words): the same clock sends it to each new account a minute or two after
  it confirms its address, and tries again for 30 days (`welcome_emails`). Needs `RESEND` on Vercel. Somebody waiting
  over two hours turns `/api/healthz/storage` red, which opens an issue assigned to him. Accounts from before it never get it.
  Its pictures in `public/email/` must stay: emails already sent load them.
- Instagram "Comment QUIT" bot: its own database clock, `instagram-clock` (every ten minutes until a key is found, then every minute; stop:
  `select cron.unschedule('instagram-clock');`), calls the same address, which runs `src/instagram/quitReplyService.ts`. It reads new comments on @10kdaysclub, sends the
  link privately and replies under the comment. Off until `INSTAGRAM_ACCESS_TOKEN` is set in Vercel (production); it renews the key itself, and a new
  key pasted there wins. An hour of trouble emails support@. The words it says and what counts as asking: `src/instagram/words.ts`.
- Every address the app is served on must be on Supabase's redirect allow-list, or sign-up and password reset break.
- Never run the rollbacks `20261030120000_thought_frequencies.down.sql` or `20261030130000_thoughts_clock.down.sql`:
  they drop tables the Time Log needs. (Claude)
- Account names and the database id: private notes only.

## Servers on his PC

- His dev server on :3000 is the user service `daygame-dev` (`systemctl --user restart daygame-dev`), on the LIVE database.
  `npm run dev` as well makes a second one on :3001, also live. For anything that saves, run your own server on the test stack.
- Timer `daygame-deploy` (every minute) runs the newest main's Docker image at https://localhost, also on the LIVE database.
  He keeps it: "i dont see the problem in something running on my localhost" (2026-11-28). CI builds the image on each push to
  main (`image-staging`). The Supabase URL and anon key are baked into each image.
- Not in use: the production-server half of `infra/` (Hetzner). Old runbook: `git show 18efdb10:infra/RUNBOOK.md`.
