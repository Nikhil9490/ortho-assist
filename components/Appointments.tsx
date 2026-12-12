"use client";

import { useMemo, useState } from "react";
import type { Patient } from "@/lib/types";
import { doctors, doctorName } from "@/lib/data/clinic";
import { guidance } from "@/lib/data/guidance";
import { useApp } from "@/lib/store";
import { Alert, Card, btn, field } from "./ui";

const TIMES = ["09:00", "10:30", "14:00", "15:30"];

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function nextWeekdays(n: number): string[] {
  const out: string[] = [];
  const d = new Date();
  while (out.length < n) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) out.push(ymd(d));
  }
  return out;
}

// Deterministic fake "already taken" slots so the demo looks realistic.
function takenByClinic(key: string): boolean {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 7;
  return h === 0;
}

export default function Appointments({
  patient,
  role,
}: {
  patient: Patient;
  role: "doctor" | "patient";
}) {
  const { bookings, book } = useApp();
  const [doctorId, setDoctorId] = useState(patient.providerId);
  const [reason, setReason] = useState(`Review imaging and plan for ${patient.complaint.toLowerCase()}`);
  const days = useMemo(() => nextWeekdays(5), []);
  const urgent = !!guidance[patient.conditionId].urgent;
  const mine = bookings.filter((b) => b.patientId === patient.id);
  // Patients book only with their own doctor.
  const choices = role === "patient" ? doctors.filter((d) => d.id === patient.providerId) : doctors;

  const isTaken = (slot: string) =>
    takenByClinic(`${doctorId}${slot}`) ||
    bookings.some((b) => b.doctorId === doctorId && b.slot === slot);

  return (
    <div className="space-y-4">
      {urgent && (
        <Alert
          kind="danger"
          title={
            role === "patient"
              ? "Do not wait for a routine appointment"
              : "Do not book a routine slot for this patient"
          }
        >
          {role === "patient"
            ? "Your record shows a warning sign that needs urgent evaluation. Go to the emergency department or call your local emergency number now."
            : "A red-flag finding is documented. Direct the patient to emergency care today."}
        </Alert>
      )}
      <Card title="Book an appointment (demo calendar)">
        <div className="mb-3 grid gap-3 md:grid-cols-2">
          <label className="text-sm text-slate-700">
            Doctor
            <select className={field} value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              {choices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}: {d.focus}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-700">
            Reason for visit
            <input className={field} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
        </div>
        <div className="space-y-2">
          {days.map((day) => (
            <div key={day} className="flex flex-wrap items-center gap-2">
              <span className="w-24 text-sm text-slate-600">{day}</span>
              {TIMES.map((t) => {
                const slot = `${day} ${t}`;
                const taken = isTaken(slot);
                return (
                  <button
                    key={slot}
                    disabled={taken}
                    className={btn}
                    onClick={() => book({ patientId: patient.id, doctorId, slot, reason })}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Greyed slots are taken. Bookings are stored in this browser only. No real calendar is
          connected yet.
        </p>
      </Card>
      <Card title={`Booked for ${patient.name} (${mine.length})`}>
        {mine.length === 0 ? (
          <p className="text-sm text-slate-600">No appointments booked yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {mine.map((b) => (
              <li key={b.id} className="rounded bg-slate-50 p-2">
                <b>{b.slot}</b> with {doctorName(b.doctorId)}
                <span className="text-slate-600"> · {b.reason}</span>
                {b.bookedBy && <span className="text-xs text-slate-500"> · booked by {b.bookedBy}</span>}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
