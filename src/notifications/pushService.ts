/**
 * SENDING A NOTIFICATION TO A PERSON'S SWITCHED-ON DEVICES.
 *
 * Shared plumbing (Plans/thought.md, R7). The payload is encrypted for each
 * device by `web-push` with that device's own keys; the push service (Google,
 * Mozilla, Apple, Microsoft) can route it but cannot read it.
 *
 * EVERY SEND IS SHORT-LIVED, URGENT AND REPLACES THE LAST ONE.
 *   - TTL 10 minutes: a reminder that could not be delivered by then is
 *     dropped by the push service rather than arriving an hour late. The
 *     running timer's pushes keep 12 hours (TIMER_PUSH_TTL_SECONDS, below).
 *   - Urgency high: the best chance a website gets past battery saving.
 *   - Topic: the push service keeps only the newest undelivered message per
 *     topic, and the worker shows each under one tag, so thirty unanswered
 *     reminders are never thirty notifications.
 *
 * TWO KINDS OF DEVICE. A browser gets the web-push send above. The phone app
 * gets the same notification through Firebase (`fcmSender.ts`), but only once the
 * Firebase key is set on the server; before that, phones are skipped quietly
 * (one log line per server instance) and everything else works as it did.
 * The phone's lock-screen timer is the app's own (TimerNoticePlugin), so the
 * silent "timer running" push is not sent to phones; the 6 h alert is.
 *
 * The keys come from the vault (`notification_secret`), once per server
 * instance. A server with no keys stored refuses to send and says so; it never
 * invents keys, because a new key pair silently orphans every device already
 * registered with the old one.
 */

import webpush from "web-push"
import { isSandboxUser } from "@/src/db/planSandbox"
import { fcmConfigured, sendToPhone, warnFcmOffOnce, type FcmOutcome } from "./fcmSender"
import {
  appDevicesFor,
  closeSend,
  devicesForSending,
  devicesForTimer,
  openSend,
  readNotificationSecret,
  recordDeviceOutcome,
  type SendKind,
} from "@/src/db/notificationsRepo"

export const PUSH_TTL_SECONDS = 600

/**
 * THE RUNNING TIMER LIVES LONGER. A reminder ten minutes late is noise, but
 * "● Gym · since 17:05" is the state of things, and the phone that was off
 * all evening should still show it when it comes back. The topic keeps only
 * the newest undelivered one, so a stop sent after the start replaces it at
 * the push service and a stale "running" is never delivered after a "stopped".
 */
export const TIMER_PUSH_TTL_SECONDS = 12 * 3600
/**
 * The plan's weekly review reminder keeps 6 hours: it is sent once a week and
 * never again, so a phone without signal at 19:00 should still get it that evening.
 */
export const REVIEW_PUSH_TTL_SECONDS = 6 * 3600

/** What the worker shows. `actions` are buttons on the notification (Android and laptops only). */
export interface PushPayload {
  title: string
  body: string
  /** Where tapping it goes. */
  url: string
  /** One tag per kind, so a new one replaces the last on screen. */
  tag: string
  /** The send's row id, carried back by whatever the person answers. */
  promptId?: string
  actions?: { id: string; title: string }[]
  /** No sound and no vibration. Left out: the worker's default, which rings. */
  silent?: boolean
  /** Ring again when it replaces one with the same tag. Left out: the worker's default, which does. */
  renotify?: boolean
  /**
   * "timetrack-running": the worker's Stop button and tap go to the timer.
   * "audit-ping": "Same as before" and "Mute 1 h" post to /api/audit/ping.
   */
  kind?: "timetrack-running" | "audit-ping" | "audit-end"
  /** The audit quarter a ping asks about (its start, ISO). */
  slotAt?: string
  /** The ping's send id, carried back by its buttons. */
  sendId?: string
  /** The time entry a timer notification is about, for its Stop button. */
  entryId?: string
  /** The timer's name, for the worker's own "Stop saved · Gym" when it has no signal. */
  name?: string
}

/** Which devices a kind goes to: pings to the ping switch, the timer to the timer switch. */
function isTimerKind(kind: SendKind): boolean {
  return kind === "timetrack-running" || kind === "timetrack-alert"
}

function topicOf(kind: SendKind): string {
  if (isTimerKind(kind)) return "timer-running"
  return kind
}

export class PushNotConfigured extends Error {
  constructor() {
    super("Notifications are not set up on this server yet")
  }
}

let keys: Promise<{ publicKey: string; privateKey: string } | null> | null = null

/** The public half, for a browser subscribing. Null when the vault has no keys. */
export async function pushKeys(): Promise<{ publicKey: string; privateKey: string } | null> {
  keys ??= Promise.all([readNotificationSecret("push_vapid_public"), readNotificationSecret("push_vapid_private")]).then(
    ([publicKey, privateKey]) => (publicKey && privateKey ? { publicKey, privateKey } : null),
  )
  const result = await keys.catch(() => null)
  // A failed read (database briefly away) is not remembered: the next call asks again.
  if (result === null) keys = null
  return result
}

/**
 * The address the push services may contact about this sender. It must be a
 * `mailto:` or an https URL; the site's own address is used, not a person's
 * email, so no inbox is published to Google, Mozilla or Apple.
 */
function subject(): string {
  const site = process.env.NEXT_PUBLIC_APP_URL
  return site && site.startsWith("https://") ? site : "https://daygame-coach.vercel.app"
}

export type DeviceOutcome = "ok" | "gone" | "failed"

