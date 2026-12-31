// @vitest-environment node
/**
 * DOES THIS CHANGE REACH THE TIME LOG? (scripts/ci/timelog-affected.mjs)
 *
 * e2e.yml skips the Time Log's guard tests and photos when the answer is no.
 * A wrong "no" lets a Time Log break reach main untested, so most of these
 * check that every road into the Time Log is followed, and that doubt means yes.
 */
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { describe, expect, test } from "vitest"
import {
  ALWAYS,
  aliasesOf,
  apiPathsOf,
  decide,
  diskRepo,
  importsOf,
  pickBase,
  reaching,
  resolveImport,
  routesFor,
  timelogMap,
} from "../../../scripts/ci/timelog-affected.mjs"

/** A repository held in memory: path → text */
function memoryRepo(files: Record<string, string>) {
  const paths = Object.keys(files)
  return {
    isFile: (p: string) => p in files,
    read: (p: string) => files[p],
    list: (dir: string) => paths.filter((p) => p.startsWith(dir + "/") && !p.slice(dir.length + 1).includes("/")),
    walk: (dir: string) => paths.filter((p) => p.startsWith(dir + "/")),
  }
}

const TSCONFIG = JSON.stringify({ compilerOptions: { paths: { "@/*": ["./*"] } } })

/** A small app: the Time Log page, a feature beside it, the layouts above them, a proxy */
const APP = {
  "tsconfig.json": TSCONFIG,
  "app/layout.tsx": `import "./globals.css"\nimport { Frame } from "@/components/Frame"`,
  "app/globals.css": `@import "./theme.css";`,
  "app/theme.css": `:root {}`,
  "app/(app)/layout.tsx": `export default function L() {}`,
  "app/(app)/time/page.tsx": `import { Screen } from "@/src/timetrack/Screen"`,
  "app/(app)/quit/page.tsx": `import { Quit } from "@/src/quit/Quit"`,
  "app/api/timetrack/sync/route.ts": `import { save } from "@/src/db/timetrackRepo"`,
  "app/api/notifications/tick/route.ts": `import { remind } from "@/src/reminders"`,
  "app/api/quit/route.ts": `import { q } from "@/src/quit/repo"`,
  "app/api/items/[id]/route.ts": `export {}`,
  "components/Frame.tsx": `import { isStaticPage } from "@/src/shared/staticPages.mjs"`,
  "src/timetrack/Screen.tsx": [
    `import { a } from "./hooks"`,
    `const Lazy = dynamic(() => import("./Lazy"))`,
    `fetch("/api/notifications/tick", { method: "POST" })`,
    `fetch(\`/api/items/\${id}\`)`,
    `const icon = "/icon.png"`,
  ].join("\n"),
  "src/timetrack/hooks/index.ts": `export * from "../clock.js"`,
  "src/timetrack/clock.ts": `export const now = 1`,
  "src/timetrack/Lazy.tsx": `export default 1`,
  "src/db/timetrackRepo.ts": `export const save = 1`,
  "src/reminders.ts": `export const remind = 1`,
  "src/quit/Quit.tsx": `import { q } from "./repo"`,
  "src/quit/repo.ts": `export const q = 1`,
  "proxy.ts": `if (path.startsWith("/api/")) {}\nimport { session } from "@/src/session"`,
  "src/session.ts": `export const session = 1`,
  "next.config.mjs": `export default { rewrites: () => [{ source: "/q", destination: "/other.html" }] }`,
  "src/shared/staticPages.mjs": `export const STATIC_PAGES = { "/quit": "/quit-tool.html" }`,
  "public/quit-tool.html": "<html></html>",
  "public/icon.png": "png",
  "public/other.html": "<html></html>",
  "tests/e2e/timelog-guard/stories.spec.ts": `import { open } from "../helpers/timetrack"`,
  "tests/e2e/helpers/timetrack.ts": `export const open = 1`,
}

