import { isJson, patientsFor, sessionUser } from "@/lib/server/auth";
import { extractForPatient } from "@/lib/server/extraction";
import { LlmError, llmConfigured } from "@/lib/server/llm";
import { rateLimit } from "@/lib/server/ratelimit";

const noStore = { "Cache-Control": "no-store" };

// Staff-only. Runs model extraction for one of the signed-in doctor's own patients.
export async function POST(req: Request) {
  const user = await sessionUser();
  if (!user) return Response.json({ error: "Not signed in" }, { status: 401, headers: noStore });
  if (user.role !== "doctor") return Response.json({ error: "Staff only" }, { status: 403, headers: noStore });
  if (!isJson(req)) return Response.json({ error: "Expected JSON" }, { status: 415 });
  if (!llmConfigured()) {
    return Response.json({ error: "AI extraction is not configured (GROQ_API_KEY missing)." }, { status: 503, headers: noStore });
  }

  let body: { patientId?: unknown; fresh?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof body.patientId !== "string") return Response.json({ error: "patientId is required" }, { status: 400 });

  // Only patients on this doctor's own panel. An unknown id and someone else's id look the same.
  const patient = patientsFor(user).find((p) => p.id === body.patientId);
  if (!patient) return Response.json({ error: "Patient not found" }, { status: 404, headers: noStore });

  const wait = rateLimit(`extract:${user.doctorId}`, 12, 10 * 60_000);
  if (wait > 0) {
    return Response.json(
      { error: `Too many extraction requests. Try again in ${wait}s.` },
      { status: 429, headers: { "Retry-After": String(wait), ...noStore } },
    );
  }

  try {
    const r = await extractForPatient(patient, { fresh: body.fresh === true });
    return Response.json(
      { facts: r.facts, dropped: r.dropped.length, cached: r.cached, model: r.model },
      { headers: noStore },
    );
  } catch (e) {
    const rateLimited = e instanceof LlmError && e.status === 429;
    return Response.json(
      { error: rateLimited ? "The AI service is rate limited right now. Try again shortly." : "Extraction failed. Sample facts are still available." },
      { status: rateLimited ? 429 : 502, headers: noStore },
    );
  }
}
