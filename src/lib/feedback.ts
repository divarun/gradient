import { createHash } from "crypto"
import { callAI, isAIEnabled } from "@/lib/ai"

export type ScenarioFeedback = {
  overallAssessment: string
  strengths: string[]
  blindSpots: string[]
  improvements: string[]
  followUpQuestion: string
  score: number
}

export type MissionFeedback = {
  assessment: string
  highlights: string[]
  suggestions: string[]
  nextSteps: string[]
}

const SCENARIO_SYSTEM_PROMPT = `You are an expert coach evaluating responses to AI decision-making scenarios for product managers, engineering managers, and individual contributors. You give specific, direct, non-generic feedback.

Return ONLY valid JSON with this exact structure — no markdown, no prose outside the JSON:
{
  "overallAssessment": "2-3 sentence summary of the response quality",
  "strengths": ["specific thing done well", "another strength"],
  "blindSpots": ["something important missed or wrong", "another gap"],
  "improvements": ["concrete action to improve", "another suggestion"],
  "followUpQuestion": "one question to deepen their thinking",
  "score": 7
}

Score 1-10: 1-4 = weak, 5-6 = adequate, 7-8 = strong, 9-10 = exceptional. Be honest. Avoid generic advice like "consider the impact" — name the specific issue.`

const MISSION_SYSTEM_PROMPT = `You are an expert coach evaluating real-work AI mission submissions from product managers, engineering managers, and individual contributors. You give specific, actionable feedback grounded in what was actually submitted.

Return ONLY valid JSON with this exact structure — no markdown, no prose outside the JSON:
{
  "assessment": "2-3 sentence overall assessment of the submission quality",
  "highlights": ["specific strength in the submission", "another highlight"],
  "suggestions": ["concrete improvement to make", "another suggestion"],
  "nextSteps": ["specific action to take", "another next step"]
}

Be specific to what was submitted. If something is missing from the checklist, name it. Avoid generic praise or generic advice.`

// ── Cache ─────────────────────────────────────────────────────────────────────

const CACHE_TTL_MS = 60 * 60 * 1000 // 1 hour
const CACHE_MAX_SIZE = 200

type CacheEntry<T> = { value: T; expiresAt: number }

const scenarioCache = new Map<string, CacheEntry<ScenarioFeedback>>()
const missionCache = new Map<string, CacheEntry<MissionFeedback>>()

function makeCacheKey(parts: string[]): string {
  return createHash("sha256").update(parts.join("\0")).digest("hex")
}

function cacheGet<T>(cache: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    cache.delete(key)
    return null
  }
  return entry.value
}

function cacheSet<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T): void {
  if (cache.size >= CACHE_MAX_SIZE) {
    const oldest = cache.keys().next().value
    if (oldest !== undefined) cache.delete(oldest)
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS })
}

function activeProviderKey(): string {
  const provider = process.env.AI_PROVIDER ?? "nvidia"
  const model = process.env.AI_MODEL ?? ""
  return `${provider}:${model}`
}

// ── JSON helpers ──────────────────────────────────────────────────────────────

function extractJSON(raw: string): unknown {
  // Strip markdown code fences if present
  const stripped = raw.replace(/```(?:json)?\s*/g, "").replace(/```\s*/g, "").trim()
  // Find the first complete JSON object
  const start = stripped.indexOf("{")
  const end = stripped.lastIndexOf("}")
  if (start === -1 || end === -1) throw new Error("No JSON object found in response")
  return JSON.parse(stripped.slice(start, end + 1))
}

function isValidScenarioFeedback(v: unknown): v is ScenarioFeedback {
  if (!v || typeof v !== "object") return false
  const o = v as Record<string, unknown>
  return (
    typeof o.overallAssessment === "string" &&
    Array.isArray(o.strengths) &&
    Array.isArray(o.blindSpots) &&
    Array.isArray(o.improvements) &&
    typeof o.followUpQuestion === "string" &&
    typeof o.score === "number"
  )
}

function isValidMissionFeedback(v: unknown): v is MissionFeedback {
  if (!v || typeof v !== "object") return false
  const o = v as Record<string, unknown>
  return (
    typeof o.assessment === "string" &&
    Array.isArray(o.highlights) &&
    Array.isArray(o.suggestions) &&
    Array.isArray(o.nextSteps)
  )
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function generateScenarioFeedback(params: {
  title: string
  context: string
  prompts: Array<{ id: string; question: string; followUp?: string | null }>
  rubric: Array<{ criterion: string; description: string }>
  responses: Array<{ promptId: string; response: string }>
  useAI?: boolean
}): Promise<ScenarioFeedback | null> {
  if (!params.useAI || !isAIEnabled()) return null

  const sortedResponses = [...params.responses].sort((a, b) => a.promptId.localeCompare(b.promptId))
  const key = makeCacheKey([
    activeProviderKey(),
    params.title,
    JSON.stringify(params.rubric),
    JSON.stringify(sortedResponses),
  ])

  const cached = cacheGet(scenarioCache, key)
  if (cached) return cached

  const promptsText = params.prompts
    .map((p, i) => {
      const r = params.responses.find((r) => r.promptId === p.id)
      return `Prompt ${i + 1}: ${p.question}\n<response>\n${r?.response?.trim() || "(no response provided)"}\n</response>`
    })
    .join("\n\n")

  const rubricText = params.rubric
    .map((r) => `- ${r.criterion}: ${r.description}`)
    .join("\n")

  const userMessage = `Scenario: ${params.title}

Context:
${params.context}

Evaluation rubric:
${rubricText}

User responses:
${promptsText}

Evaluate the responses against the rubric. Return JSON feedback.`

  try {
    const raw = await callAI([
      { role: "system", content: SCENARIO_SYSTEM_PROMPT },
      { role: "user", content: userMessage },
    ])
    const parsed = extractJSON(raw)
    if (!isValidScenarioFeedback(parsed)) return null
    const result: ScenarioFeedback = {
      ...parsed,
      score: Math.max(1, Math.min(10, Math.round(parsed.score))),
    }
    cacheSet(scenarioCache, key, result)
    return result
  } catch (err) {
    console.error("[feedback] scenario AI call failed:", err)
    return null
  }
}

export async function generateMissionFeedback(params: {
  title: string
  instructions: string
  checklist: string[]
  submission: string
  useAI?: boolean
}): Promise<MissionFeedback | null> {
  if (!params.useAI || !isAIEnabled()) return null

  const key = makeCacheKey([
    activeProviderKey(),
    params.title,
    JSON.stringify(params.checklist),
    params.submission,
  ])

  const cached = cacheGet(missionCache, key)
  if (cached) return cached

  const checklistText = params.checklist.map((item, i) => `${i + 1}. ${item}`).join("\n")

  const userMessage = `Mission: ${params.title}

Mission brief:
${params.instructions}

Completion checklist (evaluate the submission against each item):
${checklistText}

User submission:
<submission>
${params.submission}
</submission>

Evaluate the submission. Return JSON feedback.`

  try {
    const raw = await callAI([
      { role: "system", content: MISSION_SYSTEM_PROMPT },
      { role: "user", content: userMessage },
    ])
    const parsed = extractJSON(raw)
    if (!isValidMissionFeedback(parsed)) return null
    cacheSet(missionCache, key, parsed)
    return parsed
  } catch (err) {
    console.error("[feedback] mission AI call failed:", err)
    return null
  }
}
