/**
 * THE PHONE APP'S DEVICES, AGAINST THE REAL SCHEMA (migration 20261218120000_push_devices_kind).
 *
 * A `push_devices` row is a browser (address and keys) or the phone app (a Firebase
 * token). The two never mix, browsers' sends never see a phone's row, and the
 * token is as private as a browser's address. The network is faked; the key is a
 * throwaway made here.
 */
import { generateKeyPairSync, randomUUID } from "node:crypto"
import { afterEach, describe, expect, it, vi } from "vitest"
import { asOwner, asUser, newUser } from "@/tests/db/harness"
import {
  appDeviceByToken,
  appDevicesFor,
  devicesForSending,
  listDevices,
  moveAppDevice,
  recordDeviceOutcome,
  registerAppDevice,
  registerDevice,
  removeAppDevice,
  setDeviceEnabled,
} from "@/src/db/notificationsRepo"
import { resetFcmForTests } from "@/src/notifications/fcmSender"
import { sendToPerson } from "@/src/notifications/pushService"

vi.mock("@/src/db/supabase", async (importOriginal) =>
  (await import("@/tests/db/harness")).stackSupabaseModule(await importOriginal())
)
vi.mock("@/src/db/notificationsRepo", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/src/db/notificationsRepo")>()),
  readNotificationSecret: async (name: string) => (name === "notifications_clock_secret" ? null : `test-${name}`),
}))
vi.mock("web-push", () => ({ default: { sendNotification: async () => ({ statusCode: 201, body: "", headers: {} }) } }))

const token = () => `fcm:${randomUUID()}${randomUUID()}`

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  resetFcmForTests()
})

describe("a device row's kind", () => {
  it("is 'web' for a browser, 'app' for the phone, and a row cannot be half of each", async () => {
    const user = await newUser("kind")
    const web = await registerDevice(user.id, { endpoint: `https://fcm.googleapis.com/fcm/send/${randomUUID()}`, p256dh: "k", auth: "a", label: "Chrome" })
    const app = await registerAppDevice(user.id, { token: token(), label: "Android app" })

    const rows = await asOwner((q) => q("select id, kind, endpoint is null as no_address, fcm_token is null as no_token from push_devices where user_id = $1", [user.id]))
    expect(rows.find((r) => r.id === web)).toMatchObject({ kind: "web", no_address: false, no_token: true })
    expect(rows.find((r) => r.id === app)).toMatchObject({ kind: "app", no_address: true, no_token: false })

    await expect(
      asOwner((q) => q("insert into push_devices (user_id, kind, fcm_token, endpoint) values ($1, 'app', $2, 'https://fcm.googleapis.com/x')", [user.id, token()])),
    ).rejects.toMatchObject({ code: "23514", constraint: "push_devices_kind_whole" })
    await expect(
      asOwner((q) => q("insert into push_devices (user_id, kind, endpoint, p256dh, auth) values ($1, 'web', null, 'k', 'a')", [user.id])),
    ).rejects.toMatchObject({ code: "23514", constraint: "push_devices_kind_whole" })
    await expect(
      asOwner((q) => q("insert into push_devices (user_id, kind, fcm_token) values ($1, 'ios', $2)", [user.id, token()])),
    ).rejects.toMatchObject({ code: "23514", constraint: "push_devices_kind_check" })
  })

  it("keeps a phone's token away from every signed-in person, like a browser's address", async () => {
    const user = await newUser("kind-private")
    await registerAppDevice(user.id, { token: token(), label: "Android app" })

    await asUser(user.id, async (q) => {
      expect(await q("select count(*)::int as n from push_devices")).toEqual([{ n: 0 }])
      await expect(q("insert into push_devices (user_id, kind, fcm_token) values ($1, 'app', $2)", [user.id, token()])).rejects.toMatchObject({ code: "42501" })
    })
  })
})

