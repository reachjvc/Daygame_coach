// @vitest-environment node
/**
 * DOES THIS CHANGE TOUCH ONLY THE QUIT TOOLS? (scripts/ci/quit-only.mjs)
 *
 * On a yes, e2e.yml skips the plan, workout and dashboard tests. A wrong "yes"
 * lets a break there reach main untested until the night, so these check that
 * anything shared, unknown or doubtful is a "no".
 */
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { afterAll, describe, expect, test } from "vitest"
import { beyondQuit, decide, quitSpecs, restOfApp } from "../../../scripts/ci/quit-only.mjs"
import { diskRepo } from "../../../scripts/ci/timelog-affected.mjs"

const dirs: string[] = []
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })))

/** A small app on disk: the quit tools, a plan page that borrows one of their files, and tests */
const APP: Record<string, string> = {
  "tsconfig.json": JSON.stringify({ compilerOptions: { paths: { "@/*": ["./*"] } } }),
  "app/plan/page.tsx": `import { price } from "@/src/quit/price"\nfetch("/api/quit/book")\nconst link = "/quit-tool.html"`,
  "app/api/quit/book/route.ts": `export {}`,
  "app/api/quit/count/route.ts": `import { n } from "@/src/quit/count"`,
  "src/quit/price.ts": `import table from "./table.json"`,
  "src/quit/table.json": `{}`,
  "src/quit/count.ts": `export const n = 1`,
  "src/quit/page/main.js": `1`,
  "src/plan/Plan.tsx": `1`,
  "public/quit-tool.html": `<html></html>`,
  "tests/unit/plan.test.ts": `1`,
  "tests/e2e/fixtures/test.ts": `// the quit hero walks`,
  "tests/e2e/helpers/open.ts": `page.goto("/quit")`,
  "tests/e2e/quit/sos.spec.ts": `1`,
  "tests/e2e/privacy.spec.ts": `// the quit section`,
  "tests/e2e/flag.spec.ts": `import { open } from "./helpers/open"`,
  "tests/e2e/plan.spec.ts": `import { test } from "./fixtures/test"`,
  "tests/e2e/blackbox.spec.ts": `page.goto(ROUTES.quitVice)`,
  "tests/e2e/sweep/all.spec.ts": `// quit`,
}

function write(root: string, files: Record<string, string>) {
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true })
    writeFileSync(join(root, file), text)
  }
}

function makeApp() {
  const root = mkdtempSync(join(tmpdir(), "quit-only-"))
  dirs.push(root)
  write(root, APP)
  return root
}

const root = makeApp()
const rest = restOfApp(diskRepo(root))
const beyond = (...changed: string[]) => beyondQuit(changed, rest)

describe("which files are the quit tools' alone", () => {
  test("the quit page, its sources, its own routes and its tests are", () => {
    expect(beyond("public/quit-tool.html", "src/quit/page/main.js", "src/quit/count.ts", "app/api/quit/count/route.ts", "tests/e2e/quit/sos.spec.ts")).toEqual([])
  })

  test("notes and unit tests change nothing a browser test sees", () => {
    expect(beyond("docs/tech.md", "Plans/quit-finish.md", "tests/unit/plan.test.ts")).toEqual([])
  })

  test("a quit file another page uses is not, however far down", () => {
    expect(beyond("src/quit/price.ts", "src/quit/table.json")).toEqual(["src/quit/price.ts", "src/quit/table.json"])
  })

  test("a quit route another page calls is not", () => {
    expect(beyond("app/api/quit/book/route.ts")).toEqual(["app/api/quit/book/route.ts"])
  })

  test.each(["src/plan/Plan.tsx", "package-lock.json", "supabase/migrations/1.sql", "tests/e2e/fixtures/test.ts", "playwright.config.ts", ".github/workflows/e2e.yml", "scripts/ci/quit-only.mjs"])(
    "%s beside a quit file runs everything",
    (file) => {
      expect(beyond("public/quit-tool.html", file)).toEqual([file])
    },
  )
})

describe("which specs a quit-only change runs", () => {
  test("the quit folder and every spec that names the quit tools, itself or in a helper; not the old Black Box or the sweeps", () => {
    expect(quitSpecs(diskRepo(root))).toEqual(["tests/e2e/flag.spec.ts", "tests/e2e/privacy.spec.ts", "tests/e2e/quit/sos.spec.ts"])
  })

  test("in this repository it finds every spec of the quit folder", () => {
    const repo = diskRepo(resolve(__dirname, "../../.."))
    const folder = repo.walk("tests/e2e/quit").filter((f) => f.endsWith(".spec.ts"))
    expect(folder.length).toBeGreaterThan(10)
    expect(quitSpecs(repo)).toEqual(expect.arrayContaining(folder))
  })
})

describe("the answer for a real commit", () => {
  const app = makeApp()
  const git = (...args: string[]) => {
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")))
    const run = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: app, encoding: "utf8", env: { ...env, NODE_ENV: "test" } })
    if (run.status !== 0) throw new Error(run.stderr)
    return run.stdout.trim()
  }
  const commit = (files: Record<string, string>) => {
    write(app, files)
    git("add", "-A")
    git("commit", "-qm", "x", "--no-verify")
    return git("rev-parse", "HEAD")
  }
  git("init", "-q")
  const first = commit({ "a.md": "1" })
  const push = (before: string) => decide(app, { event: "push", ref: "refs/heads/main", before })

  test("yes for a quit page change, no once another file joins it", () => {
    const second = commit({ "public/quit-tool.html": "<html>2</html>" })
    expect(push(first).quitOnly).toBe(true)
    commit({ "src/plan/Plan.tsx": "2" })
    expect(push(first)).toMatchObject({ quitOnly: false, files: ["src/plan/Plan.tsx"] })
    expect(push(second).quitOnly).toBe(false)
  })

  test("no when nothing changed, the base is unknown, or the run is nightly", () => {
    expect(push(git("rev-parse", "HEAD")).quitOnly).toBe(false)
    expect(push("1".repeat(40)).quitOnly).toBe(false)
    expect(decide(app, { event: "schedule" }).quitOnly).toBe(false)
  })
})
