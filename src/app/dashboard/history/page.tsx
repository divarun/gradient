"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { AppShell } from "@/components/layout/AppShell"
import { Loader2 } from "lucide-react"
import Link from "next/link"
import { MonoLabel, Panel, BulletList } from "@/components/detail-layout"
import { C } from "@/lib/colors"
import { FEEDBACK_LABELS, getEvaluationScore, getFeedbackSource } from "@/lib/feedback-source"

type ScenarioFeedback = {
  overallAssessment: string
  strengths: string[]
  blindSpots: string[]
  improvements: string[]
  followUpQuestion: string
  source?: string
}

type MissionFeedback = {
  source?: string
  assessment: string
  highlights: string[]
  suggestions: string[]
  nextSteps: string[]
}

type ScenarioAttempt = {
  id: string
  score: number | null
  selfAssessment: string | null
  feedback: ScenarioFeedback | null
  createdAt: string
  scenario: { title: string; slug: string; difficulty: string; roles: string[] }
}

type MissionSubmission = {
  id: string
  selfAssessment: string | null
  feedback: MissionFeedback | null
  completedAt: string
  mission: { title: string; slug: string; difficulty: string; roles: string[] }
}

const SELF_LABEL: Record<string, string> = {
  missed: "Missed the mark",
  partial: "Partial",
  covered: "Covered it well",
}
const SELF_COLOR: Record<string, string> = {
  missed: "#B94A3A",
  partial: "#65605A",
  covered: "#2C5F4F",
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

function ScenarioCard({ attempt, index }: { attempt: ScenarioAttempt; index: number }) {
  const [open, setOpen] = useState(index === 0)
  const fb = attempt.feedback
  const score = getEvaluationScore(attempt)
  const source = getFeedbackSource(fb)

  return (
    <div style={{ border: "1px solid #DDDCD9", marginBottom: 10 }}>
      <button
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        style={{ width: "100%", padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" as const }}
      >
        <div style={{ display: "flex", flexDirection: "column" as const, gap: 4 }}>
          <span style={{ fontSize: 15, fontWeight: 500, color: C.ink }}>{attempt.scenario.title}</span>
          <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: "0.1em", color: C.sub, textTransform: "uppercase" as const }}>
            {formatDate(attempt.createdAt)} · {attempt.scenario.roles.join("/")} · {attempt.scenario.difficulty}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexShrink: 0 }}>
          {score !== null && (
            <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 12, letterSpacing: "0.08em", color: C.ink }}>
              AI {score}/10
            </span>
          )}
          {attempt.selfAssessment && (
            <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: "0.08em", color: SELF_COLOR[attempt.selfAssessment] ?? C.sub, textTransform: "uppercase" as const }}>
              Self-assessment · {SELF_LABEL[attempt.selfAssessment]}
            </span>
          )}
          <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 12, color: C.sub }}>{open ? "▲" : "▼"}</span>
        </div>
      </button>

      {open && fb && (
        <div style={{ padding: "0 20px 20px", borderTop: "1px solid #DDDCD9" }}>
          <div style={{ paddingTop: 16, display: "flex", flexDirection: "column" as const, gap: 10 }}>
            <Panel>
              <MonoLabel>{FEEDBACK_LABELS[source]}</MonoLabel>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: C.ink }}>{fb.overallAssessment}</p>
            </Panel>
            {fb.strengths.length > 0 && (
              <Panel>
                <MonoLabel color={C.good}>What a strong answer covers</MonoLabel>
                <BulletList items={fb.strengths} color={C.good} />
              </Panel>
            )}
            {fb.blindSpots.length > 0 && (
              <Panel>
                <MonoLabel color={C.warn}>What most people miss</MonoLabel>
                <BulletList items={fb.blindSpots} color={C.warn} />
              </Panel>
            )}
            {fb.improvements.length > 0 && (
              <Panel>
                <MonoLabel>Key considerations</MonoLabel>
                <BulletList items={fb.improvements} />
              </Panel>
            )}
            {fb.followUpQuestion && (
              <div style={{ padding: "14px 18px", border: `1px dashed ${C.line}` }}>
                <MonoLabel>Follow-up question</MonoLabel>
                <p style={{ margin: 0, fontFamily: '"Instrument Serif", serif', fontSize: 18, lineHeight: 1.4, color: C.ink, fontStyle: "italic" }}>
                  &ldquo;{fb.followUpQuestion}&rdquo;
                </p>
              </div>
            )}
            <div style={{ paddingTop: 8 }}>
              <Link href={`/scenarios/${attempt.scenario.slug}`} style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: "0.1em", color: C.sub, textDecoration: "none" }}>
                Try again →
              </Link>
            </div>
          </div>
        </div>
      )}

      {open && !fb && (
        <div style={{ padding: "12px 20px", borderTop: "1px solid #DDDCD9", fontSize: 13, color: C.sub }}>
          No feedback stored for this attempt.
        </div>
      )}
    </div>
  )
}

