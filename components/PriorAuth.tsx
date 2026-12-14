"use client";

import { useMemo, useState } from "react";
import type { CriterionResult, Fact, Patient } from "@/lib/types";
import { evaluatePolicy } from "@/lib/rules";
import { policyFor } from "@/lib/data/policies";
import { recipientName } from "@/lib/data/clinic";
import { buildLetter, gapMessage } from "@/lib/draft";
import { useApp } from "@/lib/store";
import { Alert, Card, StatusChip, btn, btnGhost } from "./ui";

interface Source {
  fact: Fact;
  verified: boolean;
}

interface Extraction {
  facts: Fact[];
  dropped: number;
  cached: boolean;
  model: string;
}

export default function PriorAuth({ patient: base }: { patient: Patient }) {
  const { log, setDraft, setTab } = useApp();
  // null = showing the built-in fixture facts. After "Run AI extraction", the model’s facts replace them.
  const [extraction, setExtraction] = useState<Extraction | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const patient = useMemo<Patient>(
    () => (extraction ? { ...base, facts: extraction.facts } : base),
    [base, extraction],
  );
  const res = useMemo(
    () => evaluatePolicy(policyFor(patient.requestedServiceId), patient),
    [patient],
  );
  const [source, setSource] = useState<Source | null>(null);
  const [letter, setLetter] = useState(() => buildLetter(patient, res));
  const [approved, setApproved] = useState(false);

  const incomplete = res.gaps.length > 0 || !res.ready;

  async function runExtraction(fresh: boolean) {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: base.id, fresh }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error ?? "Extraction failed");
      const next: Extraction = {
        facts: data.facts,
        dropped: data.dropped,
        cached: data.cached,
        model: data.model,
      };
      const withFacts = { ...base, facts: next.facts };
      setExtraction(next);
      setLetter(buildLetter(withFacts, evaluatePolicy(policyFor(base.requestedServiceId), withFacts)));
      setApproved(false);
      setSource(null);
      log("extraction.run", `${base.name}: ${next.facts.length} facts by ${next.model}${next.cached ? " (cached)" : ""}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Extraction failed");
    } finally {
      setBusy(false);
    }
  }

  function openSource(fact: Fact, verified: boolean) {
    setSource({ fact, verified });
  }

  function draftGap(r: CriterionResult) {
    const m = gapMessage(patient, r);
    setDraft({
      to: recipientName(r.criterion.action.to, patient.providerId),
      subject: m.subject,
      body: m.body,
    });
    setTab("messages");
  }

  function exportPacket() {
    const blob = new Blob([letter], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `packet-${patient.id}-${res.policy.cpt}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    log(
      "packet.exported",
      `${patient.name} ${res.policy.cpt} (${incomplete ? "incomplete draft" : "complete"}), approved by staff`,
    );
  }

  const sourceDoc = source && patient.docs.find((d) => d.id === source.fact.docId);
  const sourceText = source && sourceDoc ? sourceDoc.pages[source.fact.page - 1] : "";
  const hit = source ? sourceText.toLowerCase().indexOf(source.fact.quote.toLowerCase()) : -1;

  return (
    <div className="space-y-4">
      {res.urgentFlag && (
        <Alert kind="danger" title="Urgent: red-flag finding documented in the chart">
          <p>
            {String(res.urgentFlag.value)}. This patient may need <b>same-day emergency evaluation</b>.
            Do not wait for prior authorization. Alert the provider now.
          </p>
        </Alert>
      )}

      <Card
        title={`${res.policy.service} (CPT ${res.policy.cpt})`}
        right={
          res.ready ? (
            <StatusChip status="met" />
          ) : (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
              gaps found
            </span>
          )
        }
      >
        <p className="text-sm text-slate-600">
          {res.policy.payerNote} Every fact is checked against its source quote before it counts, and
          the rules engine, not the AI, decides met / partial / missing.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button className={btn} disabled={busy} onClick={() => runExtraction(false)}>
            {busy ? "Extracting…" : extraction ? "Re-run AI extraction" : "Run AI extraction"}
          </button>
          {extraction && (
            <>
              <button className={btnGhost} disabled={busy} onClick={() => runExtraction(true)}>
                Force a fresh model call
              </button>
              <button
                className={btnGhost}
                disabled={busy}
                onClick={() => {
                  setExtraction(null);
                  setLetter(buildLetter(base, evaluatePolicy(policyFor(base.requestedServiceId), base)));
                  setApproved(false);
                  setSource(null);
                }}
              >
                Back to sample facts
              </button>
            </>
          )}
          <span className="text-xs text-slate-500">
            {extraction
              ? `AI extraction (${extraction.model})${extraction.cached ? ", saved result" : ""}: ${extraction.facts.length} facts, ${extraction.dropped} rejected by validation. AI suggestion: staff must still review the sources.`
              : "Showing hand-written sample facts."}
          </span>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-xs text-rose-700">
            {error}
          </p>
        )}
        {res.unverifiedCount > 0 && (
          <div className="mt-3">
            <Alert kind="warn" title={`${res.unverifiedCount} unverified citation excluded`}>
              A fact whose quote is not found in the cited document is never used. Review it below.
            </Alert>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Card title="Required for every request">
            <CriteriaList rows={res.required} onSource={openSource} />
          </Card>
          {res.pathways.map((pw) => (
            <Card
              key={pw.pathway.id}
              title={pw.pathway.label + (pw.pathway.id === res.bestPathway.pathway.id ? " (best match)" : "")}
              right={<StatusChip status={pw.status} />}
            >
              <CriteriaList rows={pw.results} onSource={openSource} />
            </Card>
          ))}
        </div>

        <div className="space-y-4">
          <Card title="Source viewer">
            {source && sourceDoc ? (
              <div className="text-sm">
                <p className="mb-2 text-xs text-slate-500">
                  {sourceDoc.title} · {sourceDoc.date} · page {source.fact.page}
                </p>
                {!source.verified && (
                  <p className="mb-2 rounded bg-amber-50 p-2 text-xs text-amber-900">
                    The quoted text was not found on this page, so the fact was rejected.
                  </p>
                )}
                <p className="whitespace-pre-wrap rounded bg-slate-50 p-3 leading-relaxed text-slate-800">
                  {hit >= 0 ? (
                    <>
                      {sourceText.slice(0, hit)}
                      <mark className="bg-yellow-200">
                        {sourceText.slice(hit, hit + source.fact.quote.length)}
                      </mark>
                      {sourceText.slice(hit + source.fact.quote.length)}
                    </>
                  ) : (
                    sourceText
                  )}
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Click an evidence quote to see it in the chart.</p>
            )}
          </Card>

          <Card title={`Gap report (${res.gaps.length})`}>
            {res.gaps.length === 0 ? (
              <p className="text-sm text-emerald-700">No gaps found for the best-matching pathway.</p>
            ) : (
              <ul className="space-y-3">
                {res.gaps.map((g) => (
                  <li key={g.criterion.id + g.criterion.label} className="text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-slate-800">{g.criterion.label}</p>
                        <p className="text-slate-600">{g.criterion.action.text}</p>
                      </div>
                      <button className={btnGhost} onClick={() => draftGap(g)}>
                        Draft message
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <Card title="Draft packet letter">
        <textarea
          aria-label="Draft packet letter"
          className="h-72 w-full rounded-lg border border-slate-300 p-3 font-mono text-xs leading-relaxed"
          value={letter}
          onChange={(e) => {
            setLetter(e.target.value);
            setApproved(false);
          }}
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            className={btnGhost}
            onClick={() => {
              setLetter(buildLetter(patient, res));
              setApproved(false);
            }}
          >
            Regenerate from facts
          </button>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={approved}
              onChange={(e) => {
                setApproved(e.target.checked);
                if (e.target.checked) log("packet.approved", `${patient.name} ${res.policy.cpt}`);
              }}
            />
            I reviewed this packet against the source records
          </label>
          <button className={btn} disabled={!approved} onClick={exportPacket}>
            {incomplete ? "Export incomplete draft" : "Export packet"}
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          The app never submits to the payer. Staff submit the exported packet themselves.
        </p>
      </Card>
    </div>
  );
}

function CriteriaList({
  rows,
  onSource,
}: {
  rows: CriterionResult[];
  onSource: (f: Fact, verified: boolean) => void;
}) {
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.criterion.id} className="text-sm">
          <div className="flex items-start justify-between gap-2">
            <p className="text-slate-800">{r.criterion.label}</p>
            <StatusChip status={r.status} />
          </div>
          {r.facts.map((f) => (
            <button
              key={f.id}
              onClick={() => onSource(f, true)}
              className="mt-1 block w-full rounded bg-slate-50 px-2 py-1 text-left text-xs text-slate-600 hover:bg-slate-100"
            >
              “{f.quote}”
            </button>
          ))}
          {r.unverified.map((f) => (
            <button
              key={f.id}
              onClick={() => onSource(f, false)}
              className="mt-1 block w-full rounded border border-amber-300 bg-amber-50 px-2 py-1 text-left text-xs text-amber-900"
            >
              Unverified, excluded: “{f.quote}”
            </button>
          ))}
        </li>
      ))}
    </ul>
  );
}
