export type FeedbackSource = "ai" | "model-answer" | "rubric" | "unknown"

export const FEEDBACK_LABELS: Record<FeedbackSource, string> = {
  ai: "AI evaluation",
  "model-answer": "Model answer",
  rubric: "Rubric guidance",
  unknown: "Saved feedback",
}

export function getFeedbackSource(feedback: unknown): FeedbackSource {
  if (!feedback || typeof feedback !== "object" || !("source" in feedback)) return "unknown"
  const { source } = feedback
  return source === "ai" || source === "model-answer" || source === "rubric" ? source : "unknown"
}

export function getEvaluationScore(attempt: { feedback: unknown; score: number | null }) {
  return getFeedbackSource(attempt.feedback) === "ai" ? attempt.score : null
}
