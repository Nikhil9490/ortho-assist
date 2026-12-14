import { isJson, patientsFor, sessionUser } from "@/lib/server/auth";
import { LlmError, chatJson, llmConfigured } from "@/lib/server/llm";
import { rateLimit } from "@/lib/server/ratelimit";
import { addNotes, setEmailStatus, type NewNote } from "@/lib/server/inbox";
import { emailDoctor } from "@/lib/server/mailer";
import {
  CRISIS_TEXT,
  EMERGENCY_TEXT,
  MAX_HISTORY,
  MAX_MESSAGE_CHARS,
  UNAVAILABLE_TEXT,
  buildSystemPrompt,
  doseGuard,
  emergencyScreen,
  parseChatOutput,
} from "@/lib/chat";
import type { QuestionNote } from "@/lib/chat";

const noStore = { "Cache-Control": "no-store" };

interface Turn {
  role: "user" | "assistant";
  content: string;
}

function readTurns(body: unknown): Turn[] | null {
  const raw = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 60) return null;
  const turns: Turn[] = [];
  for (const m of raw) {
    const { role, content } = (m ?? {}) as { role?: unknown; content?: unknown };
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    if (content.length > MAX_MESSAGE_CHARS * 4) return null;
    turns.push({ role, content });
  }
  if (turns[turns.length - 1].role !== "user") return null;
  if (turns[turns.length - 1].content.length > MAX_MESSAGE_CHARS) return null;
  return turns.slice(-MAX_HISTORY);
}

// Patient assistant. Patients only. The model sees only the signed-in patient's own chart.
export async function POST(req: Request) {
  const user = await sessionUser();
  if (!user) return Response.json({ error: "Not signed in" }, { status: 401, headers: noStore });
  if (user.role !== "patient") {
    return Response.json({ error: "The assistant is for patients" }, { status: 403, headers: noStore });
  }
  if (!isJson(req)) return Response.json({ error: "Expected JSON" }, { status: 415 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const turns = readTurns(body);
  if (!turns) {
    return Response.json(
      { error: `Send up to ${MAX_HISTORY} messages; the last must be yours and under ${MAX_MESSAGE_CHARS} characters.` },
      { status: 400, headers: noStore },
    );
  }

  const patient = patientsFor(user)[0];
  if (!patient) return Response.json({ error: "No record found" }, { status: 404, headers: noStore });

  const wait = rateLimit(`chat:${patient.id}`, 20, 10 * 60_000);
  if (wait > 0) {
    return Response.json(
      { error: `You are sending messages quickly. Please wait ${wait} seconds.` },
      { status: 429, headers: { "Retry-After": String(wait), ...noStore } },
    );
  }

  const latest = turns[turns.length - 1].content.trim();
  const flagged = emergencyScreen(latest);

  let answer: string;
  let aiGenerated = true;
  let items: NewNote[];

  if (flagged) {
    // Deterministic: no model in the loop for emergencies.
    answer = flagged === "crisis" ? CRISIS_TEXT : EMERGENCY_TEXT;
    aiGenerated = false;
    items = [{ text: latest.slice(0, 300), urgency: "urgent", aiAnswer: answer, origin: "emergency-screen" }];
  } else if (!llmConfigured()) {
    answer = UNAVAILABLE_TEXT;
    aiGenerated = false;
    items = [{ text: latest.slice(0, 300), urgency: "routine", aiAnswer: "", origin: "ai-unavailable" }];
  } else {
    try {
      const raw = await chatJson(
        [{ role: "system", content: buildSystemPrompt(patient) }, ...turns],
        { maxTokens: 1200 },
      );
      const out = parseChatOutput(raw);
      const guarded = doseGuard(out.answer, patient);
      answer = guarded.answer;
      const urgent = out.questions.some((q) => q.urgency === "urgent");
      if (urgent) answer = `${EMERGENCY_TEXT}\n\n${answer}`;
      items = out.questions.map((q) => ({ text: q.text, urgency: q.urgency, aiAnswer: answer, origin: "ai" as const }));
      if (!guarded.ok && items.length === 0) {
        items = [{ text: latest.slice(0, 300), urgency: "routine", aiAnswer: answer, origin: "ai" }];
      }
    } catch (e) {
      aiGenerated = false;
      answer = UNAVAILABLE_TEXT;
      items = [{ text: latest.slice(0, 300), urgency: "routine", aiAnswer: "", origin: "ai-unavailable" }];
      if (e instanceof LlmError && e.status === 429) answer = `The AI assistant is busy. ${UNAVAILABLE_TEXT}`;
    }
  }

  // Urgent questions go to the doctor immediately. Everything else waits for the patient to send.
  const created = await addNotes(patient, items, (n) => n.urgency === "urgent");
  const autoSent = created.filter((n) => n.status === "sent");
  let emailStatus: string | undefined;
  if (autoSent.length) {
    const mail = await emailDoctor(patient.providerId, autoSent);
    emailStatus = mail.detail;
    await setEmailStatus(
      autoSent.map((n) => n.id),
      mail.detail,
    );
    for (const n of created) if (n.status === "sent") n.emailStatus = mail.detail;
  }

  return Response.json(
    { answer, aiGenerated, urgent: !!flagged || autoSent.length > 0, notes: created as QuestionNote[], emailStatus },
    { headers: noStore },
  );
}