describe("reading the code", () => {
  test("every import form the code uses is read", () => {
    const text = [
      `import a from "one"`,
      `import {\n  b,\n  c,\n} from "two"`,
      `import type { T } from "three"`,
      `export * from "four"`,
      `import "five.css"`,
      `const L = dynamic(() => import("six"))`,
      `const x = require("seven")`,
    ].join("\n")
    expect(importsOf(text).sort()).toEqual(["five.css", "four", "one", "seven", "six", "three", "two"])
  })

  test("a stylesheet's imports are read", () => {
    expect(importsOf(`@import "./theme.css";\n@import url("./a.css");\n@plugin "./p.js";`, true)).toEqual(["./theme.css", "./a.css", "./p.js"])
  })

  test("an address is read up to its query or its ${}", () => {
    expect(apiPathsOf("fetch(`/api/timetrack/running?x=${y}`); fetch('/api/items/' + id)")).toEqual(["/api/timetrack/running", "/api/items/"])
  })
})

describe("finding the file an import means", () => {
  const repo = memoryRepo(APP)
  const aliases = aliasesOf(TSCONFIG)

  test("@/ is the repository's root, as tsconfig says", () => {
    expect(resolveImport(repo, aliases, "app/(app)/time/page.tsx", "@/src/timetrack/Screen")).toBe("src/timetrack/Screen.tsx")
  })

  test("a folder means its index, and ./x.js written in TypeScript means ./x.ts", () => {
    expect(resolveImport(repo, aliases, "src/timetrack/Screen.tsx", "./hooks")).toBe("src/timetrack/hooks/index.ts")
    expect(resolveImport(repo, aliases, "src/timetrack/hooks/index.ts", "../clock.js")).toBe("src/timetrack/clock.ts")
  })

  test("a package is not a file of this repository", () => {
    expect(resolveImport(repo, aliases, "src/timetrack/Screen.tsx", "react")).toBeNull()
  })

  test("an address finds its route, a [part] standing for any one part", () => {
    const routes = Object.keys(APP).filter((f) => f.endsWith("/route.ts"))
    expect(routesFor("/api/items/42", routes)).toEqual(["app/api/items/[id]/route.ts"])
    expect(routesFor("/api/items/", routes)).toEqual(["app/api/items/[id]/route.ts"])
    expect(routesFor("/api/nothing", routes)).toEqual([])
  })
})

describe("the map of what the Time Log is built from", () => {
  const map = timelogMap(memoryRepo(APP))

  test("holds the page and everything it imports, at any depth, also lazily", () => {
    for (const f of ["app/(app)/time/page.tsx", "src/timetrack/Screen.tsx", "src/timetrack/hooks/index.ts", "src/timetrack/clock.ts", "src/timetrack/Lazy.tsx"]) {
      expect(map.files, f).toContain(f)
    }
  })

  test("holds the layouts above the page and their stylesheets", () => {
    for (const f of ["app/layout.tsx", "app/(app)/layout.tsx", "app/globals.css", "app/theme.css", "components/Frame.tsx"]) {
      expect(map.files, f).toContain(f)
    }
  })

  test("holds the Time Log's own routes, and every route its code calls by address", () => {
    for (const f of ["app/api/timetrack/sync/route.ts", "src/db/timetrackRepo.ts", "app/api/notifications/tick/route.ts", "src/reminders.ts", "app/api/items/[id]/route.ts"]) {
      expect(map.files, f).toContain(f)
    }
  })

  test("holds the guard tests and what they import, and the proxy every page passes", () => {
    for (const f of ["tests/e2e/timelog-guard/stories.spec.ts", "tests/e2e/helpers/timetrack.ts", "proxy.ts", "src/session.ts"]) {
      expect(map.files, f).toContain(f)
    }
  })

  test("holds a public file the Time Log's code names", () => {
    expect(map.files).toContain("public/icon.png")
  })

  test("leaves out a feature the Time Log never loads, even though the proxy and the config name its addresses", () => {
    for (const f of ["app/(app)/quit/page.tsx", "src/quit/Quit.tsx", "src/quit/repo.ts", "app/api/quit/route.ts", "public/other.html"]) {
      expect(map.files, f).not.toContain(f)
    }
  })
})

