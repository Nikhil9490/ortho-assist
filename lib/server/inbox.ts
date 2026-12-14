import { randomUUID } from "node:crypto";
import type { Patient } from "../types";
import type { NoteStatus, QuestionNote, Urgency } from "../chat";
import { normalizeQuestion } from "../chat";
import { readJson, updateJson } from "./jsonfile";

// Server-side store for patient questions, so a doctor on another browser or device sees what a
// patient sent. Every function takes the owner (patient id or doctor id) from the SIGNED SESSION,
// never from request data, and filters by it.

const FILE = "questions.json";
const stamp = () => new Date().toISOString().replace("T", " ").slice(0, 19);

export interface NewNote {
  text: string;
  urgency: Urgency;
  aiAnswer: string;
  origin: QuestionNote["origin"];
}

/** Notes this patient has made (all statuses). */
export async function notesForPatient(patientId: string): Promise<QuestionNote[]> {
  const all = await readJson<QuestionNote[]>(FILE, []);
  return all.filter((n) => n.patientId === patientId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Only notes the patient has SENT. Unsent notes are private to the patient. */
export async function notesForDoctor(doctorId: string): Promise<QuestionNote[]> {
  const all = await readJson<QuestionNote[]>(FILE, []);
  return all
    .filter((n) => n.doctorId === doctorId && n.status !== "noted")
    .sort(
      (a, b) =>
        Number(b.urgency === "urgent") - Number(a.urgency === "urgent") ||
        (b.sentAt ?? b.createdAt).localeCompare(a.sentAt ?? a.createdAt),
    );
}

/** Adds notes, skipping a question this patient already noted and has not yet had answered. */
export function addNotes(patient: Patient, items: NewNote[], autoSend: (n: NewNote) => boolean) {
  return updateJson<QuestionNote[], QuestionNote[]>(FILE, [], (all) => {
    const created: QuestionNote[] = [];
    const seen = new Set(
      all.filter((n) => n.patientId === patient.id && n.status === "noted").map((n) => normalizeQuestion(n.text)),
    );
    for (const it of items) {
      const key = normalizeQuestion(it.text);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const send = autoSend(it);
      created.push({
        id: randomUUID(),
        patientId: patient.id,
        patientName: patient.name,
        doctorId: patient.providerId,
        text: it.text,
        urgency: it.urgency,
        aiAnswer: it.aiAnswer,
        origin: it.origin,
        status: send ? "sent" : "noted",
        createdAt: stamp(),
        sentAt: send ? stamp() : undefined,
      });
    }
    return { next: [...all, ...created].slice(-5000), result: created };
  });
}

/** Patient sends some (or all) of their own unsent notes to their doctor. Returns what was sent. */
export function sendNotes(patientId: string, ids: string[] | "all") {
  return updateJson<QuestionNote[], QuestionNote[]>(FILE, [], (all) => {
    const sent: QuestionNote[] = [];
    const next = all.map((n) => {
      if (n.patientId !== patientId || n.status !== "noted") return n;
      if (ids !== "all" && !ids.includes(n.id)) return n;
      const u: QuestionNote = { ...n, status: "sent", sentAt: stamp() };
      sent.push(u);
      return u;
    });
    return { next, result: sent };
  });
}

export function setEmailStatus(ids: string[], emailStatus: string) {
  return updateJson<QuestionNote[], null>(FILE, [], (all) => ({
    next: all.map((n) => (ids.includes(n.id) ? { ...n, emailStatus } : n)),
    result: null,
  }));
}

/** A doctor can act only on notes addressed to them that the patient has sent. */
export function doctorUpdate(
  doctorId: string,
  id: string,
  change: { status: Extract<NoteStatus, "reviewed" | "answered">; reply?: string },
) {
  return updateJson<QuestionNote[], QuestionNote | null>(FILE, [], (all) => {
    let out: QuestionNote | null = null;
    const next = all.map((n) => {
      if (n.id !== id || n.doctorId !== doctorId || n.status === "noted") return n;
      out = {
        ...n,
        status: change.status,
        ...(change.status === "answered" && change.reply
          ? { doctorReply: change.reply, repliedAt: stamp() }
          : {}),
      };
      return out;
    });
    return { next, result: out };
  });
}

/** A patient may remove a note they have not sent yet. */
export function deleteUnsent(patientId: string, id: string) {
  return updateJson<QuestionNote[], boolean>(FILE, [], (all) => {
    const keep = all.filter((n) => !(n.id === id && n.patientId === patientId && n.status === "noted"));
    return { next: keep, result: keep.length !== all.length };
  });
}
