"use client"

import { useState, useSyncExternalStore } from "react"

import w from "../data/withdraw.json"

/**
 * The two steps the law asks for (forbrugeraftaleloven § 20 a): say who and which contract, then one button that says
 * only "Confirm withdrawal". What he typed stays on the screen when sending fails.
 */
const noSubscription = () => () => {}

type Step = "form" | "check" | "sending" | "done"

export function WithdrawForm({ supportEmail }: { supportEmail: string }) {
  // Closed until the page is live: a form sent before that would reload the page and lose what he typed.
  const live = useSyncExternalStore(noSubscription, () => true, () => false)
  const [step, setStep] = useState<Step>("form")
  const [receipt, setReceipt] = useState(true)
  const [problem, setProblem] = useState("")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [ordered, setOrdered] = useState("")

  const send = async () => {
    setStep("sending")
    setProblem("")
    const answer = await fetch("/api/quit/coach/withdraw", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, email, ordered }),
    }).catch(() => null)
    if (answer?.ok) {
      const said = await answer.json().catch(() => null)
      setReceipt(said?.receipt === true)
      return setStep("done")
    }
    setProblem(answer?.status === 400 ? w.check : w.failed)
    setStep(answer?.status === 400 ? "form" : "check")
  }

  const field = "mt-1 min-h-11 w-full rounded-xl border border-border bg-card px-3 text-base"
  const main = "min-h-12 flex-1 rounded-full bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-50"
  const alert = problem && (
    <p role="alert" className="mt-3 text-sm text-destructive">
      {problem.split("{email}")[0]}
      {problem.includes("{email}") && <><a className="underline" href={`mailto:${supportEmail}`}>{supportEmail}</a>{problem.split("{email}")[1]}</>}
    </p>
  )

  if (step === "done") {
    return (
      <div className="mt-3" data-testid="withdraw-done">
        <h2 className="text-lg font-semibold">{w.doneTitle}</h2>
        <p className="mt-2 break-words leading-relaxed">{(receipt ? w.doneLead : w.doneNoReceipt).replace("{to}", () => email)}</p>
      </div>
    )
  }
  if (step !== "form") {
    return (
      <div className="mt-3">
        <h2 className="text-lg font-semibold">{w.checkTitle}</h2>
        <ul className="mt-2 flex flex-col gap-1 break-words">
          <li>{name}</li>
          <li>{email}</li>
          <li>{ordered}</li>
        </ul>
        {alert}
        <div className="mt-4 flex gap-2">
          <button type="button" className="min-h-12 rounded-full border border-border px-5" onClick={() => setStep("form")} disabled={step === "sending"}>{w.back}</button>
          <button type="button" className={main} onClick={send} disabled={step === "sending"} data-testid="withdraw-confirm">{step === "sending" ? w.sending : w.confirm}</button>
        </div>
      </div>
    )
  }
  return (
    <form
      className="mt-1"
      onSubmit={(e) => {
        e.preventDefault()
        setProblem("")
        setStep("check")
      }}
    >
      <fieldset disabled={!live} className="flex min-w-0 flex-col gap-3">
        <p className="text-muted-foreground">{w.lead}</p>
        <label className="text-sm">{w.nameLabel}<input className={field} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} required /></label>
        <label className="text-sm">{w.emailLabel}<input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={254} required /></label>
        <label className="text-sm">{w.orderedLabel}<input className={field} type="date" value={ordered} onChange={(e) => setOrdered(e.target.value)} required /></label>
        {alert}
        <button type="submit" className={main}>{w.next}</button>
      </fieldset>
    </form>
  )
}
