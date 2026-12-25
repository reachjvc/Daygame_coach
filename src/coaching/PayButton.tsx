"use client"

import { useFormStatus } from "react-dom"

import { Button } from "@/components/ui/button"

/** One tap, one Stripe page: it cannot be tapped again while the page is being made. */
export function PayButton({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending} className="min-h-12 w-full text-base" data-testid="coaching-pay">
      {pending ? "Opening the payment page..." : label}
    </Button>
  )
}
