import nodemailer from "nodemailer";
import type { QuestionNote } from "../chat";
import { doctorName } from "../data/clinic";
import { updateJson } from "./jsonfile";

// Emails the doctor when a patient sends questions. Doctor addresses live here on the server only
// (never in the browser bundle) and are never taken from user input.
//
// Without SMTP_* settings, nothing leaves the machine: the message is written to .data/outbox.json
// and the note shows "demo outbox". Set these in .env.local to send for real:
//   SMTP_HOST, SMTP_PORT (465 = TLS, 587 = STARTTLS), SMTP_USER, SMTP_PASS, MAIL_FROM
//   DOCTOR_EMAIL_RAMAN / DOCTOR_EMAIL_WEISS / DOCTOR_EMAIL_KHAN, PORTAL_URL
//
// Email is not a secure channel. Before any real use, send a notification only (no question text)
// or use a HIPAA-compliant messaging service.

const DEMO_ADDRESS: Record<string, string> = {
  raman: "dr.raman@ortho-demo.example",
  weiss: "dr.weiss@ortho-demo.example",
  khan: "dr.khan@ortho-demo.example",
};

const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

export function doctorAddress(doctorId: string): string {
  return process.env[`DOCTOR_EMAIL_${doctorId.toUpperCase()}`] || DEMO_ADDRESS[doctorId] || "";
}

export function smtpConfigured(): boolean {
  return !!(process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.MAIL_FROM);
}

export interface MailResult {
  status: "sent" | "demo-outbox" | "failed";
  detail: string;
}

export function composeDoctorEmail(doctorId: string, notes: QuestionNote[]) {
  const urgent = notes.some((n) => n.urgency === "urgent");
  const patient = oneLine(notes[0].patientName);
  const portal = process.env.PORTAL_URL || "http://localhost:3000";
  const subject = `${urgent ? "URGENT: " : ""}${notes.length} patient question${notes.length > 1 ? "s" : ""} from ${patient}`;
  const body = [
    `${doctorName(doctorId)},`,
    ``,
    `${patient} sent ${notes.length} question${notes.length > 1 ? "s" : ""} through the patient portal assistant.`,
    ``,
    ...notes.flatMap((n, i) => [
      `${i + 1}. [${n.urgency.toUpperCase()}] ${n.text}`,
      n.aiAnswer ? `   AI suggestion given to the patient (not reviewed by a clinician): ${n.aiAnswer}` : `   (No AI answer was given.)`,
      ``,
    ]),
    `Review and reply in the doctor portal: ${portal}`,
    ``,
    `This is an automated message. The AI suggestions above are not medical advice. Synthetic demo data.`,
  ].join("\n");
  return { subject, body };
}

export async function emailDoctor(doctorId: string, notes: QuestionNote[]): Promise<MailResult> {
  const to = doctorAddress(doctorId);
  if (!to || notes.length === 0) return { status: "failed", detail: "no recipient" };
  const { subject, body } = composeDoctorEmail(doctorId, notes);

  if (!smtpConfigured()) {
    await updateJson<unknown[], null>("outbox.json", [], (box) => ({
      next: [...box, { at: new Date().toISOString(), to, subject, body }].slice(-200),
      result: null,
    }));
    return { status: "demo-outbox", detail: `Saved to demo outbox (SMTP not configured) for ${to}` };
  }

  try {
    const port = Number(process.env.SMTP_PORT);
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
    await transport.sendMail({ from: process.env.MAIL_FROM, to, subject, text: body });
    return { status: "sent", detail: `Emailed ${to}` };
  } catch {
    // Do not surface server details to the browser; the note stays visible in the doctor portal.
    return { status: "failed", detail: "Email could not be sent; the doctor can still see it in the portal" };
  }
}
