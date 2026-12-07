import { db } from "@/lib/db"

export type LearningStep = {
  kind: "learn" | "scenarios" | "missions"
  slug: string
  title: string
  minutes: number
  outcome: string
  requiresAccount?: boolean
}

const paths = [
  {
    role: "Product managers",
    title: "Evaluate an AI vendor",
    steps: [
      { kind: "learn", slug: "evaluating-ai-vendor-pitches", minutes: 12, outcome: "Identify which vendor claims need evidence." },
      { kind: "scenarios", slug: "ai-vendor-evaluation", minutes: 10, outcome: "Decide what evidence to request before a pilot." },
      { kind: "missions", slug: "evaluate-vendor-claim", minutes: 20, outcome: "Write a test plan for a vendor claim." },
    ],
  },
  {
    role: "Engineering managers",
    title: "Measure AI’s impact on your team",
    steps: [
      { kind: "learn", slug: "measuring-ai-team-impact", minutes: 15, outcome: "Choose measures for speed, quality, and rework." },
      { kind: "scenarios", slug: "half-team-claude-code", minutes: 10, outcome: "Decide how to respond to uneven adoption." },
      { kind: "missions", slug: "create-ai-evaluation-plan", minutes: 25, outcome: "Write an evaluation plan with a baseline and success criteria." },
    ],
  },
  {
    role: "Individual contributors",
    title: "Review AI-generated code",
    steps: [
      { kind: "learn", slug: "governing-ai-generated-code", minutes: 15, outcome: "Identify the checks AI-generated code needs." },
      { kind: "scenarios", slug: "ai-code-dont-understand", minutes: 10, outcome: "Decide how to verify a change before shipping it." },
      { kind: "missions", slug: "dependency-audit-ai-code", minutes: 20, outcome: "Audit dependencies and document what to keep or replace." },
    ],
  },
] as const

type Path = typeof paths[number]

async function loadPaths(selected: readonly Path[]) {
  if (!selected.length) return []

  const steps = selected.flatMap(path => [...path.steps])
  const slugs = (kind: LearningStep["kind"]) => steps.filter(step => step.kind === kind).map(step => step.slug)
  const [modules, scenarios, missions] = await Promise.all([
    db.module.findMany({ where: { slug: { in: slugs("learn") }, published: true, enabled: true }, select: { slug: true, title: true } }),
    db.scenario.findMany({ where: { slug: { in: slugs("scenarios") }, published: true, enabled: true }, select: { slug: true, title: true, isUnlocked: true } }),
    db.mission.findMany({ where: { slug: { in: slugs("missions") }, published: true, enabled: true }, select: { slug: true, title: true, isUnlocked: true } }),
  ])
  const catalog = { learn: modules, scenarios, missions }

  return selected.map(path => ({
    role: path.role,
    title: path.title,
    steps: path.steps.flatMap<LearningStep>(step => {
      const item = catalog[step.kind].find(item => item.slug === step.slug)
      return item ? [{ ...step, title: item.title, requiresAccount: "isUnlocked" in item && !item.isUnlocked }] : []
    }),
  }))
}

export async function getLearningPaths() {
  return (await loadPaths(paths)).filter(path => path.steps.length === 3)
}

export async function getRelatedLearningSteps(kind: "scenarios" | "missions", slug: string) {
  const selected = paths.filter(path => path.steps.some(step => step.kind === kind && step.slug === slug))
  const related = await loadPaths(selected)
  return related.flatMap(path => path.steps.filter(step => step.kind !== kind || step.slug !== slug))
}
