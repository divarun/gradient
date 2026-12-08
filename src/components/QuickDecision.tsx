"use client"

import Link from "next/link"
import { useState } from "react"
import { ArrowDown, ArrowRight, Check, ChevronRight, RotateCcw } from "lucide-react"
import { VENDOR_CASE_URL } from "@/lib/vendor-case"

const cases = {
  PM: {
    role: "Product",
    title: "The demo looks flawless.",
    setup: "A vendor’s AI answers every question in the demo. Your team needs to decide by Friday whether to pilot it.",
    options: [
      { action: "Approve a pilot based on the demo", title: "You’re moving quickly", advice: "A polished demo shows what can work. Before a pilot, test representative tasks and agree on the failure rate you can tolerate." },
      { action: "Run real tasks against a success threshold", title: "You’ve made the decision testable", advice: "Use realistic examples, include costly failure cases, and agree on a success threshold before seeing the results." },
      { action: "Ask for a stronger model benchmark", title: "You’ll learn how the model ranks", advice: "A benchmark is a useful starting point. Ask for evidence from your actual workflow, where costs and mistakes may look different." },
    ],
  },
  EM: {
    role: "Engineering management",
    title: "AI adoption is up. Is delivery better?",
    setup: "Half your team uses AI every day. Leadership wants to roll it out to everyone next sprint.",
    options: [
      { action: "Track review time, rework, and cycle time", title: "You’ll see the whole workflow", advice: "Use a baseline and compare similar tasks. Faster coding can shift effort into review or rework, so measure the work end to end." },
      { action: "Use AI adoption as the success metric", title: "You’ll know whether people use it", advice: "Adoption tells you about behavior. Pair it with delivery and quality measures to see whether it improves outcomes." },
      { action: "Let each engineer estimate the time saved", title: "You’ll learn where it feels useful", advice: "Self-reports help surface use cases. Check them against actual delivery time and review effort before expanding the rollout." },
    ],
  },
  IC: {
    role: "Individual contributor",
    title: "The tests pass. The code is unfamiliar.",
    setup: "An AI tool rewrote part of a billing workflow. The existing tests pass, but you can’t explain the new behavior when a payment is retried.",
    options: [
      { action: "Merge it because the tests pass", title: "You’re relying on existing coverage", advice: "Green tests only cover the behavior they exercise. Trace the retry path and test what happens when the same payment arrives twice." },
      { action: "Ask the AI whether the retry is safe", title: "You’ll get an explanation to examine", advice: "Use the explanation to identify assumptions. Verify the retry behavior against the code and a test you can explain yourself." },
      { action: "Trace the retry and add a duplicate-payment test", title: "You’ve tested the risk that matters", advice: "Confirm that a retry can’t charge twice, then explain the behavior in the review so someone else can check your reasoning." },
    ],
  },
}

type Role = keyof typeof cases
const roles: Role[] = ["PM", "EM", "IC"]

export function QuickDecision() {
  const [role, setRole] = useState<Role>("PM")
  const [choice, setChoice] = useState<number | null>(null)
  const current = cases[role]
  const selected = choice === null ? null : current.options[choice]

  return (
    <section id="quick-decision" tabIndex={-1} aria-labelledby="decision-title" className="decision-card">
      <div className="decision-kicker"><span /> Quick decision <span className="ml-auto">1 min</span></div>
      <div className="decision-roles" aria-label="Choose your role">
        {roles.map(value => (
          <button type="button" key={value} aria-pressed={role === value} onClick={() => { setRole(value); setChoice(null) }}>
            {cases[value].role}
          </button>
        ))}
      </div>
      <h2 id="decision-title">{current.title}</h2>
      <p className="decision-context">{current.setup}</p>
      <div className="decision-options" aria-label="What would you do?">
        {current.options.map((option, index) => (
          <button type="button" key={option.action} aria-pressed={choice === index} onClick={() => setChoice(index)}>
            <span>{option.action}</span>
            {choice === index ? <Check size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <div className="decision-result" aria-live="polite">
        {selected ? (
          <>
            <strong>{selected.title}</strong>
            <p>{selected.advice}</p>
            <div className="decision-actions">
              <Link href={role === "PM" ? VENDOR_CASE_URL : `/practice?role=${role}`}>
                {role === "PM" ? "Try the full vendor case" : "Find a full exercise"} <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <button type="button" onClick={() => setChoice(null)}><RotateCcw size={14} aria-hidden="true" /> Reset</button>
            </div>
          </>
        ) : <p className="decision-hint"><ArrowDown size={14} aria-hidden="true" /> Pick an option to see its trade-offs.</p>}
      </div>
    </section>
  )
}
