"use client";

import { useState } from "react";
import { redFlags, whileWaiting } from "@/lib/data/emergency";
import { Alert, Card } from "./ui";

export default function Emergency() {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const groups = [...new Set(redFlags.map((r) => r.group))];
  const any = checked.size > 0;

  function toggle(id: string) {
    setChecked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  return (
    <div className="space-y-4">
      <Alert kind="warn" title="Draft content pending clinician review">
        This screening is a fixed checklist, not a model. If you think it is an emergency, do not use
        this tool: call your local emergency number.
      </Alert>

      {any ? (
        <Alert kind="danger" title="Call your local emergency number or go to the nearest emergency department now">
          <p>
            {checked.size} warning sign{checked.size > 1 ? "s" : ""} selected. Do not wait for an
            appointment or approval.
          </p>
          <p className="mt-2 font-medium">While waiting:</p>
          <ul className="list-disc pl-5">
            {whileWaiting.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Alert>
      ) : (
        <Alert kind="ok" title="No warning signs selected">
          Tick anything that applies. If you are worried, seek care regardless of this checklist.
        </Alert>
      )}

      {groups.map((g) => (
        <Card key={g} title={g}>
          <ul className="space-y-2">
            {redFlags
              .filter((r) => r.group === g)
              .map((r) => (
                <li key={r.id}>
                  <label className="flex items-start gap-2 text-sm text-slate-800">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={checked.has(r.id)}
                      onChange={() => toggle(r.id)}
                    />
                    {r.label}
                  </label>
                </li>
              ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
