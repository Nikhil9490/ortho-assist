import { isJson, sessionUser } from "@/lib/server/auth";
import {
  deleteUnsent,
  doctorUpdate,
  notesForDoctor,
  notesForPatient,
  sendNotes,
  setEmailStatus,
} from "@/lib/server/inbox";
import { emailDoctor } from "@/lib/server/mailer";
import { patients } from "@/lib/data/patients";
import { doctorName } from "@/lib/data/clinic";

const noStore = { "Cache-Control": "no-store" };
const bad = (error: string, status = 400) => Response.json({ error }, { status, headers: noStore });

// Patient: lists their own notes. Doctor: lists notes patients have SENT to them.
// Who the caller is, and which records they may touch, always comes from the signed session.
export async function GET() {
  const user = await sessionUser();
  if (!user) return bad("Not signed in", 401);
  if (user.role === "patient") {
    const notes = user.patientId ? await notesForPatient(user.patientId) : [];
    return Response.json({ notes, doctor: doctorNameFor(user.patientId) }, { headers: noStore });
  }
  const notes = user.doctorId ? await notesForDoctor(user.doctorId) : [];
  return Response.json({ notes }, { headers: noStore });
}

function doctorNameFor(patientId?: string) {
  const p = patients.find((x) => x.id === patientId);
  return p ? doctorName(p.providerId) : "";
}

export async function POST(req: Request) {
  const user = await sessionUser();
  if (!user) return bad("Not signed in", 401);
  if (!isJson(req)) return bad("Expected JSON", 415);
  let body: { action?: unknown; ids?: unknown; id?: unknown; reply?: unknown };
  try {
    body = await req.json();
  } catch {
    return bad("Invalid JSON");
  }

  if (user.role === "patient") {
    if (!user.patientId) return bad("No record found", 404);
    if (body.action === "send") {
      const ids =
        body.ids === "all"
          ? "all"
          : Array.isArray(body.ids) && body.ids.every((x) => typeof x === "string") && body.ids.length <= 50
            ? (body.ids as string[])
            : null;
      if (!ids) return bad("ids must be \"all\" or a list of note ids");
      const sent = await sendNotes(user.patientId, ids);
      if (sent.length === 0) return Response.json({ sent: [], emailStatus: "Nothing to send" }, { headers: noStore });
      const patient = patients.find((p) => p.id === user.patientId)!;
      const mail = await emailDoctor(patient.providerId, sent);
      await setEmailStatus(
        sent.map((n) => n.id),
        mail.detail,
      );
      return Response.json(
        { sent: sent.map((n) => ({ ...n, emailStatus: mail.detail })), emailStatus: mail.detail },
        { headers: noStore },
      );
    }
    if (body.action === "delete" && typeof body.id === "string") {
      const ok = await deleteUnsent(user.patientId, body.id);
      return ok ? Response.json({ ok: true }, { headers: noStore }) : bad("Note not found or already sent", 404);
    }
    return bad("Unknown action");
  }

  // Doctor
  if (!user.doctorId) return bad("No doctor record", 404);
  if (typeof body.id !== "string") return bad("id is required");
  if (body.action === "reviewed") {
    const n = await doctorUpdate(user.doctorId, body.id, { status: "reviewed" });
    return n ? Response.json({ note: n }, { headers: noStore }) : bad("Note not found", 404);
  }
  if (body.action === "reply") {
    const reply = typeof body.reply === "string" ? body.reply.trim() : "";
    if (!reply || reply.length > 2000) return bad("Reply must be 1 to 2000 characters");
    const n = await doctorUpdate(user.doctorId, body.id, { status: "answered", reply });
    return n ? Response.json({ note: n }, { headers: noStore }) : bad("Note not found", 404);
  }
  return bad("Unknown action");
}
