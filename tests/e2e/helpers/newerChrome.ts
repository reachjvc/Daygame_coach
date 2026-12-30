import type { BrowserContext } from "@playwright/test"

/**
 * Newer Chrome returns a promise from every scroll call; the browser these tests run in still returns nothing.
 * `useEffect(() => window.scrollTo(0, 0))` works here and crashes the page there, because React calls what an effect
 * returns. So the tests' pages answer the way newer Chrome does.
 */
export async function scrollLikeNewerChrome(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    const answerWithPromise = (owner: object, name: string) => {
      const real = Reflect.get(owner, name) as (...args: unknown[]) => unknown
      Reflect.set(owner, name, function (this: unknown, ...args: unknown[]) {
        return Promise.resolve(real.apply(this, args))
      })
    }
    for (const name of ["scroll", "scrollTo", "scrollBy"]) {
      answerWithPromise(window, name)
      answerWithPromise(Element.prototype, name)
    }
    answerWithPromise(Element.prototype, "scrollIntoView")
  })
}
