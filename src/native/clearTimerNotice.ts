import { nativePart } from "./nativePart"

/**
 * TAKES THE LOCK-SCREEN TIMER DOWN WHEN A PERSON LEAVES (Plans/app.md, step 7).
 *
 * AppTimerNotice keeps the phone's notice in step with the account, but only
 * on signed-in pages. Log Out and Delete my account land on signed-out pages,
 * where nothing else would take it down: it would go on counting the
 * leaving person's timer, and showing its name, for whoever uses the phone
 * next. Nothing on the website, in an older app or on a phone without the part.
 * Never throws: leaving must not wait on a notice.
 */
export async function clearTimerNotice(): Promise<void> {
  try {
    const hiding = nativePart<{ hide(): Promise<void> }>("TimerNotice")?.hide()
    // A call that never comes back must not hold a person in the app.
    await Promise.race([hiding, new Promise((done) => setTimeout(done, 2_000))])
  } catch {
    // The notice stays until the next sign-in clears it; leaving goes on.
  }
}