function MissionCard({ submission, index }: { submission: MissionSubmission; index: number }) {
  const [open, setOpen] = useState(index === 0)
  const fb = submission.feedback
  const source = getFeedbackSource(fb)

  return (
    <div style={{ border: "1px solid #DDDCD9", marginBottom: 10 }}>
      <button
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        style={{ width: "100%", padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" as const }}
      >
        <div style={{ display: "flex", flexDirection: "column" as const, gap: 4 }}>
          <span style={{ fontSize: 15, fontWeight: 500, color: C.ink }}>{submission.mission.title}</span>
          <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: "0.1em", color: C.sub, textTransform: "uppercase" as const }}>
            {formatDate(submission.completedAt)} · {submission.mission.roles.join("/")} · {submission.mission.difficulty}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexShrink: 0 }}>
          {submission.selfAssessment && (
            <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: "0.08em", color: SELF_COLOR[submission.selfAssessment] ?? C.sub, textTransform: "uppercase" as const }}>
              Self-assessment · {SELF_LABEL[submission.selfAssessment]}
            </span>
          )}
          <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 12, color: C.sub }}>{open ? "▲" : "▼"}</span>
        </div>
      </button>

      {open && fb && (
        <div style={{ padding: "0 20px 20px", borderTop: "1px solid #DDDCD9" }}>
          <div style={{ paddingTop: 16, display: "flex", flexDirection: "column" as const, gap: 10 }}>
            <Panel>
              <MonoLabel>{FEEDBACK_LABELS[source]}</MonoLabel>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: C.ink }}>{fb.assessment}</p>
            </Panel>
            {fb.highlights.length > 0 && (
              <Panel>
                <MonoLabel color={C.good}>What strong submissions do</MonoLabel>
                <BulletList items={fb.highlights} color={C.good} />
              </Panel>
            )}
            {fb.suggestions.length > 0 && (
              <Panel>
                <MonoLabel color={C.warn}>Where submissions often fall short</MonoLabel>
                <BulletList items={fb.suggestions} color={C.warn} />
              </Panel>
            )}
            {fb.nextSteps.length > 0 && (
              <div style={{ padding: "14px 18px", border: `1px dashed ${C.line}` }}>
                <MonoLabel>Next steps</MonoLabel>
                <BulletList items={fb.nextSteps} />
              </div>
            )}
            <div style={{ paddingTop: 8 }}>
              <Link href={`/missions/${submission.mission.slug}`} style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: "0.1em", color: C.sub, textDecoration: "none" }}>
                Try again →
              </Link>
            </div>
          </div>
        </div>
      )}

      {open && !fb && (
        <div style={{ padding: "12px 20px", borderTop: "1px solid #DDDCD9", fontSize: 13, color: C.sub }}>
          No feedback stored for this submission.
        </div>
      )}
    </div>
  )
}

export default function HistoryPage() {
  const { status } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [scenarioAttempts, setScenarioAttempts] = useState<ScenarioAttempt[]>([])
  const [missionSubmissions, setMissionSubmissions] = useState<MissionSubmission[]>([])
  const [tab, setTab] = useState<"scenarios" | "missions">("scenarios")

  useEffect(() => {
    if (status === "unauthenticated") { router.replace("/login"); return }
    if (status !== "authenticated") return
    const controller = new AbortController()
    setLoading(true)
    setLoadError(false)
    fetch("/api/user/history", { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Feedback history request failed")
        return response.json()
      })
      .then(({ scenarioAttempts, missionSubmissions }) => {
        setScenarioAttempts(scenarioAttempts ?? [])
        setMissionSubmissions(missionSubmissions ?? [])
      })
      .catch(() => { if (!controller.signal.aborted) setLoadError(true) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [status, router, retry])

  if (status === "loading" || loading) {
    return (
      <AppShell>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 300 }}>
          <Loader2 style={{ width: 18, height: 18, color: C.sub }} className="animate-spin" />
        </div>
      </AppShell>
    )
  }

  if (loadError) {
    return (
      <AppShell>
        <p role="alert">Couldn’t load your feedback history.</p>
        <button type="button" onClick={() => setRetry(value => value + 1)} className="underline">Try again</button>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div style={{ borderBottom: "1px solid #DDDCD9", paddingBottom: 24, marginBottom: 28 }}>
        <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: "0.14em", color: "#65605A", display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <Link href="/dashboard" style={{ color: "#65605A", textDecoration: "none" }}>← Dashboard</Link>
        </div>
        <h1 className="m-0 font-normal" style={{ fontFamily: '"Instrument Serif", serif', fontSize: 40, lineHeight: 1.08, letterSpacing: "-0.02em", color: "#1A1814" }}>
          Your feedback history.
        </h1>
        <p style={{ marginTop: 10, marginBottom: 0, fontSize: 15, color: "#65605A", lineHeight: 1.6 }}>
          Feedback from up to 50 recent submissions in each category.
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid #DDDCD9", marginBottom: 24 }}>
        {(["scenarios", "missions"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: 11,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            padding: "12px 20px",
            color: tab === t ? "#1A1814" : "#65605A",
            background: "transparent",
            border: "none",
            borderBottom: tab === t ? "2px solid #1A1814" : "2px solid transparent",
            cursor: "pointer",
            marginBottom: -1,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}>
            {t}
            <span style={{ opacity: 0.4 }}>{t === "scenarios" ? scenarioAttempts.length : missionSubmissions.length}</span>
          </button>
        ))}
      </div>

      {tab === "scenarios" && (
        scenarioAttempts.length === 0 ? (
          <p style={{ color: C.sub, fontSize: 14 }}>No scenario attempts yet. <Link href="/scenarios" style={{ color: C.ink }}>Try one →</Link></p>
        ) : (
          scenarioAttempts.map((a, i) => <ScenarioCard key={a.id} attempt={a} index={i} />)
        )
      )}

      {tab === "missions" && (
        missionSubmissions.length === 0 ? (
          <p style={{ color: C.sub, fontSize: 14 }}>No mission submissions yet. <Link href="/missions" style={{ color: C.ink }}>Try one →</Link></p>
        ) : (
          missionSubmissions.map((m, i) => <MissionCard key={m.id} submission={m} index={i} />)
        )
      )}
    </AppShell>
  )
}
