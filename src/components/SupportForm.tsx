"use client"

import { useRef, useState } from "react"
import type { FormEvent } from "react"
import Link from "next/link"
import { ArrowRight, CheckCircle2, Send } from "lucide-react"

const categories = ["Outdated or inaccurate content", "Confusing exercise", "Topic request", "Suggestion", "Something that worked"] as const
type Category = typeof categories[number]

export function SupportForm({ kind, initialPage }: { kind: "feedback" | "bug-report"; initialPage: string }) {
  const isBug = kind === "bug-report"
  const [category, setCategory] = useState<Category | "">("")
  const [page, setPage] = useState(initialPage)
  const [title, setTitle] = useState("")
  const [details, setDetails] = useState("")
  const [steps, setSteps] = useState("")
  const [blocked, setBlocked] = useState(false)
  const [email, setEmail] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState("")
  const successHeading = useRef<HTMLHeadingElement>(null)
  const other = isBug ? "feedback" : "bug-report"
  const otherHref = `/${other}${initialPage ? `?from=${encodeURIComponent(initialPage)}` : ""}`
  const canSubmit = !!details.trim() && (isBug ? !!title.trim() : !!category)
  const guidance = category === categories[0]
    ? "Quote the claim and include a link to the source or correction if you have one."
    : category === categories[1]
      ? "Tell us where you paused and what you needed to continue."
      : "A sentence is enough. A specific example helps."

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSubmit || submitting) return
    setSubmitting(true)
    setError("")
    try {
      const contact = { surface: page.trim() || undefined, email: email.trim() || undefined }
      const body = isBug ? {
        ...contact,
        title: title.trim(),
        description: details.trim(),
        steps: steps.trim() || undefined,
        severity: blocked ? "high" : "medium",
      } : {
        ...contact,
        pains: [category],
        ...(category === "Topic request" ? { missing: details.trim() } : { stuck: details.trim() }),
      }
      const response = await fetch(`/api/${kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      if (!response.ok) {
        setError(response.status === 429 ? "Too many requests. Wait a minute and try again." : "Couldn’t send this yet. Your text is still here. Try again.")
        return
      }
      setSubmitted(true)
      requestAnimationFrame(() => successHeading.current?.focus())
    } catch {
      setError("Couldn’t send this yet. Your text is still here. Try again.")
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) return (
    <section className="support-success" aria-labelledby="support-success-title">
      <CheckCircle2 size={25} aria-hidden="true" />
      <h1 id="support-success-title" ref={successHeading} tabIndex={-1}>{isBug ? "Bug report sent." : "Feedback sent."}</h1>
      <p>Thanks for taking the time to tell us.</p>
      <Link href={initialPage || "/practice"} className="ascent-button">{initialPage ? "Back to the previous page" : "Back to practice"} <ArrowRight size={16} aria-hidden="true" /></Link>
    </section>
  )

  return (
    <div className="support-page">
      <header className="ascent-section-head">
        <h1>{isBug ? "Report a bug" : "Give feedback"}</h1>
        <p>{isBug ? "Tell us what happened and what you expected." : "Report an outdated claim, flag a confusing exercise, or tell us what you’d like to learn."}</p>
      </header>
      <form className="support-form" onSubmit={handleSubmit}>
        {isBug ? (
          <label>Short title <input name="title" value={title} required maxLength={200} onChange={event => setTitle(event.target.value)} placeholder="Example: My decision memo disappeared" /></label>
        ) : (
          <label>Topic
            <select name="category" value={category} required onChange={event => setCategory(event.target.value as Category | "")}>
              <option value="">Choose a topic</option>
              {categories.map(item => <option key={item}>{item}</option>)}
            </select>
          </label>
        )}
        <label>Page or exercise <span>Optional</span><input name="page" value={page} maxLength={200} onChange={event => setPage(event.target.value)} placeholder="Name or link" /></label>
        <label>{isBug ? "What happened?" : "What would you like us to know?"}
          <textarea name="details" value={details} onChange={event => setDetails(event.target.value)} maxLength={5000} rows={5} required aria-describedby="support-detail-help" />
        </label>
        <p id="support-detail-help" className="support-help">{isBug ? "Include any visible error and what you expected to happen." : guidance}</p>
        {isBug && (
          <>
            <label>Steps to reproduce <span>Optional</span><textarea name="steps" value={steps} onChange={event => setSteps(event.target.value)} maxLength={5000} rows={3} /></label>
            <label className="support-checkbox"><input type="checkbox" checked={blocked} onChange={event => setBlocked(event.target.checked)} /> This blocks me from continuing</label>
          </>
        )}
        <label>Email for a reply <span>Optional</span><input type="email" name="email" autoComplete="email" maxLength={200} value={email} onChange={event => setEmail(event.target.value)} /></label>
        {error && <p className="support-error" role="alert">{error}</p>}
        <button type="submit" className="ascent-button" disabled={!canSubmit || submitting}>
          <Send size={16} aria-hidden="true" /> {submitting ? "Sending…" : isBug ? "Send bug report" : "Send feedback"}
        </button>
      </form>
      <Link href={otherHref} className="support-alternate">{isBug ? "Share product or content feedback instead" : "Report a technical bug instead"} <ArrowRight size={15} aria-hidden="true" /></Link>
    </div>
  )
}
