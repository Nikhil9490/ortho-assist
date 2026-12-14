"use client";

import { useState } from "react";
import type { QuestionNote } from "@/lib/chat";
import { postQuestions } from "@/lib/useQuestions";
import { useApp } from "@/lib/store";
import { Alert, Card, btn, btnGhost, field } from "./ui";

const urgencyStyle = {
  urgent: "bg-rose-100 text-rose-800",
  soon: "bg-amber-100 text-amber-800",
  routine: "bg-slate-100 text-slate-700",
};

/** Doctor portal inbox: questions patients chose to send (and urgent ones sent automatically). */
export default function Questions({
  notes,
  loaded,
  refresh,
}: {
  notes: QuestionNote[];
  loaded: boolean;
  refresh: () => Promise<void>;
}) {
  const { log } = useApp();
  const [show, setShow] = useState<"open" | "answered">("open");
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  const open = notes.filter((n) => n.status !== "answered");
  const done = notes.filter((n) => n.status === "answered");
  const rows = show === "open" ? open : done;

  async function act(n: QuestionNote, action: "reviewed" | "reply") {
    setError("");
    try {
      await postQuestions({ action, id: n.id, reply: replies[n.id] });
      log(action === "reply" ? "question.replied" : "question.reviewed", `${n.patientName}: ${n.text.slice(0, 60)}`);
      setReplies((r) => ({ ...r, [n.id]: "" }));
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update");
    }
  }

  return (
    <div className="space-y-4">
      <Alert kind="info" title="Patient questions">
        Questions your patients asked the AI assistant and chose to send. Urgent ones arrive automatically
        and are also emailed. The AI answers shown here are suggestions the patient already saw; they were
        not reviewed by a clinician, so correct them in your reply if needed.
      </Alert>

      <div className="flex gap-2" role="tablist" aria-label="Question filter">
        <button className={show === "open" ? btn : btnGhost} onClick={() => setShow("open")}>
          Open ({open.length})
        </button>
        <button className={show === "answered" ? btn : btnGhost} onClick={() => setShow("answered")}>
          Answered ({done.length})
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}

      {!loaded ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : rows.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-600">{show === "open" ? "No open questions." : "No answered questions yet."}</p>
        </Card>
      ) : (
        rows.map((n) => (
          <Card
            key={n.id}
            title={n.patientName}
            right={
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${urgencyStyle[n.urgency]}`}>
                {n.urgency}
              </span>
            }
          >
            <p className="text-xs text-slate-500">
              Sent {n.sentAt ?? n.createdAt}
              {n.origin === "emergency-screen" && " · flagged by the emergency screen"}
              {n.emailStatus && ` · email: ${n.emailStatus}`}
            </p>
            <p className="mt-2 text-sm text-slate-900">{n.text}</p>
            {n.aiAnswer && (
              <div className="mt-2 rounded border border-violet-200 bg-violet-50 p-2 text-sm text-slate-800">
                <span className="mr-1 rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-violet-800">
                  AI suggestion shown to patient
                </span>
                <span className="whitespace-pre-wrap">{n.aiAnswer}</span>
              </div>
            )}
            {n.status === "answered" ? (
              <p className="mt-2 rounded bg-emerald-50 p-2 text-sm text-emerald-900">
                <b>Your reply</b> ({n.repliedAt}): {n.doctorReply}
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                <textarea
                  aria-label={`Reply to ${n.patientName}`}
                  className={`${field} h-20`}
                  maxLength={2000}
                  placeholder="Write a reply. The patient sees it in their portal."
                  value={replies[n.id] ?? ""}
                  onChange={(e) => setReplies((r) => ({ ...r, [n.id]: e.target.value }))}
                />
                <div className="flex flex-wrap gap-2">
                  <button className={btn} disabled={!(replies[n.id] ?? "").trim()} onClick={() => act(n, "reply")}>
                    Send reply
                  </button>
                  {n.status === "sent" && (
                    <button className={btnGhost} onClick={() => act(n, "reviewed")}>
                      Mark as seen
                    </button>
                  )}
                </div>
              </div>
            )}
          </Card>
        ))
      )}
    </div>
  );
}
