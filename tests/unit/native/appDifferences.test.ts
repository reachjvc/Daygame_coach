import { readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { describe, expect, it } from "vitest"
import { APP_DIFFERENCES } from "@/src/native/appDifferences"

/**
 * The app and the website may differ only where src/native/appDifferences.ts
 * says so (Plans/app.md, "How we make sure the app never drifts"). This counts
 * every use of the switch in the code and compares it with that list.
 */
const ROOT = join(__dirname, "../../..")
const SWITCH = /\b(WEB_ONLY|APP_ONLY|coreAttrs|isApp|APP_CORE_TOOLS|appGate)\b/g
const FOLDERS = ["app", "components", "src"]
/** Files outside those folders that may use the switch: the proxy holds the app's account rule (src/native/appGate.ts). */
const ROOT_FILES = ["proxy.ts"]

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return files(path)
    return /\.(ts|tsx)$/.test(name) ? [path] : []
  })
}

/** Uses in code: imports and comments do not count. */
function uses(source: string): number {
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1")
    .split("\n")
    .filter((line) => !/^\s*import\b/.test(line))
    .join("\n")
  return code.match(SWITCH)?.length ?? 0
}

describe("the phone app differs from the website only where the list says", () => {
  const found = new Map<string, number>()
  for (const folder of FOLDERS) {
    for (const path of files(join(ROOT, folder))) {
      const file = relative(ROOT, path).replaceAll("\\", "/")
      if (file.startsWith("src/native/")) continue
      const n = uses(readFileSync(path, "utf8"))
      if (n > 0) found.set(file, n)
    }
  }
  for (const file of ROOT_FILES) {
    const n = uses(readFileSync(join(ROOT, file), "utf8"))
    if (n > 0) found.set(file, n)
  }

  it("every file that uses the switch is on the list, with its count", () => {
    const listed = Object.fromEntries(APP_DIFFERENCES.map((d) => [d.file, d.uses]))
    expect(Object.fromEntries(found)).toEqual(listed)
  })
})
