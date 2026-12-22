"use client"

import type React from "react"
import { useState } from "react"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

/**
 * A PASSWORD BOX WITH "SHOW" (2026-12-22). Sign-up no longer asks for the
 * password twice, so a person who wants to check what they typed can look
 * instead. Starts hidden. The button is 44px wide and tall (the tap rule) and
 * never submits the form.
 */
export function PasswordInput({ testId, className, ...props }: Omit<React.ComponentProps<typeof Input>, "type"> & { testId: string }) {
  const [shown, setShown] = useState(false)
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className={cn("pr-16", className)} data-testid={testId} />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        // No aria-label and no aria-pressed: the visible word ("Show"/"Hide") is
        // its name and its state, and "password" in a label would make the box
        // itself harder to find by its label.
        aria-controls={props.id}
        className="absolute inset-y-0 right-0 flex min-w-11 items-center justify-center px-3 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
        data-testid={`${testId}-toggle`}
      >
        {shown ? "Hide" : "Show"}
      </button>
    </div>
  )
}
