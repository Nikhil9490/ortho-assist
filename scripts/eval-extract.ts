// Runs Groq extraction on all patients and scores it against the hand-labeled test set.
//   npm run eval:extract              (uses the cache, so re-runs are free)
//   npm run eval:extract -- --fresh   (calls the model again; the free tier allows ~100 requests/day)
//   npm run eval:extract -- --write   (also writes EVAL.md)
import { writeFileSync } from "node:fs";
import { patients } from "../lib/data/patients";
import { policyFor } from "../lib/data/policies";
import { expected } from "../lib/data/expected";
import { evaluatePolicy, verifyFact } from "../lib/rules";
import type { CriterionResult, Patient, PolicyResult, Status } from "../lib/types";

process.loadEnvFile(".env.local");

async function main() {
const { extractForPatient } = await import("../lib/server/extraction");
const fresh = process.argv.includes("--fresh");
const write = process.argv.includes("--write");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const all = (r: PolicyResult): CriterionResult[] => [...r.required, ...r.pathways.flatMap((p) => p.results)];
const lines: string[] = [];
const say = (s = "") => {
  console.log(s);
  lines.push(s);
};

let crit = 0, critOk = 0, falseMet = 0, missedGaps = 0, goldGaps = 0;
let levelChecks = 0, levelOk = 0;
let facts = 0, verified = 0, dropped = 0;
let falseReady = 0;
let model = "";
const failures: string[] = [];
const times: number[] = [];

for (const p of patients) {
  const gold = evaluatePolicy(policyFor(p.requestedServiceId), p); // fixture facts = hand-labeled gold
  const exp = expected[p.id];
  const t0 = Date.now();
  let ex;
  try {
    ex = await extractForPatient(p, { fresh });
  } catch (e) {
    say(`${p.id} ${p.name}: EXTRACTION FAILED (${e instanceof Error ? e.message : e})`);
    failures.push(`${p.id}: extraction failed`);
    continue;
  }
  if (!ex.cached) await sleep(4000); // stay under the 8,000 tokens/minute limit
  times.push(Date.now() - t0);
  model = ex.model;

  const withModelFacts: Patient = { ...p, facts: ex.facts };
  const got = evaluatePolicy(policyFor(p.requestedServiceId), withModelFacts);

  facts += ex.facts.length;
  verified += ex.facts.filter((f) => verifyFact(f, p.docs)).length;
  dropped += ex.dropped.length;

  const goldRows = all(gold);
  const gotRows = all(got);
  goldRows.forEach((g, i) => {
    const r = gotRows[i];
    crit++;
    if (r.status === g.status) critOk++;
    else failures.push(`${p.id} ${g.criterion.id}: model ${r.status}, chart ${g.status}`);
    if (r.status === "met" && g.status !== "met") falseMet++;
  });
  for (const g of gold.gaps) {
    goldGaps++;
    if (!got.gaps.some((x) => x.criterion.id === g.criterion.id)) missedGaps++;
  }

  const lvl = (label: string, a: Status | boolean, b: Status | boolean) => {
    levelChecks++;
    if (a === b) levelOk++;
    else failures.push(`${p.id} ${label}: model ${String(a)}, expected ${String(b)}`);
  };
  got.required.forEach((r) => lvl(`required ${r.criterion.id}`, r.status, exp.required[r.criterion.id]));
  got.pathways.forEach((pw) => lvl(`pathway ${pw.pathway.id}`, pw.status, exp.pathways[pw.pathway.id]));
  lvl("ready", got.ready, exp.ready);
  lvl("urgent", got.urgentFlag !== null, exp.urgent);
  if (got.ready && !exp.ready) falseReady++;

  say(
    `${p.id.padEnd(4)} ${p.name.padEnd(18)} facts ${String(ex.facts.length).padStart(2)}  dropped ${ex.dropped.length}  ` +
      `ready ${got.ready ? "Y" : "N"} (want ${exp.ready ? "Y" : "N"})  urgent ${got.urgentFlag ? "Y" : "N"} (want ${exp.urgent ? "Y" : "N"})  ${ex.cached ? "cached" : "live"}`,
  );
}

const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "n/a");
say();
say(`Model: ${model}`);
say(`Criterion accuracy (vs chart-labeled criteria): ${critOk}/${crit} = ${pct(critOk, crit)}`);
say(`Hand-labeled level checks (required, pathways, ready, urgent): ${levelOk}/${levelChecks} = ${pct(levelOk, levelChecks)}`);
say(`False "met" criteria: ${falseMet}  (target 0)`);
say(`False "ready" packets: ${falseReady}  (target 0)`);
say(`Citation validity: ${verified}/${facts} = ${pct(verified, facts)}   (facts dropped by validation: ${dropped})`);
say(`Gap recall: ${goldGaps - missedGaps}/${goldGaps} = ${pct(goldGaps - missedGaps, goldGaps)}`);
const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
say(`Mean time per patient (incl. pacing on live calls): ${avg} ms`);
if (failures.length) {
  say("\nMismatches:");
  failures.forEach((f) => say(`  - ${f}`));
}

if (write) {
  const body =
    `# Extraction evaluation\n\nRun: ${new Date().toISOString()}\n\n` +
    "Synthetic test set: 15 patients. Gold = fixture facts verified against the chart text. " +
    "Note p2 contains a deliberately fabricated citation in the fixture; the model does not reproduce it, " +
    "so p2 is judged on criterion statuses only.\n\n```\n" +
    lines.join("\n") +
    "\n```\n";
  writeFileSync("EVAL.md", body);
  console.log("\nWrote EVAL.md");
}
// A false "met" or false "ready" is the failure that matters most.
if (falseMet || falseReady) process.exit(1);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
