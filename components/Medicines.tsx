"use client";

import type { Patient } from "@/lib/types";
import { Alert, Card } from "./ui";

export default function Medicines({ patient }: { patient: Patient }) {
  const nsaids = patient.meds.filter((m) => m.drugClass === "NSAID");

  return (
    <div className="space-y-4">
      {nsaids.length > 1 && (
        <Alert kind="warn" title="More than one anti-inflammatory (NSAID) on the list">
          {nsaids.map((m) => m.name).join(" + ")}. Taking two NSAIDs together can raise the risk of
          stomach bleeding and kidney problems. Flag for clinician review. This is a screening
          reminder, not advice to stop or change any medicine.
        </Alert>
      )}
      <Card title="Medication list (from chart and patient report)">
        {patient.meds.length === 0 ? (
          <p className="text-sm text-slate-600">No medicines recorded.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="py-1">Medicine</th>
                <th>Dose as recorded</th>
                <th>Source</th>
                <th>Purpose</th>
              </tr>
            </thead>
            <tbody>
              {patient.meds.map((m) => (
                <tr key={m.name} className="border-t border-slate-100">
                  <td className="py-2 font-medium text-slate-800">{m.name}</td>
                  <td>{m.dose}</td>
                  <td>{m.source}</td>
                  <td>{m.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="mt-3 text-xs text-slate-500">
          Doses are copied from the record. The tool gives no dosing advice. Confirm every medicine
          with the treating clinician or pharmacist.
        </p>
      </Card>
    </div>
  );
}