/**
 * What a push service's answer means for the device. 404 and 410 mean the
 * address is dead for good.
 *
 * 401 AND 403 ARE ONLY FAILURES. They say the service refuses this server's
 * key for this address: a subscription made with an earlier key pair (alpha
 * prove-slow-01), which the phone replaces itself the next time a page opens
 * (`subscriptionForPage`, src/notifications/pushClient.ts). Removing the
 * device instead would, were the server's own key pair ever wrong, delete
 * every device in one ping round. They are logged with their status, as
 * every failure is.
 */
export function outcomeOf(statusCode: number | undefined): DeviceOutcome {
  if (statusCode !== undefined && statusCode >= 200 && statusCode < 300) return "ok"
  if (statusCode === 404 || statusCode === 410) return "gone"
  return "failed"
}

export interface SendResult {
  /** Null when the person has no switched-on device: nothing was sent, and nothing recorded. */
  sendId: string | null
  devices: number
  delivered: number
  removed: number
  /** The send log already holds this alert for this entry, so nothing was sent again. */
  alreadySent?: boolean
}

/**
 * Send one notification to every switched-on device of this person, record
 * the send and each device's outcome, and remove devices that are gone.
 * `build` receives the send's id so the payload can carry it.
 *
 * WHICH SWITCH COUNTS DEPENDS ON THE KIND. Reminders and tests go to devices
 * with reminders on; the running timer and its alert go to devices with "Show
 * the running timer" on, and to no other — so a payload carrying an entry's
 * description never reaches a device that did not ask for it.
 */
export async function sendToPerson(
  userId: string,
  kind: SendKind,
  build: (sendId: string) => PushPayload,
  now: Date = new Date(),
  options: { entryId?: string } = {},
): Promise<SendResult> {
  // A copy-space account (src/db/planSandbox.ts) gets no push of any kind, however its
  // reminder rows or devices came to be (Plans/plan-in-steps.md, D7). Every sender
  // reaches a phone only through here.
  if (await isSandboxUser(userId)) return { sendId: null, devices: 0, delivered: 0, removed: 0 }

  const vapid = await pushKeys()
  if (!vapid) throw new PushNotConfigured()

  const timer = isTimerKind(kind)
  const devices = timer ? await devicesForTimer(userId) : await devicesForSending(userId)
  const phones = await phonesFor(userId, kind)
  const count = devices.length + phones.length
  // No device, no send: a row here would count as a reminder nobody could answer.
  if (count === 0) return { sendId: null, devices: 0, delivered: 0, removed: 0 }
  const sendId = await openSend(userId, kind, now, options.entryId)
  if (sendId === null) return { sendId: null, devices: count, delivered: 0, removed: 0, alreadySent: true }
  const content = build(sendId)
  const payload = JSON.stringify(content)
  const ttl = timer ? TIMER_PUSH_TTL_SECONDS : kind === "plan-review" ? REVIEW_PUSH_TTL_SECONDS : PUSH_TTL_SECONDS

  let delivered = 0
  let removed = 0
  await Promise.all(
    devices.map(async (d) => {
      let outcome: DeviceOutcome
      try {
        const res = await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, payload, {
          TTL: ttl,
          urgency: "high",
          topic: topicOf(kind),
          vapidDetails: { subject: subject(), publicKey: vapid.publicKey, privateKey: vapid.privateKey },
          timeout: 10_000,
        })
        outcome = outcomeOf(res.statusCode)
      } catch (error) {
        outcome = outcomeOf((error as { statusCode?: number }).statusCode)
        if (outcome === "failed") {
          // The service's status only: the endpoint is a secret and never logged.
          console.error("[push] send failed", (error as { statusCode?: number }).statusCode ?? "no answer")
        }
      }
      if (outcome === "ok") delivered++
      if (outcome === "gone") removed++
      await recordDeviceOutcome(d.id, outcome).catch((e) =>
        console.error("[push] could not record an outcome", e instanceof Error ? e.message : "unknown"),
      )
    }),
  )

  await Promise.all(
    phones.map(async (d) => {
      const outcome: FcmOutcome = await sendToPhone(
        d.token,
        {
          title: content.title,
          body: content.body,
          url: content.url,
          tag: content.tag,
          kind: content.kind,
          promptId: content.promptId ?? sendId,
          silent: content.silent,
          renotify: content.renotify,
        },
        { ttlSeconds: ttl, collapseKey: topicOf(kind) },
      )
      if (outcome === "ok") delivered++
      if (outcome === "gone") removed++
      // The server's own trouble with Google says nothing about this phone: nothing is recorded against it.
      if (outcome === "ours") return
      await recordDeviceOutcome(d.id, outcome).catch((e) =>
        console.error("[push] could not record an outcome", e instanceof Error ? e.message : "unknown"),
      )
    }),
  )

  await closeSend(sendId, { devices: count, delivered, removed })
  return { sendId, devices: count, delivered, removed }
}

/**
 * The person's phone-app devices for this send. None when the Firebase key is
 * not set (said once), when the kind is the silent running timer (the app shows
 * its own), or when the phone list cannot be read: a phone problem never stops
 * the browsers' send.
 */
async function phonesFor(userId: string, kind: SendKind): Promise<{ id: string; token: string }[]> {
  if (!fcmConfigured()) {
    warnFcmOffOnce()
    return []
  }
  if (kind === "timetrack-running") return []
  try {
    return await appDevicesFor(userId, kind === "timetrack-alert" ? "timer" : "reminders")
  } catch (error) {
    console.error("[push] could not read the phone devices", error instanceof Error ? error.message : "unknown")
    return []
  }
}
