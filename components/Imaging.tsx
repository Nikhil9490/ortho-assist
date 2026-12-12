"use client";

import type { Patient } from "@/lib/types";
import { useApp } from "@/lib/store";
import { Alert, Card, btnGhost } from "./ui";

export default function Imaging({
  patient,
  role = "doctor",
}: {
  patient: Patient;
  role?: "doctor" | "patient";
}) {
  const { setDraft, setTab } = useApp();

  function requestXray() {
    setDraft({
      to: "Radiology (imaging records)",
      subject: `X-ray order or records for ${patient.name}`,
      body: `Hello,\n\nPlease send any existing X-ray report for ${patient.name} (Plan ID ${patient.planId}), or advise how to schedule a new study ordered by the provider.\n\nThank you,\nOrthopedics front desk`,
    });
    setTab("messages");
  }

  return (
    <div className="space-y-4">
      <Alert kind="info" title="This tool does not interpret images">
        It lists studies and shows the radiologist&apos;s written report. Reading X-rays and MRIs is
        the radiologist&apos;s and orthopedist&apos;s job.
      </Alert>
      <Card
        title="Imaging on file"
        right={
          role === "doctor" ? (
            <button className={btnGhost} onClick={requestXray}>
              Request X-ray / records
            </button>
          ) : undefined
        }
      >
        {patient.imaging.length === 0 ? (
          <p className="text-sm text-slate-600">No imaging on file for this patient.</p>
        ) : (
          <ul className="space-y-3">
            {patient.imaging.map((s) => (
              <li key={s.id} className="flex gap-3 text-sm">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded bg-slate-800 text-center text-[10px] text-slate-300">
                  image viewer
                  <br />
                  (Day 3)
                </div>
                <div>
                  <p className="font-medium text-slate-800">
                    {s.modality}: {s.bodyPart} · {s.date}
                  </p>
                  <p className="text-slate-600">Radiologist impression: {s.impression}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
