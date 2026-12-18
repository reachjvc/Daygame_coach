/**
 * ONE NOTIFICATION REACHES THE PERSON'S BROWSERS AND THEIR PHONE APP.
 *
 * `sendToPerson` sends to browsers through web push, as always, and to the
 * phone app through Firebase (src/notifications/fcmSender.ts) only when the
 * server has the Firebase key. Faked at the edges: the repo, `web-push`, and
 * the network (Google's token endpoint and Firebase). The key is a throwaway
 * RSA key made here, so no real key is anywhere in the repo.
 */
import { generateKeyPairSync } from "node:crypto"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const repo = vi.hoisted(() => ({
  devicesForSending: vi.fn(async () => [] as unknown[]),
  devicesForTimer: vi.fn(async () => [] as unknown[]),
  appDevicesFor: vi.fn(async () => [] as unknown[]),
  openSend: vi.fn(async () => "send-1" as string | null),
  closeSend: vi.fn(async () => {}),
  readNotificationSecret: vi.fn(async () => "x"),
  recordDeviceOutcome: vi.fn(async () => {}),
}))
vi.mock("@/src/db/notificationsRepo", () => repo)
const webpush = vi.hoisted(() => ({ sendNotification: vi.fn(async () => ({ statusCode: 201 })) }))
vi.mock("web-push", () => ({ default: webpush }))
vi.mock("@/src/db/planSandbox", () => ({ isSandboxUser: async () => false }))

import { resetFcmForTests } from "@/src/notifications/fcmSender"
import { sendToPerson } from "@/src/notifications/pushService"

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 })
const KEY = JSON.stringify({
  project_id: "demo-project",
  client_email: "sender@demo-project.iam.gserviceaccount.com",
  private_key: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
})
const PHONE = { id: "phone-1", token: "t".repeat(40) }
const WEB = { id: "web-1", endpoint: "https://fcm.googleapis.com/fcm/send/abc", p256dh: "k", auth: "a" }
const payload = () => ({ title: "Ping", body: "What are you doing?", url: "/audit", tag: "audit-ping", kind: "audit-ping" as const })

/** The network: Google's token endpoint, then Firebase, which answers with `firebase`. */
function network(firebase: { status: number; body?: unknown }) {
  const calls: { url: string; body: string }[] = []
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: { body: string | URLSearchParams }) => {
      calls.push({ url, body: String(init.body) })
      if (url.includes("oauth2")) return new Response(JSON.stringify({ access_token: "access", expires_in: 3600 }), { status: 200 })
      return new Response(JSON.stringify(firebase.body ?? {}), { status: firebase.status })
    }),
  )
  return calls
}

