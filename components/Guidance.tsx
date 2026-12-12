"use client";

import type { Patient } from "@/lib/types";
import { guidance } from "@/lib/data/guidance";
import { Alert, Card } from "./ui";

function List({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}

export default function Guidance({ patient }: { patient: Patient }) {
  const g = guidance[patient.conditionId];
  const urgent = !!g.urgent;

  return (
    <div className="space-y-4">
      <Alert kind="warn" title="Draft content pending clinician review">
        This text is curated, not model-generated, and has not yet been approved by a clinician. It
        is general information and does not replace advice from the treating doctor.
      </Alert>
      {urgent && (
        <Alert kind="danger" title="Go to the emergency department now">
          Do not wait for a routine appointment or insurance approval.
        </Alert>
      )}
      <Card title={g.title}>
        <p className="text-sm text-slate-700">{g.summary}</p>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Precautions">
          <List items={g.precautions} />
        </Card>
        <Card title="What to do">
          <List items={g.doList} />
        </Card>
        <Card title="What to avoid">
          <List items={g.avoid} />
        </Card>
        <Card title="Eating and drinking">
          <List items={g.diet} />
        </Card>
        <Card title="Get urgent help if">
          <List items={g.seekUrgentCare} />
        </Card>
        <Card title="Questions to ask your doctor">
          <List items={g.questionsForDoctor} />
        </Card>
      </div>
    </div>
  );
}
