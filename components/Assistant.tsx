"use client";

import { useEffect, useRef, useState } from "react";
import type { Patient } from "@/lib/types";
import type { QuestionNote } from "@/lib/chat";
import { MAX_MESSAGE_CHARS } from "@/lib/chat";
import { postQuestions } from "@/lib/useQuestions";
import { useApp } from "@/lib/store";
import { Alert, Card, btn, btnGhost, field } from "./ui";

interface Bubble {
  role: "user" | "assistant";
  content: string;
  /** assistant only: true = written by the AI model, false = fixed safety text from the app */
  ai?: boolean;
  urgent?: boolean;
}

const GREETING: Bubble = {
  role: "assistant",
  ai: false,
  content:
    "Hello! I'm the clinic's AI assistant. Ask me about your condition, recovery, or what to expect. I'll note your questions so your doctor can see them when you choose to send them. I'm not a doctor, and everything I say is an AI suggestion, not medical advice.",
};

const urgencyStyle = {
  urgent: "bg-rose-100 text-rose-800",
  soon: "bg-amber-100 text-amber-800",
  routine: "bg-slate-100 text-slate-700",
};
const statusLabel: Record<QuestionNote["status"], string> = {
  noted: "Noted, not sent",
  sent: "Sent to doctor",
  reviewed: "Doctor has seen it",
  answered: "Doctor replied",
};

export default function Assistant({
  patient,
  notes,
  doctor,
  refresh,
}: {
  patient: Patient;
  notes: QuestionNote[];
  doctor: string;
  refresh: () => Promise<void>;
}) {
  const { log } = useApp();
  const storeKey = `ortho.chat.${patient.id}`;
  const [bubbles, setBubbles] = useState<Bubble[]>(() => {
    try {
      const raw = sessionStorage.getItem(storeKey);
      return raw ? (JSON.parse(raw) as Bubble[]) : [GREETING];
    } catch {
      return [GREETING];
    }
  });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(storeKey, JSON.stringify(bubbles.slice(-60)));
    } catch {
      /* storage unavailable */
    }
    bottom.current?.scrollIntoView?.({ block: "end" });
  }, [bubbles, storeKey]);

  async function send() {
    const content = text.trim();
    if (!content || busy) return;
    setError("");
    setInfo("");
    const next: Bubble[] = [...bubbles, { role: "user", content }];
    setBubbles(next);
    setText("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The greeting is not part of the conversation the model should see.
        body: JSON.stringify({
          messages: next.filter((b) => b.content !== GREETING.content).map((b) => ({ role: b.role, content: b.content })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      setBubbles([...next, { role: "assistant", content: data.answer, ai: data.aiGenerated, urgent: data.urgent }]);
      if (data.urgent) {
        setInfo(`This looked urgent, so your message was sent to ${doctor || "your doctor"} right away. ${data.emailStatus ?? ""}`);
        log("assistant.urgent", `${patient.name}: urgent question sent to doctor`);
      }
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setBubbles(next);
    } finally {
      setBusy(false);
    }
  }

  async function sendToDoctor(ids: string[] | "all") {
    setError("");
    setInfo("");
    try {
      const r = await postQuestions({ action: "send", ids });
      setInfo(
        r.sent.length
          ? `Sent ${r.sent.length} question${r.sent.length > 1 ? "s" : ""} to ${doctor}. ${r.emailStatus ?? ""}`
          : "Nothing to send.",
      );
      if (r.sent.length) log("questions.sent", `${patient.name}: ${r.sent.length} question(s) to ${doctor}`);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send");
    }
  }

  async function remove(id: string) {
    try {
      await postQuestions({ action: "delete", id });
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete");
    }
  }

  const unsent = notes.filter((n) => n.status === "noted");

  return (
    <div className="space-y-4">
      <Alert kind="info" title="AI assistant: suggestions only, not medical advice">
        Answers come from an AI model and your chart summary. They are not reviewed by a clinician. In an
        emergency (trouble passing urine, numbness in the groin area, chest pain, a deformed or cold limb)
        call your local emergency number now.
      </Alert>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Card title="Chat with the assistant">
            <div
              className="mb-3 h-96 space-y-3 overflow-y-auto rounded-lg bg-slate-50 p-3"
              role="log"
              aria-live="polite"
              aria-label="Conversation"
            >
              {bubbles.map((b, i) => (
                <div key={i} className={`flex ${b.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
                      b.role === "user"
                        ? "bg-slate-900 text-white"
                        : b.urgent
                          ? "border border-rose-300 bg-rose-50 text-rose-900"
                          : "border border-slate-200 bg-white text-slate-800"
                    }`}
                  >
                    {b.role === "assistant" && (
                      <span
                        className={`mb-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          b.ai === false ? "bg-slate-200 text-slate-700" : "bg-violet-100 text-violet-800"
                        }`}
                      >
                        {b.ai === false ? "Automatic message" : "AI suggestion"}
                      </span>
                    )}
                    <p>{b.content}</p>
                  </div>
                </div>
              ))}
              {busy && <p className="text-xs text-slate-500">The assistant is thinking…</p>}
              <div ref={bottom} />
            </div>

            <label className="block text-sm text-slate-700">
              <span className="sr-only">Your message</span>
              <textarea
                className={`${field} h-20`}
                placeholder="Ask a question or share a worry…"
                maxLength={MAX_MESSAGE_CHARS}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                }}
              />
            </label>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Enter to send · {text.length}/{MAX_MESSAGE_CHARS}
              </p>
              <button className={btn} disabled={busy || !text.trim()} onClick={send}>
                Send
              </button>
            </div>
            {error && (
              <p role="alert" className="mt-2 text-sm text-rose-700">
                {error}
              </p>
            )}
            {info && (
              <p role="status" className="mt-2 text-sm text-emerald-700">
                {info}
              </p>
            )}
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card
            title={`My questions for ${doctor || "my doctor"} (${notes.length})`}
            right={
              unsent.length > 0 ? (
                <button className={btn} onClick={() => sendToDoctor("all")}>
                  Send {unsent.length} to doctor
                </button>
              ) : undefined
            }
          >
            <p className="mb-3 text-xs text-slate-500">
              The assistant notes your questions here. Nothing reaches your doctor until you press send,
              except urgent ones, which are sent right away.
            </p>
            {notes.length === 0 ? (
              <p className="text-sm text-slate-600">No questions noted yet.</p>
            ) : (
              <ul className="space-y-2">
                {notes.map((n) => (
                  <li key={n.id} className="rounded-lg border border-slate-200 p-2 text-sm">
                    <div className="mb-1 flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${urgencyStyle[n.urgency]}`}>
                        {n.urgency}
                      </span>
                      <span className="text-[11px] text-slate-500">{statusLabel[n.status]} · {n.createdAt}</span>
                    </div>
                    <p className="text-slate-800">{n.text}</p>
                    {n.doctorReply && (
                      <p className="mt-2 rounded bg-emerald-50 p-2 text-emerald-900">
                        <b>{doctor || "Doctor"} replied:</b> {n.doctorReply}
                      </p>
                    )}
                    {n.status === "noted" && (
                      <div className="mt-2 flex gap-2">
                        <button className={btnGhost} onClick={() => sendToDoctor([n.id])}>
                          Send to doctor
                        </button>
                        <button className={btnGhost} onClick={() => remove(n.id)}>
                          Remove
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
