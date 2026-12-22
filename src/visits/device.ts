/**
 * WHO IS NOT COUNTED, AND WHAT KIND OF DEVICE A VISIT CAME FROM.
 *
 * Read from the request's browser string at the moment it arrives; the string itself is never stored, only
 * "phone", "tablet" or "computer". Robots and test browsers (our own live checks run headless Chrome) are dropped.
 */

const ROBOT =
  /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|curl\/|wget|python-|node-fetch|axios|go-http|java\/|okhttp|playwright|puppeteer|phantom|selenium|monitor|uptime|pingdom|vercel-screenshot/i

/** True for robots, link previews and automated browsers: their visits are not counted. */
export function isRobot(userAgent: string | null): boolean {
  if (!userAgent || userAgent.length < 20) return true
  return ROBOT.test(userAgent)
}

export type Device = "phone" | "tablet" | "computer"

export function deviceOf(userAgent: string | null): Device | null {
  if (!userAgent) return null
  if (/ipad|tablet|kindle|silk|playbook/i.test(userAgent)) return "tablet"
  if (/android/i.test(userAgent) && !/mobile/i.test(userAgent)) return "tablet"
  if (/mobi|iphone|ipod|android/i.test(userAgent)) return "phone"
  return "computer"
}

/** The two-letter country the host reports (Vercel sets it from the address, which we do not keep). */
export function countryOf(header: string | null): string | null {
  return header && /^[A-Z]{2}$/.test(header) ? header : null
}
