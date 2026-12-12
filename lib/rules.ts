import type {
  Criterion,
  CriterionResult,
  Doc,
  Fact,
  Patient,
  PathwayResult,
  Policy,
  PolicyResult,
  Status,
} from "./types";

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();

/** A fact is trusted only if its quote appears verbatim on the cited page. */
export function verifyFact(fact: Fact, docs: Doc[]): boolean {
  const page = docs.find((d) => d.id === fact.docId)?.pages[fact.page - 1];
  return !!page && norm(page).includes(norm(fact.quote));
}

function daysBetween(fromIso: string, toIso: string): number {
  const ms = Date.parse(toIso + "T00:00:00Z") - Date.parse(fromIso + "T00:00:00Z");
  return Math.round(ms / 86_400_000);
}

function satisfies(c: Criterion, f: Fact, requestDate: string): boolean {
  switch (c.op) {
    case "exists":
      return true;
    case "true":
      return f.value === true;
    case "gte":
      return typeof f.value === "number" && f.value >= (c.value ?? 0);
    case "withinDays": {
      if (typeof f.value !== "string") return false;
      const age = daysBetween(f.value, requestDate);
      return age >= 0 && age <= (c.value ?? 0);
    }
  }
}

export function evaluateCriterion(
  c: Criterion,
  verified: Fact[],
  unverifiedAll: Fact[],
  requestDate: string,
): CriterionResult {
  const candidates = verified.filter((f) => f.key === c.fact);
  const unverified = unverifiedAll.filter((f) => f.key === c.fact);
  const good = candidates.filter((f) => satisfies(c, f, requestDate));
  let status: Status = "missing";
  if (good.length) status = "met";
  else if (candidates.length) status = "partial";
  return {
    criterion: c,
    status,
    facts: good.length ? good : candidates,
    unverified,
  };
}

function pathwayStatus(results: CriterionResult[]): Status {
  if (results.every((r) => r.status === "met")) return "met";
  if (results.some((r) => r.status !== "missing")) return "partial";
  return "missing";
}

function score(p: PathwayResult): number {
  return p.results.reduce(
    (n, r) => n + (r.status === "met" ? 2 : r.status === "partial" ? 1 : 0),
    0,
  );
}

export function evaluatePolicy(policy: Policy, patient: Patient): PolicyResult {
  const verified: Fact[] = [];
  const unverified: Fact[] = [];
  for (const f of patient.facts) {
    (verifyFact(f, patient.docs) ? verified : unverified).push(f);
  }

  const ev = (c: Criterion) =>
    evaluateCriterion(c, verified, unverified, patient.requestDate);

  const required = policy.required.map(ev);
  const pathways: PathwayResult[] = policy.pathways.map((pathway) => {
    const results = pathway.criteria.map(ev);
    return { pathway, results, status: pathwayStatus(results) };
  });

  const bestPathway =
    pathways.find((p) => p.status === "met") ??
    [...pathways].sort((a, b) => score(b) - score(a))[0];

  const requiredOk = required.every((r) => r.status === "met");
  const ready = requiredOk && pathways.some((p) => p.status === "met");
  const gaps = [
    ...required.filter((r) => r.status !== "met"),
    ...bestPathway.results.filter((r) => r.status !== "met"),
  ];
  const urgentFlag = verified.find((f) => f.key === "red_flag") ?? null;

  return {
    policy,
    required,
    pathways,
    bestPathway,
    ready,
    gaps,
    urgentFlag,
    unverifiedCount: unverified.length,
  };
}
