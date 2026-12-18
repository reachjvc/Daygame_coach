/**
 * FILES THE PAGE MAKES, SAVED ON THE PHONE (mobile/android/.../FileSavePlugin.java).
 *
 * Time Log export, calendar files and the belief card are made in the page as
 * an in-memory file, then a hidden download link is "clicked". A website saves
 * it; the app's WebView has no download manager, so the click does nothing and
 * the button looks dead. Inside the app the click is handed to the phone
 * instead, with the file name the page chose.
 */
export type FileSaver = {
  save(options: { filename: string; mime: string; data: string }): Promise<unknown>
}

type ClickTarget = { click: (this: HTMLAnchorElement) => void }

/** Bytes to base64 (the bridge carries text); in slices, so a big file cannot overflow the call stack. */
export function toBase64(bytes: Uint8Array): string {
  let text = ""
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}

/** Reads the in-memory file behind `href` and gives it to the phone. */
export async function saveBlobOnPhone(href: string, filename: string, saver: FileSaver): Promise<void> {
  const response = await fetch(href)
  const mime = response.headers.get("content-type") || "application/octet-stream"
  await saver.save({ filename, mime, data: toBase64(new Uint8Array(await response.arrayBuffer())) })
}

/**
 * Makes a "download" click on an in-memory file save on the phone. Only that
 * kind of click changes; every other link click is left alone. Returns the undo.
 */
export function interceptDownloadClicks(
  target: ClickTarget,
  saver: FileSaver,
  onError: (error: unknown) => void = () => {},
): () => void {
  const original = target.click
  target.click = function (this: HTMLAnchorElement) {
    if (this.hasAttribute("download") && this.href.startsWith("blob:")) {
      saveBlobOnPhone(this.href, this.download, saver).catch(onError)
      return
    }
    return original.call(this)
  }
  return () => {
    target.click = original
  }
}