describe("the list of addresses served by a plain file", () => {
  const map = timelogMap(memoryRepo(APP))

  test("is on the map itself, but the pages it names are not: the Time Log only links to them", () => {
    expect(map.files).toContain("src/shared/staticPages.mjs")
    expect(map.files).not.toContain("public/quit-tool.html")
  })
})

describe("which changed files reach the Time Log", () => {
  const map = timelogMap(memoryRepo(APP))

  test("a file on the map does, a file off it does not", () => {
    expect(reaching(["src/timetrack/clock.ts", "src/quit/repo.ts", "docs/tech.md"], map)).toEqual(["src/timetrack/clock.ts"])
  })

  test("the dependencies, the test backend and the workflow always do", () => {
    for (const f of ["package-lock.json", "supabase/migrations/20261216_x.sql", "tests/db/baseline.sql", ".github/workflows/e2e.yml"]) {
      expect(reaching([f], map), f).toEqual([f])
    }
    expect(ALWAYS).toContain("scripts/ci/timelog-affected.mjs")
  })

  test("a deleted Time Log route does, and so does a deleted route its code still calls", () => {
    expect(reaching(["app/api/timetrack/stop/route.ts"], map)).toEqual(["app/api/timetrack/stop/route.ts"])
    expect(reaching(["app/api/other/route.ts", "app/api/items/route.ts"], map)).toEqual(["app/api/items/route.ts"])
  })
})

describe("what a run compares against", () => {
  test("a push to main: the commits since the previous main", () => {
    expect(pickBase({ event: "push", ref: "refs/heads/main", before: "abc123" })).toMatchObject({ base: "abc123", mergeBase: false })
  })

  test("any other push: the commits since the branch left main", () => {
    expect(pickBase({ event: "push", ref: "refs/heads/ship-x" })).toMatchObject({ base: "origin/main", mergeBase: true })
  })

  test("a pull request: the commits since it left its base", () => {
    expect(pickBase({ event: "pull_request", ref: "refs/pull/1/merge", prBase: "def456" })).toMatchObject({ base: "def456", mergeBase: true })
  })

  test("nightly, by hand, or no previous commit: everything runs", () => {
    expect(pickBase({ event: "schedule" }).base).toBeNull()
    expect(pickBase({ event: "workflow_dispatch" }).base).toBeNull()
    expect(pickBase({ event: "push", ref: "refs/heads/main", before: "0000000000000000000000000000000000000000" }).base).toBeNull()
    expect(pickBase({ event: "push", ref: "refs/heads/main", before: "" }).base).toBeNull()
  })

  test("when what changed cannot be told, the tests run", () => {
    const notARepo = mkdtempSync(join(tmpdir(), "timelog-affected-"))
    try {
      const verdict = decide(notARepo, { event: "push", ref: "refs/heads/some-branch" })
      expect(verdict.run).toBe(true)
      expect(verdict.why).toMatch(/could not tell/)
    } finally {
      rmSync(notARepo, { recursive: true, force: true })
    }
  })
})

describe("on this repository", () => {
  const root = resolve(__dirname, "../../..")
  const repo = diskRepo(root)
  const map = timelogMap(repo)

  test("the map holds the Time Log's page, its screen, its sync route, its layouts and the guard's stories", () => {
    for (const f of [
      "app/(app)/time/page.tsx",
      "app/(app)/layout.tsx",
      "app/layout.tsx",
      "src/timetrack/components/TimetrackScreen.tsx",
      "app/api/timetrack/sync/route.ts",
      "tests/e2e/timelog-guard/stories.spec.ts",
      "proxy.ts",
    ]) {
      expect(map.files, f).toContain(f)
    }
  })

  test("the map is not the whole app: it leaves out most code under app/, src/ and components/", () => {
    const code = ["app", "src", "components"].flatMap((d) => repo.walk(d)).filter((f) => /\.(tsx?|jsx?|mjs)$/.test(f))
    const mapped = code.filter((f) => map.files.has(f))
    expect(mapped.length, `${mapped.length} of ${code.length} code files`).toBeLessThan(code.length / 2)
  })
})
