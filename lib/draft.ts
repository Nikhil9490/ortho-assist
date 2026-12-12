import type { CriterionResult, Patient, PolicyResult } from "./types";
import { doctorName } from "./data/clinic";

function cite(patient: Patient, r: CriterionResult): string {
  const f = r.facts[0];
  const doc = patient.docs.find((d) => d.id === f?.docId);
  return f && doc ? ` [${doc.title}, ${doc.date}, p.${f.page}]` : "";
}

function sentence(patient: Patient, r: CriterionResult): string {
  const f = r.facts[0];
  const text = r.criterion.phrase.replace("{value}", String(f?.value ?? ""));
  return `- ${text}${cite(patient, r)}`;
}

/** Builds a draft letter from verified, cited facts only. No free-text model output. */
export function buildLetter(patient: Patient, res: PolicyResult): string {
  const { policy } = res;
  const met = [...res.required, ...res.bestPathway.results].filter(
    (r) => r.status === "met",
  );
  const open = res.gaps;

  const lines = [
    `Date: ${patient.requestDate}`,
    `To: Utilization Review, ${patient.payer}`,
    `Re: Prior authorization request: ${policy.service} (CPT ${policy.cpt})`,
    `Patient: ${patient.name}, ${patient.age}-year-old ${patient.sex === "F" ? "female" : "male"}; Plan ID ${patient.planId}`,
    `Requesting provider: ${doctorName(patient.providerId)}`,
    ``,
    `We request authorization for ${policy.service}.`,
    ``,
    `Clinical summary (each statement cites the chart):`,
    ...(met.length ? met.map((r) => sentence(patient, r)) : ["- (no verified supporting evidence found)"]),
  ];

  if (open.length) {
    lines.push(
      ``,
      `OPEN ITEMS: resolve before submission:`,
      ...open.map((r) => `- ${r.status === "partial" ? "PARTIAL" : "MISSING"}: ${r.criterion.label}`),
    );
  }

  lines.push(
    ``,
    `Sincerely,`,
    `${doctorName(patient.providerId)}`,
    ``,
    `DRAFT prepared for staff review. Not submitted. Not a clinical decision.`,
  );
  return lines.join("\n");
}

export function gapMessage(patient: Patient, r: CriterionResult): { subject: string; body: string } {
  const service = patient.requestedServiceId === "knee-mri" ? "knee MRI" : "lumbar spine MRI";
  return {
    subject: `Records needed for ${patient.name} (${service} authorization)`,
    body:
      `Hello,\n\nWe are preparing a prior authorization for ${patient.name} (DOB on file, Plan ID ${patient.planId}) ` +
      `for ${service}. The payer requires: "${r.criterion.label}".\n\n` +
      `${r.criterion.action.text}\n\nThank you,\nOrthopedics front desk`,
  };
}
