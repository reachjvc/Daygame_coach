// @vitest-environment jsdom

/**
 * Download buttons inside the phone app (src/native/saveDownload.ts). The app's
 * browser ignores a "download" click on an in-memory file; the page hands the
 * file to the phone instead. These check that against a stand-in for the app.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { interceptDownloadClicks, toBase64, type FileSaver } from "@/src/native/saveDownload"

const save = vi.fn<FileSaver["save"]>(async () => {})
let undo: () => void
let original: () => void
/** The real click, put back after each test: the stand-in must not stay on the prototype for later files in this worker. */
const realClick = HTMLAnchorElement.prototype.click

/** Waits for the page's read of the file and the call to the phone. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

beforeEach(() => {
  save.mockClear()
  original = vi.fn()
  vi.stubGlobal("fetch", vi.fn(async () => new Response("a,b\n1,2", { headers: { "content-type": "text/csv" } })))
  // jsdom's own click would try to open the address: a spy stands in for the browser's click.
  HTMLAnchorElement.prototype.click = original
  undo = interceptDownloadClicks(HTMLAnchorElement.prototype, { save })
})

afterEach(() => {
  undo()
  HTMLAnchorElement.prototype.click = realClick
  vi.unstubAllGlobals()
})

function link(attributes: Record<string, string>): HTMLAnchorElement {
  const a = document.createElement("a")
  for (const [name, value] of Object.entries(attributes)) a.setAttribute(name, value)
  return a
}

describe("a download click inside the app", () => {
  it("hands an in-memory file to the phone with the page's file name and type", async () => {
    link({ href: "blob:https://x.test/abc", download: "export.csv" }).click()
    await settle()
    expect(save).toHaveBeenCalledWith({ filename: "export.csv", mime: "text/csv", data: toBase64(new TextEncoder().encode("a,b\n1,2")) })
  })

  it("does not also run the browser's own click (which would do nothing)", async () => {
    link({ href: "blob:https://x.test/abc", download: "export.csv" }).click()
    await settle()
    expect(original).not.toHaveBeenCalled()
  })

  it("leaves an ordinary link click alone", async () => {
    link({ href: "https://x.test/page" }).click()
    await settle()
    expect(original).toHaveBeenCalledTimes(1)
    expect(save).not.toHaveBeenCalled()
  })

  it("tells the page when the phone could not save", async () => {
    undo()
    const onError = vi.fn()
    save.mockRejectedValueOnce(new Error("disk full"))
    undo = interceptDownloadClicks(HTMLAnchorElement.prototype, { save }, onError)
    link({ href: "blob:https://x.test/abc", download: "export.csv" }).click()
    await settle()
    expect(onError).toHaveBeenCalledTimes(1)
  })
})

describe("toBase64", () => {
  it("does not overflow on a file bigger than one slice", () => {
    const big = new Uint8Array(200_000).fill(65)
    expect(atob(toBase64(big))).toBe("A".repeat(200_000))
  })
})
