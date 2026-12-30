// @vitest-environment node
/** WHICH BUILD THE BROWSER TESTS MAY REUSE (scripts/ci/build-for-tests.mjs). */
import { expect, it } from "vitest"
import { expectedEnv, stampOf } from "../../../scripts/ci/build-for-tests.mjs"

const backend = { NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:1", NEXT_PUBLIC_SUPABASE_ANON_KEY: "a" }

it("a build for another address or another key is not reused", () => {
  const stamp = stampOf(backend, "7")
  expect(stampOf({ ...backend }, "7")).toBe(stamp)
  expect(stampOf({ ...backend, NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:2" }, "7")).not.toBe(stamp)
  expect(stampOf({ ...backend, NEXT_PUBLIC_SUPABASE_ANON_KEY: "b" }, "7")).not.toBe(stamp)
})

it("a build is never reused outside one CI run", () => {
  expect(stampOf(backend, "8")).not.toBe(stampOf(backend, "7"))
  expect(stampOf(backend, "")).toBeNull()
})

it("the address built in before the backend is up is the test backend's, on this machine only", () => {
  expect(expectedEnv().NEXT_PUBLIC_SUPABASE_URL).toBe("http://127.0.0.1:55321")
})
