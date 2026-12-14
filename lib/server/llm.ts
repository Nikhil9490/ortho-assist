// Minimal Groq client (OpenAI-compatible chat completions). Server-side only: never import this
// from a client component, because it reads GROQ_API_KEY.
//
// Free-tier limits seen on this key: ~100 requests per day and 8,000 tokens per minute, so
// callers should batch work and cache results.

const URL = "https://api.groq.com/openai/v1/chat/completions";
export const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

export interface ChatMsg {
  role: "system" | "user" | "assistant";
  content: string;
}

export class LlmError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
  }
}

export const llmConfigured = () => !!process.env.GROQ_API_KEY;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Ask for a JSON object. Retries once on 429 using the server's Retry-After hint. */
export async function chatJson(
  messages: ChatMsg[],
  opts: { maxTokens?: number; timeoutMs?: number } = {},
): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new LlmError("GROQ_API_KEY is not set");

  for (let attempt = 0; attempt < 2; attempt++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), opts.timeoutMs ?? 45_000);
    let res: Response;
    try {
      res = await fetch(URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: MODEL,
          temperature: 0,
          reasoning_effort: "low",
          max_completion_tokens: opts.maxTokens ?? 1500,
          response_format: { type: "json_object" },
          messages,
        }),
        signal: ctl.signal,
      });
    } catch (e) {
      throw new LlmError(e instanceof Error && e.name === "AbortError" ? "Model timed out" : "Model unreachable");
    } finally {
      clearTimeout(timer);
    }

    if (res.status === 429 && attempt === 0) {
      const wait = Math.min(Number(res.headers.get("retry-after")) || 5, 30);
      await sleep(wait * 1000);
      continue;
    }
    if (!res.ok) {
      // Never echo the response body: it can contain request details.
      throw new LlmError(res.status === 429 ? "Model is rate limited" : `Model error (${res.status})`, res.status);
    }
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content;
    if (!text) throw new LlmError("Empty model response");
    return text;
  }
  throw new LlmError("Model is rate limited", 429);
}
