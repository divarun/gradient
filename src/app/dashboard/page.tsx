import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { db } from "@/lib/db"
import { AppShell } from "@/components/layout/AppShell"
import { calculateLevel, getLevelLabel, DIFFICULTY_ORDER } from "@/lib/utils"
import { SCORING, getPoints } from "@/config/scoring"
import { getEvaluationScore } from "@/lib/feedback-source"
import Link from "next/link"
import { sampleModules } from "@/data/modules"
import { sampleScenarios } from "@/data/scenarios"
import { sampleMissions } from "@/data/missions"

const DIFF_LABEL: Record<string, string> = { BEGINNER: "Beginner", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced" }

const CHALLENGE_SCENARIO_SLUGS: Record<string, string[]> = {
  "evaluating-tools":        ["ai-vendor-evaluation", "build-vs-buy-decision"],
  "understanding-ai":        ["hallucinating-executive-demo", "broken-prompt"],
  "implementing-workflows":  ["designing-the-eval", "ai-feature-scope"],
  "leading-ai-initiatives":  ["ai-org-question", "ai-team-cant-ship"],
  "measuring-roi":           ["expensive-ai-endpoint", "designing-the-eval"],
  "team-adoption":           ["ai-team-cant-ship", "ai-org-question"],
  "applying-ai-daily":       ["broken-prompt", "ai-feature-scope"],
  "keeping-up":              ["ai-vendor-evaluation", "hallucinating-executive-demo"],
}

const CHALLENGE_MODULE_SLUGS: Record<string, string[]> = {
  "understanding-ai":        ["what-is-ai", "ai-building-blocks", "what-llms-actually-do", "what-ai-is-bad-at"],
  "evaluating-tools":        ["build-vs-buy", "model-selection-basics"],
  "implementing-workflows":  ["ai-ux-human-in-the-loop", "building-reliable-ai-features"],
  "leading-ai-initiatives":  ["leading-ai-at-org-level"],
  "measuring-roi":           ["measuring-ai-roi", "ai-evaluation-reliability"],
  "team-adoption":           ["leading-ai-at-org-level", "ai-ethics-bias"],
  "applying-ai-daily":       ["prompting-is-not-programming", "agentic-ai"],
  "keeping-up":              ["what-llms-actually-do", "ai-economics-scaling"],
}

const CHALLENGE_MISSION_SLUGS: Record<string, string[]> = {
  "evaluating-tools":        ["evaluate-vendor-claim"],
  "understanding-ai":        ["audit-ai-feature", "red-team-ai-workflow"],
  "implementing-workflows":  ["identify-ai-workflow", "improve-workflow-with-ai"],
  "leading-ai-initiatives":  ["draft-ai-policy", "communicate-ai-decision"],
  "measuring-roi":           ["create-ai-evaluation-plan"],
  "team-adoption":           ["communicate-ai-decision"],
  "applying-ai-daily":       ["design-prompt-system", "improve-workflow-with-ai"],
  "keeping-up":              ["evaluate-vendor-claim"],
}

const GOAL_MODULE_SLUGS: Record<string, string[]> = {
  "make-better-decisions":   ["what-ai-is-bad-at", "ai-evaluation-reliability", "ai-ethics-bias"],
  "evaluate-vendors":        ["build-vs-buy", "model-selection-basics"],
  "implement-ai":            ["ai-ux-human-in-the-loop", "agentic-ai", "building-reliable-ai-features"],
  "lead-initiative":         ["leading-ai-at-org-level", "data-privacy-ai-governance", "ai-ethics-bias"],
  "build-roadmap":           ["ai-product-failure-modes", "build-vs-buy", "measuring-ai-roi"],
  "understand-fundamentals": ["what-is-ai", "ai-building-blocks", "what-llms-actually-do"],
  "boost-productivity":      ["prompting-is-not-programming", "agentic-ai"],
  "informed-contributor":    ["what-is-ai", "ai-building-blocks", "ai-ethics-bias", "what-ai-is-bad-at"],
}

const GOAL_SCENARIO_SLUGS: Record<string, string[]> = {
  "make-better-decisions":   ["hallucinating-executive-demo", "biased-model"],
  "evaluate-vendors":        ["ai-vendor-evaluation", "build-vs-buy-decision"],
  "implement-ai":            ["ai-feature-scope", "designing-the-eval"],
  "lead-initiative":         ["ai-org-question", "ai-team-cant-ship"],
  "build-roadmap":           ["ai-feature-scope", "expensive-ai-endpoint"],
  "understand-fundamentals": ["hallucinating-executive-demo", "broken-prompt"],
  "boost-productivity":      ["broken-prompt", "ai-feature-scope"],
  "informed-contributor":    ["biased-model", "agent-went-rogue", "legal-compliance-escalation"],
}

const GOAL_MISSION_SLUGS: Record<string, string[]> = {
  "make-better-decisions":   ["audit-ai-feature", "create-ai-evaluation-plan"],
  "evaluate-vendors":        ["evaluate-vendor-claim"],
  "implement-ai":            ["identify-ai-workflow", "improve-workflow-with-ai"],
  "lead-initiative":         ["draft-ai-policy", "communicate-ai-decision"],
  "build-roadmap":           ["write-ai-feature-brief", "create-ai-evaluation-plan"],
  "understand-fundamentals": ["audit-ai-feature"],
  "boost-productivity":      ["design-prompt-system", "improve-workflow-with-ai"],
  "informed-contributor":    ["run-bias-check", "audit-ai-feature"],
}

const FAMILIARITY_MAX_DIFF: Record<string, number> = {
  NONE: 0, BASIC: 0, MODERATE: 1, ADVANCED: 2,
}

function sortByChallengeThenDifficulty<T extends { slug: string; difficulty: string }>(
  items: T[],
  challenge: string,
  challengeMap: Record<string, string[]>,
  familiarity: string,
  goals: string[],
  goalsMap: Record<string, string[]>,
): T[] {
  const challengeSlugs = challengeMap[challenge] ?? []
  const goalSlugs = new Set(goals.flatMap(g => goalsMap[g] ?? []))
  const maxDiff = FAMILIARITY_MAX_DIFF[familiarity] ?? 2
  return [...items].sort((a, b) => {
    const aScore = (challengeSlugs.includes(a.slug) ? 2 : 0) + (goalSlugs.has(a.slug) ? 1 : 0)
    const bScore = (challengeSlugs.includes(b.slug) ? 2 : 0) + (goalSlugs.has(b.slug) ? 1 : 0)
    if (aScore !== bScore) return bScore - aScore
    const aDiff = DIFFICULTY_ORDER[a.difficulty] ?? 0
    const bDiff = DIFFICULTY_ORDER[b.difficulty] ?? 0
    const aFamiliar = aDiff <= maxDiff ? 0 : 1
    const bFamiliar = bDiff <= maxDiff ? 0 : 1
    if (aFamiliar !== bFamiliar) return aFamiliar - bFamiliar
    return aDiff - bDiff
  })
}

function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase" as const, color: "#65605A" }}>
      <span style={{ width: 16, height: 1, background: "#65605A", display: "inline-block" }} />
      {children}
    </div>
  )
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect("/learn")

  const [user, profile, progress, recentScenarios, recentMissions, dbModules, dbScenarios, dbMissions] = await Promise.all([
    db.user.findUnique({ where: { id: session.user.id } }),
    db.profile.findUnique({ where: { userId: session.user.id } }),
    db.progress.findUnique({ where: { userId: session.user.id } }),
    db.scenarioAttempt.findMany({
      where: { userId: session.user.id },
      include: { scenario: { select: { title: true, slug: true, difficulty: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    db.missionSubmission.findMany({
      where: { userId: session.user.id },
      include: { mission: { select: { title: true, slug: true, difficulty: true } } },
      orderBy: { completedAt: "desc" },
      take: 5,
    }),
    db.module.findMany({ where: { published: true, enabled: true }, orderBy: { order: "asc" } }),
    db.scenario.findMany({
      where: { published: true, enabled: true },
      select: { id: true, slug: true, title: true, summary: true, roles: true, difficulty: true, prompts: true },
      orderBy: { createdAt: "asc" },
    }),
    db.mission.findMany({
      where: { published: true, enabled: true },
      select: { id: true, slug: true, title: true, description: true, roles: true, difficulty: true },
      orderBy: { createdAt: "asc" },
    }),
  ])

  if (!profile) redirect("/onboarding")

  const userRole = profile.role as string
  const biggestChallenge = (profile.biggestChallenge ?? "") as string
  const aiFamiliarity = (profile.aiFamiliarity ?? "BASIC") as string
  const userGoals = (profile.goals ?? []) as string[]
  const currentPoints = progress?.totalPoints ?? 0
  const level = calculateLevel(currentPoints)
  const levelName = getLevelLabel(level)
  const nextLevelPts = SCORING.levels.find((l) => l.level === level + 1)?.minPoints
  const ptsToNext = nextLevelPts !== undefined ? nextLevelPts - currentPoints : null
  const completedModuleIds = progress?.completedModules ?? []
  const completedScenarioIds = progress?.completedScenarios ?? []
  const completedMissionIds = progress?.completedMissions ?? []

  const moduleList = dbModules.length > 0
    ? dbModules.map(m => ({ slug: m.slug, title: m.title, summary: m.summary, difficulty: m.difficulty, roles: m.roles as string[], done: completedModuleIds.includes(m.id) }))
    : sampleModules.filter(m => m.enabled).map(m => ({ slug: m.slug, title: m.title, summary: m.summary, difficulty: m.difficulty, roles: [...m.roles] as string[], done: completedModuleIds.includes(m.slug) }))

  const nextModule = sortByChallengeThenDifficulty(
    moduleList.filter(m => m.roles.includes(userRole) && !m.done),
    biggestChallenge, CHALLENGE_MODULE_SLUGS, aiFamiliarity, userGoals, GOAL_MODULE_SLUGS,
  )[0] ?? null

  const scenarioList = dbScenarios.length > 0
    ? dbScenarios
    : sampleScenarios.filter(s => s.enabled).map(s => ({ id: s.slug, slug: s.slug, title: s.title, summary: s.summary, roles: [...s.roles] as string[], difficulty: s.difficulty }))

  const nextScenario = sortByChallengeThenDifficulty(
    (scenarioList as Array<{ id: string; slug: string; title: string; summary: string; roles: string[]; difficulty: string }>)
      .filter(s => s.roles.includes(userRole) && !completedScenarioIds.includes(s.id)),
    biggestChallenge, CHALLENGE_SCENARIO_SLUGS, aiFamiliarity, userGoals, GOAL_SCENARIO_SLUGS,
  )[0] ?? null

  const missionList = dbMissions.length > 0
    ? dbMissions.map(m => ({ id: m.id, slug: m.slug, title: m.title, description: m.description, roles: m.roles as string[], difficulty: m.difficulty, done: completedMissionIds.includes(m.id) }))
    : sampleMissions.filter(m => m.enabled).map(m => ({ id: m.slug, slug: m.slug, title: m.title, description: m.description ?? "", roles: [...m.roles] as string[], difficulty: m.difficulty, done: completedMissionIds.includes(m.slug) }))

  const nextMission = sortByChallengeThenDifficulty(
    missionList.filter(m => m.roles.includes(userRole) && !m.done),
    biggestChallenge, CHALLENGE_MISSION_SLUGS, aiFamiliarity, userGoals, GOAL_MISSION_SLUGS,
  )[0] ?? null

  // Prompts for the hero scenario — check static data first, fall back to DB record
  type HeroPrompt = { id: string; question: string }
  const nextScenarioPrompts: HeroPrompt[] = (() => {
    if (!nextScenario) return []
    const staticMatch = sampleScenarios.find(s => s.slug === nextScenario.slug)
    if (staticMatch) return staticMatch.prompts
    const dbMatch = dbScenarios.find(s => s.slug === nextScenario.slug)
    return Array.isArray(dbMatch?.prompts) ? (dbMatch.prompts as HeroPrompt[]) : []
  })()

  type ActivityItem = { id: string; type: "scenario" | "mission"; title: string; slug: string; score: number | null; completed: boolean; date: Date; selfAssessment: string | null }
  const activity: ActivityItem[] = [
    ...recentScenarios.map(a => ({ id: a.id, type: "scenario" as const, title: a.scenario.title, slug: a.scenario.slug, score: getEvaluationScore(a), completed: a.completedAt !== null, date: a.createdAt, selfAssessment: a.selfAssessment })),
    ...recentMissions.map(m => ({ id: m.id, type: "mission" as const, title: m.mission.title, slug: m.mission.slug, score: null, completed: true, date: m.completedAt, selfAssessment: m.selfAssessment })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 4)

  const evaluatedAttempts = recentScenarios.flatMap(attempt => {
    const score = getEvaluationScore(attempt)
    return score === null ? [] : [{ id: attempt.id, scenarioId: attempt.scenarioId, score }]
  })
  const latestEvaluation = evaluatedAttempts[0]
  const previousEvaluation = evaluatedAttempts.slice(1).find(attempt => attempt.scenarioId === latestEvaluation?.scenarioId)
  const scoreTrend = latestEvaluation && previousEvaluation ? latestEvaluation.score - previousEvaluation.score : null

  // Role-specific completion counts
  const roleModulesTotal = moduleList.filter(m => m.roles.includes(userRole)).length
  const roleModulesDone = moduleList.filter(m => m.roles.includes(userRole) && m.done).length
  const roleScenarioItems = (scenarioList as Array<{ id: string; slug: string; roles: string[] }>).filter(s => s.roles.includes(userRole))
  const roleScenariosDone = roleScenarioItems.filter(s => completedScenarioIds.includes(s.id)).length
  const roleMissionsTotal = missionList.filter(m => m.roles.includes(userRole)).length
  const roleMissionsDone = missionList.filter(m => m.roles.includes(userRole) && m.done).length

  // Recommendation reason for hero scenario
  const heroChallengeSlugs = CHALLENGE_SCENARIO_SLUGS[biggestChallenge] ?? []
  const heroGoalSlugs = new Set(userGoals.flatMap(g => GOAL_SCENARIO_SLUGS[g] ?? []))
  const recommendReason = nextScenario
    ? heroChallengeSlugs.includes(nextScenario.slug) ? "your biggest challenge"
      : heroGoalSlugs.has(nextScenario.slug) ? "your stated goals"
      : null
    : null

  // Completions by area
  const AREA_SLUGS: Record<string, string[]> = {
    Conceptual:  ["hallucinating-executive-demo", "broken-prompt", "ai-code-dont-understand", "audit-ai-feature"],
    Vendor:      ["ai-vendor-evaluation", "competitor-launched-ai", "chatbot-nobody-wanted", "evaluate-vendor-claim"],
    Workflow:    ["half-team-claude-code", "ai-pr-security-bug", "expensive-ai-endpoint", "identify-ai-workflow", "improve-workflow-with-ai", "design-prompt-system", "write-ai-feature-brief", "dependency-audit-ai-code", "write-prompt-playbook"],
    Execution:   ["agent-went-rogue", "build-eval-first", "senior-refuses-ai", "junior-ai-dependence", "board-ai-roadmap", "cto-cut-juniors", "designing-the-eval", "autonomy-creep", "manager-wants-velocity", "draft-ai-policy", "write-ai-premortem", "create-ai-evaluation-plan"],
  }
  const doneScenarioSlugs = new Set(
    (scenarioList as Array<{ id: string; slug: string }>)
      .filter(s => completedScenarioIds.includes(s.id))
      .map(s => s.slug)
  )
  const doneMissionSlugs = new Set(missionList.filter(m => m.done).map(m => m.slug))
  const areaCompletions = Object.fromEntries(
    Object.entries(AREA_SLUGS).map(([area, slugs]) => [
      area,
      { done: slugs.filter(s => doneScenarioSlugs.has(s) || doneMissionSlugs.has(s)).length, total: slugs.length },
    ])
  )

  const SELF_LABELS: Record<string, string> = { missed: "Missed", partial: "Partial", covered: "Covered" }

  const userName = user?.name?.split(" ")[0] ?? "there"

  // Ridge bar visual for compact strip (proportional fill)
  const ridgeHeights = [4, 6, 8, 10, 12, 14, 16, 18, 14, 10, 6, 10, 14, 18, 16, 12]
  const fillBars = nextLevelPts !== undefined
    ? Math.round((currentPoints / nextLevelPts) * ridgeHeights.length)
    : ridgeHeights.length

  return (
    <AppShell>
      {/* Page header */}
      <div style={{ borderBottom: "1px solid #DDDCD9", paddingBottom: 24, marginBottom: 24 }}>
        <Kicker>Dashboard · {userRole}</Kicker>
        <h1 className="m-0 font-normal" style={{ fontFamily: '"Instrument Serif", serif', fontSize: 44, lineHeight: 1.08, letterSpacing: "-0.02em", color: "#1A1814", marginTop: 18 }}>
          A decision is waiting.
        </h1>
        <p style={{ marginTop: 14, marginBottom: 0, fontSize: 16, lineHeight: 1.6, color: "#65605A" }}>
          {ptsToNext !== null
            ? `Pick one up. You're ${ptsToNext} point${ptsToNext === 1 ? "" : "s"} from ${getLevelLabel(level + 1)} — but that's not the point. The reps are.`
            : `You've reached Leader. Keep going — new content is added regularly.`}
        </p>
      </div>

      {/* Compact status strip */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "14px 20px",
        border: "1px solid #DDDCD9",
        background: "#F8F7F5",
        marginBottom: 24,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 11,
        letterSpacing: "0.12em",
        color: "#65605A",
        textTransform: "uppercase",
        gap: 16,
        flexWrap: "wrap" as const,
      }}>
        <span><strong style={{ color: "#1A1814" }}>L0{level}</strong> · {levelName}</span>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 18 }} aria-hidden>
          {ridgeHeights.map((h, i) => (
            <span key={i} style={{
              display: "block",
              width: 4,
              height: h,
              background: i < fillBars ? "#1A1814" : "#DDDCD9",
              borderRadius: 1,
            }} />
          ))}
        </div>
        <span>
          {currentPoints}{" "}
          <strong style={{ color: "#1A1814" }}>{nextLevelPts !== undefined ? `/ ${nextLevelPts} PTS` : "PTS"}</strong>
          {ptsToNext !== null && ` · ${ptsToNext} to ${getLevelLabel(level + 1)} →`}
        </span>
        <span style={{ marginLeft: "auto", display: "flex", gap: 14, flexWrap: "wrap" as const }}>
          <span>{userRole} · <strong style={{ color: "#1A1814" }}>{roleModulesDone}/{roleModulesTotal}</strong> modules</span>
          <span><strong style={{ color: "#1A1814" }}>{roleScenariosDone}/{roleScenarioItems.length}</strong> scenarios</span>
          <span><strong style={{ color: "#1A1814" }}>{roleMissionsDone}/{roleMissionsTotal}</strong> missions</span>
        </span>
      </div>

      {/* Decision-forward hero scenario */}
      {nextScenario && (
        <div style={{
          border: "1px solid #1A1814",
          background: "#F8F7F5",
          padding: "40px 44px 36px",
          position: "relative",
          marginBottom: 28,
        }}>
          <div style={{ position: "absolute", left: -1, top: -1, bottom: -1, width: 3, background: "#1A1814" }} />
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 18, fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: "0.14em", color: "#65605A", textTransform: "uppercase" }}>
            <span>— Recommended · {recommendReason ? `matched to ${recommendReason}` : "for your role"}</span>
            <span>{nextScenario.roles.join("/")} · {DIFF_LABEL[nextScenario.difficulty] ?? nextScenario.difficulty}</span>
          </div>
          <h2 style={{ margin: 0, fontFamily: '"Instrument Serif", serif', fontWeight: 400, fontSize: 44, lineHeight: 1.04, letterSpacing: "-0.02em", color: "#1A1814" }}>
            {nextScenario.title}
          </h2>
          <div style={{ marginTop: 18, padding: "16px 20px", background: "#F0EFEB", borderLeft: "2px solid #1A1814", fontSize: 14.5, lineHeight: 1.6, color: "#1A1814", maxWidth: 680 }}>
            <em style={{ fontStyle: "italic", color: "#65605A" }}>The situation — </em>
            {nextScenario.summary}
          </div>
          {nextScenarioPrompts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3" style={{ marginTop: 24, gap: 18, borderTop: "1px dashed #DDDCD9", paddingTop: 20 }}>
              {nextScenarioPrompts.slice(0, 3).map((p, i) => (
                <div key={p.id} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: "0.14em", color: "#65605A", textTransform: "uppercase" }}>Prompt 0{i + 1}</span>
                  <span style={{ fontSize: 13.5, lineHeight: 1.45, color: "#1A1814" }}>{p.question}</span>
                </div>
              ))}
            </div>
          )}
          <div style={{ marginTop: 26, display: "flex", alignItems: "center", gap: 14 }}>
            <Link href={`/scenarios/${nextScenario.slug}`} style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "13px 22px", background: "#1A1814", color: "#F8F7F5", borderRadius: 4, fontSize: 13.5, fontWeight: 500, textDecoration: "none" }}>
              Open scenario →
            </Link>
            <span style={{ fontSize: 12.5, color: "#65605A", maxWidth: 380, lineHeight: 1.5 }}>
              Picked for your role as {userRole}.
            </span>
          </div>
        </div>
      )}

      {/* 3-column queue */}
      {(nextModule || nextMission) && (
        <div className="grid grid-cols-1 md:grid-cols-3" style={{ border: "1px solid #DDDCD9", background: "#F0EFEB", marginBottom: 28 }}>
          {nextModule ? (
            <Link href={`/learn/${nextModule.slug}`} className="border-b md:border-b-0 md:border-r border-border" style={{ padding: "22px 22px", textDecoration: "none", display: "block" }}>
              <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: "0.14em", textTransform: "uppercase", color: "#65605A", marginBottom: 10 }}>— Up next module</div>
              <div style={{ fontFamily: '"Instrument Serif", serif', fontSize: 20, lineHeight: 1.1, letterSpacing: "-0.01em", color: "#1A1814", marginBottom: 8 }}>{nextModule.title}</div>
              <div style={{ fontSize: 13, lineHeight: 1.5, color: "#65605A", marginBottom: 14, minHeight: 38 }}>{nextModule.summary}</div>
              <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: "0.1em", color: "#1A1814", textTransform: "uppercase" }}>Open module →</span>
            </Link>
          ) : (
            <Link href="/learn" className="border-b md:border-b-0 md:border-r border-border" style={{ padding: "22px 22px", textDecoration: "none", display: "block" }}>
              <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: "0.14em", textTransform: "uppercase", color: "#65605A", marginBottom: 10 }}>— Modules</div>
              <div style={{ fontFamily: '"Instrument Serif", serif', fontSize: 20, lineHeight: 1.1, letterSpacing: "-0.01em", color: "#1A1814", marginBottom: 8 }}>All {userRole} modules complete.</div>
              <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: "0.1em", color: "#65605A", textTransform: "uppercase" }}>Browse all →</span>
            </Link>
          )}
          {nextMission ? (
            <Link href={`/missions/${nextMission.slug}`} className="border-b md:border-b-0 md:border-r border-border" style={{ padding: "22px 22px", textDecoration: "none", display: "block" }}>
              <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: "0.14em", textTransform: "uppercase", color: "#65605A", marginBottom: 10 }}>— Next mission</div>
              <div style={{ fontFamily: '"Instrument Serif", serif', fontSize: 20, lineHeight: 1.1, letterSpacing: "-0.01em", color: "#1A1814", marginBottom: 8 }}>{nextMission.title}</div>
              <div style={{ fontSize: 13, lineHeight: 1.5, color: "#65605A", marginBottom: 14, minHeight: 38 }}>{nextMission.description}</div>
              <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: "0.1em", color: "#1A1814", textTransform: "uppercase" }}>+{getPoints("mission", nextMission.difficulty)} pts · open →</span>
            </Link>
          ) : (
            <Link href="/missions" className="border-b md:border-b-0 md:border-r border-border" style={{ padding: "22px 22px", textDecoration: "none", display: "block" }}>
              <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: "0.14em", textTransform: "uppercase", color: "#65605A", marginBottom: 10 }}>— Missions</div>
              <div style={{ fontFamily: '"Instrument Serif", serif', fontSize: 20, lineHeight: 1.1, letterSpacing: "-0.01em", color: "#1A1814", marginBottom: 8 }}>All {userRole} missions complete.</div>
              <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: "0.1em", color: "#65605A", textTransform: "uppercase" }}>Browse all →</span>
            </Link>
          )}
          {/* Third column: browse links */}
          <div style={{ padding: "22px 22px" }}>
            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: "0.14em", textTransform: "uppercase", color: "#65605A", marginBottom: 10 }}>— Browse all</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[
                { label: "Foundation", href: "/learn" },
                { label: "Scenarios", href: "/scenarios" },
                { label: "Missions", href: "/missions" },
              ].map(({ label, href }) => (
                <Link key={label} href={href} style={{ fontFamily: '"Instrument Serif", serif', fontSize: 18, lineHeight: 1.1, letterSpacing: "-0.01em", color: "#1A1814", textDecoration: "none" }}>
                  {label} →
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Completions by area */}
      {(roleModulesDone + roleScenariosDone + roleMissionsDone) > 0 && (
        <div style={{ border: "1px solid #DDDCD9", background: "#F0EFEB", padding: "22px 24px", marginBottom: 28 }}>
          <Kicker>Progress by area</Kicker>
          <div className="grid grid-cols-2 md:grid-cols-4" style={{ gap: 14, marginTop: 14 }}>
            {Object.entries(areaCompletions).map(([area, { done, total }]) => (
              <div key={area} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: "0.12em", textTransform: "uppercase", color: "#65605A" }}>{area}</div>
                <div style={{ height: 3, background: "#DDDCD9", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${total > 0 ? Math.round((done / total) * 100) : 0}%`, background: "#1A1814", borderRadius: 2, transition: "width 400ms" }} />
                </div>
                <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: "#1A1814" }}>
                  <strong>{done}</strong><span style={{ color: "#65605A" }}>/{total}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent activity */}
      {activity.length > 0 && (
        <div style={{ border: "1px solid #DDDCD9", background: "#F0EFEB", padding: "22px 24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <Kicker>Recent activity · last {activity.length}</Kicker>
            <Link href="/dashboard/history" style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: "0.1em", color: "#65605A", textDecoration: "none", textTransform: "uppercase" }}>
              Feedback history →
            </Link>
          </div>
          <div style={{ marginTop: 8 }}>
            {activity.map((item, i) => (
              <div
                key={item.id}
                className="grid [grid-template-columns:1fr_80px] md:[grid-template-columns:120px_120px_1fr_80px]"
                style={{ gap: 20, padding: "14px 0", borderTop: "1px dashed #DDDCD9", alignItems: "center" }}
              >
                <div className="hidden md:block" style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: "0.08em", color: "#65605A" }}>
                  {i === 0 ? "RECENTLY" : `${i + 1} ITEMS AGO`}
                </div>
                <div className="hidden md:block" style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: "0.08em", color: "#65605A", textTransform: "uppercase" }}>
                  {item.type}
                </div>
                <div style={{ fontSize: 14, color: "#1A1814", fontWeight: 500, minWidth: 0 }}>
                  <Link href={`/${item.type === "scenario" ? "scenarios" : "missions"}/${item.slug}`} style={{ color: "inherit", textDecoration: "none" }}>
                    {item.title}
                  </Link>
                  <span style={{ marginLeft: 10, fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: "#65605A", letterSpacing: "0.08em", display: "inline-flex", gap: 8, alignItems: "center" }}>
                    {item.type === "scenario" && item.score !== null && (
                      <>
                        <span>AI {item.score}/10</span>
                        {item.id === latestEvaluation?.id && scoreTrend !== null && (
                          <span title="Compared with your previous AI evaluation for this scenario" style={{ color: scoreTrend > 0 ? "#2C5F4F" : scoreTrend < 0 ? "#B94A3A" : "#65605A" }}>
                            {scoreTrend > 0 ? "↑" : scoreTrend < 0 ? "↓" : "→"}
                          </span>
                        )}
                      </>
                    )}
                    {item.selfAssessment && (
                      <span style={{ color: item.selfAssessment === "covered" ? "#2C5F4F" : item.selfAssessment === "partial" ? "#65605A" : "#B94A3A" }}>
                        Self-assessment · {SELF_LABELS[item.selfAssessment]}
                      </span>
                    )}
                  </span>
                </div>
                <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 12, color: "#1A1814", textAlign: "right" }}>
                  {item.completed ? "Completed" : "Attempted"}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  )
}
