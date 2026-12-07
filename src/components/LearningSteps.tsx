import Link from "next/link"
import type { LearningStep } from "@/lib/learning-paths"

const labels = { learn: "Read", scenarios: "Practice", missions: "Apply" } as const

export function LearningSteps({ steps, isGuest }: { steps: LearningStep[]; isGuest: boolean }) {
  return (
    <ul className="m-0 list-none space-y-2 p-0">
      {steps.map(step => (
        <li key={step.slug}>
          <Link href={`/${step.kind}/${step.slug}`} className="block border border-border px-4 py-3 text-foreground hover:bg-muted">
            <span className="block text-xs text-muted-foreground">
              {labels[step.kind]} · About {step.minutes} min{isGuest && step.requiresAccount && " · Sign-in required"}
            </span>
            <span className="block font-medium">{step.title}</span>
            <span className="block text-sm text-muted-foreground">{step.outcome}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function ExerciseNextSteps({ steps, isGuest }: { steps: LearningStep[]; isGuest: boolean }) {
  return (
    <section className="mt-8 border-t border-border pt-6" aria-label="What to try next">
      <h2 className="mb-3 text-sm font-medium">What to try next</h2>
      <LearningSteps steps={steps} isGuest={isGuest} />
      <Link href="/learn#learning-paths" className="mt-3 inline-block text-sm underline">Explore the learning paths</Link>
    </section>
  )
}
