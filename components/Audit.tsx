"use client";

import { useApp } from "@/lib/store";
import { Card } from "./ui";

export default function Audit() {
  const { audit } = useApp();
  return (
    <Card title={`Audit log (${audit.length})`}>
      {audit.length === 0 ? (
        <p className="text-sm text-slate-600">
          Nothing yet. Approvals, exports, bookings, and messages are recorded here.
        </p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-slate-500">
            <tr>
              <th className="py-1">Time</th>
              <th>Who</th>
              <th>Action</th>
              <th>Detail</th>
            </tr>
          </thead>
          <tbody>
            {audit.map((a, i) => (
              <tr key={i} className="border-t border-slate-100 align-top">
                <td className="py-1 pr-3 font-mono text-xs text-slate-500">{a.at}</td>
                <td className="pr-3">{a.actor ?? "unknown"}</td>
                <td className="pr-3 font-medium">{a.action}</td>
                <td className="text-slate-700">{a.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
