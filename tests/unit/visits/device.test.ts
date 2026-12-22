import { describe, expect, it } from "vitest"

import { deviceOf, isRobot } from "@/src/visits/device"

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"
const HEADLESS = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36"

describe("who the visitor count leaves out", () => {
  it("leaves out headless browsers, such as our own live checks", () => {
    expect(isRobot(HEADLESS)).toBe(true)
  })

  it("counts a person on an iPhone", () => {
    expect(isRobot(IPHONE)).toBe(false)
  })

  it("files an iPhone as a phone", () => {
    expect(deviceOf(IPHONE)).toBe("phone")
  })
})
