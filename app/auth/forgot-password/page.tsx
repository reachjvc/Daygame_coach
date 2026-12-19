import { Suspense } from "react"

import ForgotPasswordClient from "./ForgotPasswordClient"

// Reads ?error= (set by /auth/confirm when a reset link failed), which needs a Suspense boundary.
export default function ForgotPasswordPage() {
  return (
    <Suspense>
      <ForgotPasswordClient />
    </Suspense>
  )
}
