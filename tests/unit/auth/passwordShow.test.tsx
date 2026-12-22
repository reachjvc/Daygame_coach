// @vitest-environment jsdom
/**
 * "SHOW" REVEALS THE PASSWORD AND "HIDE" HIDES IT AGAIN. Sign-up no longer
 * asks for the password twice; this is how a person checks what they typed.
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it } from "vitest"

import { PasswordInput } from "@/components/PasswordInput"

afterEach(cleanup)

it("starts hidden, shows on tap, hides on a second tap", () => {
  render(<PasswordInput id="p" testId="pw" defaultValue="Secret1x" />)
  const box = screen.getByTestId("pw") as HTMLInputElement
  const toggle = screen.getByTestId("pw-toggle")
  expect(box.type).toBe("password")
  fireEvent.click(toggle)
  expect(box.type).toBe("text")
  fireEvent.click(toggle)
  expect(box.type).toBe("password")
})