describe("a phone device", () => {
  it("is listed by name without its token, and is not in the browsers' send list", async () => {
    const user = await newUser("phone-list")
    const t = token()
    await registerAppDevice(user.id, { token: t, label: "Android app" }, true, true)

    const listed = await listDevices(user.id)
    expect(listed.map((d) => [d.label, d.enabled, d.timerRunning])).toEqual([["Android app", true, true]])
    expect(JSON.stringify(listed)).not.toContain(t)
    expect(await devicesForSending(user.id)).toEqual([])
    expect((await appDevicesFor(user.id, "reminders")).map((d) => d.token)).toEqual([t])
  })

  it("goes to whoever registered the phone last, as a shared browser does", async () => {
    const first = await newUser("phone-share")
    const second = await newUser("phone-share")
    const t = token()
    await registerAppDevice(first.id, { token: t, label: "Android app" })
    await registerAppDevice(second.id, { token: t, label: "Android app" })

    expect(await listDevices(first.id)).toEqual([])
    expect(await listDevices(second.id)).toHaveLength(1)
    expect((await appDeviceByToken(t))?.userId).toBe(second.id)
  })

  it("keeps its switches and label when Firebase replaces its token, and only for its own person", async () => {
    const user = await newUser("phone-move")
    const other = await newUser("phone-move")
    const before = token()
    const after = token()
    const id = await registerAppDevice(user.id, { token: before, label: "Android app" }, false, true)

    expect(await moveAppDevice(other.id, before, after)).toBe(false)
    expect(await moveAppDevice(user.id, before, after)).toBe(true)

    const [row] = await asOwner((q) => q("select id, fcm_token, enabled, timer_running, label from push_devices where user_id = $1", [user.id]))
    expect(row).toEqual({ id, fcm_token: after, enabled: false, timer_running: true, label: "Android app" })
  })

  it("is removed by its token, for its own person only", async () => {
    const user = await newUser("phone-forget")
    const other = await newUser("phone-forget")
    const t = token()
    await registerAppDevice(user.id, { token: t, label: "Android app" })

    await removeAppDevice(other.id, t)
    expect(await listDevices(user.id)).toHaveLength(1)
    await removeAppDevice(user.id, t)
    expect(await listDevices(user.id)).toEqual([])
  })

  it("is left out when switched off or gone, and the alert list wants the timer switch", async () => {
    const user = await newUser("phone-switch")
    const quiet = await registerAppDevice(user.id, { token: token(), label: "Android app" }, true, false)
    const timer = await registerAppDevice(user.id, { token: token(), label: "Android app" }, false, true)
    const dead = await registerAppDevice(user.id, { token: token(), label: "Android app" }, true, true)
    await recordDeviceOutcome(dead, "gone")

    expect((await appDevicesFor(user.id, "reminders")).map((d) => d.id)).toEqual([quiet])
    expect((await appDevicesFor(user.id, "timer")).map((d) => d.id)).toEqual([timer])
    expect(await setDeviceEnabled(user.id, timer, true)).toBe(true)
    expect((await appDevicesFor(user.id, "reminders")).map((d) => d.id).sort()).toEqual([quiet, timer].sort())
  })
})

describe("sending to a person with a browser and a phone", () => {
  it("reaches both, and records one send for the two", async () => {
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 })
    vi.stubEnv(
      "FIREBASE_SERVICE_ACCOUNT",
      JSON.stringify({ project_id: "demo", client_email: "s@demo.iam.gserviceaccount.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }).toString() }),
    )
    const sentTo: string[] = []
    const realFetch = globalThis.fetch
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: { body: string }) => {
        // the database's own calls pass through; only Google's two addresses are faked
        if (!/oauth2\.googleapis\.com|fcm\.googleapis\.com\/v1/.test(String(url))) return realFetch(url, init as RequestInit)
        if (url.includes("oauth2")) return new Response(JSON.stringify({ access_token: "a", expires_in: 3600 }), { status: 200 })
        sentTo.push(JSON.parse(init.body).message.token)
        return new Response("{}", { status: 200 })
      }),
    )
    const user = await newUser("phone-send")
    const t = token()
    await registerDevice(user.id, { endpoint: `https://fcm.googleapis.com/fcm/send/${randomUUID()}`, p256dh: "k", auth: "a", label: "Chrome" })
    await registerAppDevice(user.id, { token: t, label: "Android app" })

    const out = await sendToPerson(user.id, "test", () => ({ title: "Test notification", body: "x", url: "/settings", tag: "test" }))

    expect(out).toMatchObject({ devices: 2, delivered: 2, removed: 0 })
    expect(sentTo).toEqual([t])
    const sends = await asOwner((q) => q("select kind, devices, delivered from notification_sends where user_id = $1", [user.id]))
    expect(sends).toEqual([{ kind: "test", devices: 2, delivered: 2 }])
  })
})
