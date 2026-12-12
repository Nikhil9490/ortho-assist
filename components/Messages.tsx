"use client";

import { useState } from "react";
import type { Patient } from "@/lib/types";
import { doctors, doctorName, outsideRecipients } from "@/lib/data/clinic";
import { useApp } from "@/lib/store";
import { Alert, Card, btn, field } from "./ui";

export default function Messages({
  patient,
  role,
}: {
  patient: Patient;
  role: "doctor" | "patient";
}) {
  const { draft, setDraft, sendMessage, messages } = useApp();
  // Patients can message only their own doctor. Staff can also reach PT and radiology.
  const recipients =
    role === "patient"
      ? [doctorName(patient.providerId)]
      : [...doctors.map((d) => d.name), ...outsideRecipients.map((r) => r.name)];

  const [to, setTo] = useState(draft?.to ?? recipients[0]);
  const [subject, setSubject] = useState(draft?.subject ?? "");
  const [body, setBody] = useState(draft?.body ?? "");
  const [reviewed, setReviewed] = useState(false);

  const mine = messages.filter((m) => m.patientId === patient.id);
  const ready = reviewed && subject.trim() && body.trim();

  function send() {
    sendMessage({ patientId: patient.id, to, subject, body });
    setSubject("");
    setBody("");
    setReviewed(false);
    setDraft(null);
  }

  return (
    <div className="space-y-4">
      <Alert kind="info" title="Demo outbox: nothing leaves this app">
        Messages are queued locally. Real email or secure messaging is a later step, and it must
        use a HIPAA-compliant channel.
      </Alert>
      <Card title="Compose message">
        <div className="space-y-3">
          <label className="block text-sm text-slate-700">
            To
            <select className={field} value={to} onChange={(e) => setTo(e.target.value)}>
              {recipients.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm text-slate-700">
            Subject
            <input className={field} value={subject} onChange={(e) => setSubject(e.target.value)} />
          </label>
          <label className="block text-sm text-slate-700">
            Message
            <textarea className={`${field} h-40`} value={body} onChange={(e) => setBody(e.target.value)} />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} />
              I reviewed this message
            </label>
            <button className={btn} disabled={!ready} onClick={send}>
              Queue message
            </button>
          </div>
        </div>
      </Card>
      <Card title={`Outbox for ${patient.name} (${mine.length})`}>
        {mine.length === 0 ? (
          <p className="text-sm text-slate-600">No messages queued.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {mine.map((m) => (
              <li key={m.id} className="rounded bg-slate-50 p-2">
                <p className="font-medium text-slate-800">{m.subject}</p>
                <p className="text-xs text-slate-500">
                  {m.from ? `From ${m.from} · ` : ""}To {m.to} · {m.sentAt} · queued (demo)
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
