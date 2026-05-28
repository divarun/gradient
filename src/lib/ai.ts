type Message = { role: "system" | "user"; content: string }

type OpenAICompatConfig = {
  baseUrl: string
  apiKey: string
  model: string
  jsonMode: boolean
}

const AI_TIMEOUT_MS = 30_000

async function callOpenAICompat(messages: Message[], cfg: OpenAICompatConfig): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS)

  const body: Record<string, unknown> = {
    model: cfg.model,
    messages,
    temperature: 0.3,
    max_tokens: 1400,
  }
  if (cfg.jsonMode) body.response_format = { type: "json_object" }

  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    if (!res.ok) {
      const text = await res.text().catch(() => res.status.toString())
      throw new Error(`AI API ${res.status}: ${text.slice(0, 200)}`)
    }
    const data = await res.json()
    return data.choices?.[0]?.message?.content ?? ""
  } finally {
    clearTimeout(timer)
  }
}

async function callAnthropic(messages: Message[]): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS)

  const system = messages.find((m) => m.role === "system")?.content ?? ""
  const userMessages = messages
    .filter((m) => m.role === "user")
    .map((m) => ({ role: "user" as const, content: m.content }))

  // Reinforce JSON output — Anthropic has no response_format parameter
  if (userMessages.length > 0) {
    const last = userMessages[userMessages.length - 1]
    userMessages[userMessages.length - 1] = {
      ...last,
      content: last.content + "\n\nReturn ONLY valid JSON. No markdown, no prose.",
    }
  }

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY!,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL ?? "claude-haiku-4-5-20251001",
        max_tokens: 1400,
        system,
        messages: userMessages,
      }),
      signal: controller.signal,
    })
    if (!res.ok) {
      const text = await res.text().catch(() => res.status.toString())
      throw new Error(`Anthropic API ${res.status}: ${text.slice(0, 200)}`)
    }
    const data = await res.json()
    return data.content?.[0]?.text ?? ""
  } finally {
    clearTimeout(timer)
  }
}

export function isAIEnabled(): boolean {
  const provider = process.env.AI_PROVIDER ?? "nvidia"
  if (provider === "nvidia") return !!process.env.NVIDIA_API_KEY
  if (provider === "openai") return !!process.env.OPENAI_API_KEY
  if (provider === "anthropic") return !!process.env.ANTHROPIC_API_KEY
  if (provider === "ollama") return true
  return false
}

export async function callAI(messages: Message[]): Promise<string> {
  const provider = process.env.AI_PROVIDER ?? "nvidia"

  switch (provider) {
    case "nvidia":
      return callOpenAICompat(messages, {
        baseUrl: "https://integrate.api.nvidia.com/v1",
        apiKey: process.env.NVIDIA_API_KEY!,
        model: process.env.AI_MODEL ?? "meta/llama-3.1-70b-instruct",
        jsonMode: true,
      })

    case "openai":
      return callOpenAICompat(messages, {
        baseUrl: "https://api.openai.com/v1",
        apiKey: process.env.OPENAI_API_KEY!,
        model: process.env.AI_MODEL ?? "gpt-4o-mini",
        jsonMode: true,
      })

    case "anthropic":
      return callAnthropic(messages)

    case "ollama":
      return callOpenAICompat(messages, {
        baseUrl: `${process.env.OLLAMA_BASE_URL ?? "http://localhost:11434"}/v1`,
        apiKey: "ollama",
        model: process.env.AI_MODEL ?? "llama3.2",
        jsonMode: false,
      })

    default:
      throw new Error(`Unknown AI provider: ${provider}`)
  }
}