beforeEach(() => {
  vi.clearAllMocks()
  resetFcmForTests()
  repo.devicesForSending.mockResolvedValue([])
  repo.devicesForTimer.mockResolvedValue([])
  repo.appDevicesFor.mockResolvedValue([])
  repo.openSend.mockResolvedValue("send-1")
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe("a phone app device", () => {
  it("is sent the notification through Firebase, with the same lifetime and replacement as a browser", async () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", KEY)
    repo.appDevicesFor.mockResolvedValue([PHONE])
    const calls = network({ status: 200 })

    const out = await sendToPerson("u1", "audit-ping", payload)

    const send = calls.find((c) => c.url.includes("fcm.googleapis.com/v1/projects/demo-project/messages:send"))
    expect(send, "no call to Firebase").toBeDefined()
    const message = JSON.parse(send!.body).message
    expect(message.token).toBe(PHONE.token)
    expect(message.data).toMatchObject({ title: "Ping", body: "What are you doing?", url: "/audit", tag: "audit-ping" })
    expect(message.android).toEqual({ priority: "HIGH", ttl: "600s", collapse_key: "audit-ping" })
    expect(out).toMatchObject({ devices: 1, delivered: 1, removed: 0 })
    expect(repo.recordDeviceOutcome).toHaveBeenCalledWith("phone-1", "ok")
  })

  it("is skipped quietly, once in the log, when the server has no Firebase key, and the browser still gets it", async () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", "")
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    const calls = network({ status: 200 })
    repo.devicesForSending.mockResolvedValue([WEB])
    repo.appDevicesFor.mockResolvedValue([PHONE])

    const first = await sendToPerson("u1", "audit-ping", payload)
    await sendToPerson("u1", "audit-ping", payload)

    expect(calls).toEqual([])
    expect(repo.appDevicesFor).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(first).toMatchObject({ devices: 1, delivered: 1 })
    expect(webpush.sendNotification).toHaveBeenCalledTimes(2)
  })

  it("is not looked for at all when the key is a garbled value", async () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", "not a key")
    vi.spyOn(console, "warn").mockImplementation(() => {})
    const out = await sendToPerson("u1", "audit-ping", payload)
    expect(repo.appDevicesFor).not.toHaveBeenCalled()
    expect(out.sendId).toBeNull()
  })

  it("is marked gone when Firebase says the token is unregistered", async () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", KEY)
    repo.appDevicesFor.mockResolvedValue([PHONE])
    network({ status: 404, body: { error: { details: [{ errorCode: "UNREGISTERED" }] } } })

    const out = await sendToPerson("u1", "audit-ping", payload)

    expect(out).toMatchObject({ devices: 1, delivered: 0, removed: 1 })
    expect(repo.recordDeviceOutcome).toHaveBeenCalledWith("phone-1", "gone")
  })

  it("is only a failure, never removed, when Firebase refuses the message for any other reason", async () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", KEY)
    vi.spyOn(console, "error").mockImplementation(() => {})
    repo.appDevicesFor.mockResolvedValue([PHONE])
    network({ status: 403, body: { error: { details: [{ errorCode: "SENDER_ID_MISMATCH" }] } } })

    const out = await sendToPerson("u1", "audit-ping", payload)

    expect(out).toMatchObject({ delivered: 0, removed: 0 })
    expect(repo.recordDeviceOutcome).toHaveBeenCalledWith("phone-1", "failed")
  })

  it("is not blamed when the server cannot get a Google access token", async () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", KEY)
    vi.spyOn(console, "error").mockImplementation(() => {})
    repo.appDevicesFor.mockResolvedValue([PHONE])
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 400 })))

    const out = await sendToPerson("u1", "audit-ping", payload)

    expect(out).toMatchObject({ delivered: 0, removed: 0 })
    expect(repo.recordDeviceOutcome).not.toHaveBeenCalled()
  })

  it("does not stop the browsers' send when its own list cannot be read", async () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", KEY)
    vi.spyOn(console, "error").mockImplementation(() => {})
    repo.devicesForSending.mockResolvedValue([WEB])
    repo.appDevicesFor.mockRejectedValue(new Error("column fcm_token does not exist"))
    network({ status: 200 })

    const out = await sendToPerson("u1", "audit-ping", payload)

    expect(out).toMatchObject({ devices: 1, delivered: 1 })
  })

  it("is sent the 6 h timer alert if it shows the timer, but never the silent running-timer push (the app shows its own)", async () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", KEY)
    repo.appDevicesFor.mockResolvedValue([PHONE])
    const calls = network({ status: 200 })

    await sendToPerson("u1", "timetrack-running", payload)
    expect(repo.appDevicesFor).not.toHaveBeenCalled()
    expect(calls).toEqual([])

    await sendToPerson("u1", "timetrack-alert", payload)
    expect(repo.appDevicesFor).toHaveBeenCalledWith("u1", "timer")
  })
})

describe("a browser device", () => {
  it("is sent exactly what it was before the phone app existed", async () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", "")
    vi.spyOn(console, "warn").mockImplementation(() => {})
    repo.devicesForSending.mockResolvedValue([WEB])

    const out = await sendToPerson("u1", "audit-ping", payload)

    expect(webpush.sendNotification).toHaveBeenCalledTimes(1)
    const [sub, body, options] = webpush.sendNotification.mock.calls[0] as unknown as [unknown, string, Record<string, unknown>]
    expect(sub).toEqual({ endpoint: WEB.endpoint, keys: { p256dh: "k", auth: "a" } })
    expect(JSON.parse(body)).toMatchObject({ title: "Ping", tag: "audit-ping" })
    expect(options).toMatchObject({ TTL: 600, urgency: "high", topic: "audit-ping" })
    expect(out).toMatchObject({ devices: 1, delivered: 1, removed: 0 })
  })
})
