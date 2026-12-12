import { patients } from "../lib/data/patients";
import { policyFor } from "../lib/data/policies";
import { expected } from "../lib/data/expected";
import { evaluatePolicy } from "../lib/rules";

let checks = 0;
let failures = 0;

function check(label: string, got: unknown, want: unknown) {
  checks++;
  const ok = got === want;
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}  (got ${String(got)}, want ${String(want)})`);
}

for (const p of patients) {
  const exp = expected[p.id];
  const res = evaluatePolicy(policyFor(p.requestedServiceId), p);
  console.log(`\n== ${p.name} (${p.id}) - ${res.policy.service}`);

  for (const r of res.required) {
    check(`${p.id} required ${r.criterion.id}`, r.status, exp.required[r.criterion.id]);
  }
  for (const pw of res.pathways) {
    check(`${p.id} pathway ${pw.pathway.id}`, pw.status, exp.pathways[pw.pathway.id]);
  }
  check(`${p.id} ready`, res.ready, exp.ready);
  check(`${p.id} urgent flag`, res.urgentFlag !== null, exp.urgent);
  check(`${p.id} unverified facts`, res.unverifiedCount, exp.unverified);
}

console.log(`\n${checks - failures}/${checks} checks passed`);
if (failures) process.exit(1);
