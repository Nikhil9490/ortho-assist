"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Patient, SessionUser } from "@/lib/types";
import { doctorName } from "@/lib/data/clinic";
import { policyFor } from "@/lib/data/policies";
import { evaluatePolicy } from "@/lib/rules";
import { AppProvider, useApp } from "@/lib/store";
import type { TabId } from "@/lib/store";
import Login from "./Login";
import PriorAuth from "./PriorAuth";
import Imaging from "./Imaging";
import Medicines from "./Medicines";
import Guidance from "./Guidance";
import Emergency from "./Emergency";
import Appointments from "./Appointments";
import Messages from "./Messages";
import Assistant from "./Assistant";
import Questions from "./Questions";
import { useQuestions } from "@/lib/useQuestions";
import Audit from "./Audit";
import { btnGhost } from "./ui";

const allTabs: { id: TabId; label: string }[] = [
  { id: "authorization", label: "Prior authorization" },
  { id: "imaging", label: "X-rays & imaging" },
  { id: "medicines", label: "Medicines" },
  { id: "guidance", label: "Care guidance" },
  { id: "emergency", label: "Emergency check" },
  { id: "appointments", label: "Appointments" },
  { id: "messages", label: "Messages" },
  { id: "questions", label: "Patient questions" },
  { id: "assistant", label: "AI assistant" },
  { id: "audit", label: "Audit log" },
];
// Patients never see staff-only screens (prior authorization, audit log).
// The AI assistant is for patients; the question inbox is for doctors.
const doctorOnly: TabId[] = ["authorization", "audit", "questions"];
const patientTabs = allTabs.filter((t) => !doctorOnly.includes(t.id));
const doctorTabs = allTabs.filter((t) => t.id !== "assistant");

interface Session {
  user: SessionUser;
  patients: Patient[];
}

function PatientBadge({ patient }: { patient: Patient }) {
  const res = useMemo(
    () => evaluatePolicy(policyFor(patient.requestedServiceId), patient),
    [patient],
  );
  if (res.urgentFlag)
    return <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-medium text-rose-800">urgent</span>;
  if (res.ready)
    return <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800">ready</span>;
  return <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">gaps</span>;
}

function Shell({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  const { user, patients } = session;
  const isDoctor = user.role === "doctor";
  const { tab, setTab } = useApp();
  const [patientId, setPatientId] = useState(patients[0].id);
  const patient = patients.find((p) => p.id === patientId) ?? patients[0];

  const tabs = isDoctor ? doctorTabs : patientTabs;
  const q = useQuestions();
  const openQuestions = q.notes.filter((n) => n.status === "sent").length;
  const urgentQuestions = q.notes.some((n) => n.status === "sent" && n.urgency === "urgent");
  const awaitingReply = q.notes.filter((n) => n.doctorReply).length;
  const activeTab = tabs.some((t) => t.id === tab) ? tab : tabs[0].id;

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold">Ortho Assist</h1>
            <p className="text-xs text-slate-500">Orthopedic clinic copilot · prototype</p>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-right text-sm">
              <span className="font-medium">{user.name}</span>
              <br />
              <span className="text-xs text-slate-500">
                {isDoctor ? `Doctor · ${patients.length} assigned patients` : "Patient"}
              </span>
            </p>
            <button className={btnGhost} onClick={onSignOut}>
              Sign out
            </button>
          </div>
        </div>
        <p className="mx-auto mt-2 max-w-6xl rounded bg-amber-50 px-3 py-1 text-xs text-amber-900">
          Synthetic data only · Drafts for review · Not medical advice · Nothing is sent or
          submitted automatically
        </p>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 p-4 md:flex-row">
        <nav aria-label="Sections" className="md:w-56 md:shrink-0">
          {isDoctor ? (
            <div className="mb-3 rounded-xl bg-white p-2 shadow-sm">
              <p className="px-2 pb-1 pt-1 text-xs font-semibold uppercase text-slate-500">My patients</p>
              <ul>
                {patients.map((p) => (
                  <li key={p.id}>
                    <button
                      onClick={() => setPatientId(p.id)}
                      aria-current={p.id === patient.id ? "true" : undefined}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${
                        p.id === patient.id ? "bg-slate-100 font-medium" : "hover:bg-slate-50"
                      }`}
                    >
                      <span>{p.name}</span>
                      <PatientBadge patient={p} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="mb-3 rounded-xl bg-white p-3 text-sm shadow-sm">
            <p className="font-semibold">{patient.name}</p>
            <p className="text-slate-600">{patient.complaint}</p>
            <p className="mt-1 text-xs text-slate-500">
              {patient.age}
              {patient.sex} · {patient.payer} · {patient.planId}
              <br />
              Doctor: {doctorName(patient.providerId)}
            </p>
          </div>
          <ul className="flex gap-1 overflow-x-auto md:flex-col">
            {tabs.map((t) => (
              <li key={t.id}>
                <button
                  onClick={() => setTab(t.id)}
                  aria-current={activeTab === t.id ? "page" : undefined}
                  className={`w-full whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm ${
                    activeTab === t.id
                      ? "bg-slate-900 font-medium text-white"
                      : t.id === "emergency"
                        ? "text-rose-700 hover:bg-rose-50"
                        : "text-slate-700 hover:bg-white"
                  }`}
                >
                  {t.label}
                  {isDoctor && t.id === "questions" && openQuestions > 0 && (
                    <span
                      className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${urgentQuestions ? "bg-rose-600 text-white" : "bg-amber-400 text-slate-900"}`}
                      aria-label={`${openQuestions} new questions`}
                    >
                      {openQuestions}
                    </span>
                  )}
                  {!isDoctor && t.id === "assistant" && awaitingReply > 0 && (
                    <span className="ml-2 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-semibold text-white" aria-label="Doctor replies">
                      {awaitingReply}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <main className="min-w-0 flex-1">
          {/* key resets per-patient local state */}
          {activeTab === "authorization" && isDoctor && <PriorAuth key={patient.id} patient={patient} />}
          {activeTab === "imaging" && <Imaging key={patient.id} patient={patient} role={user.role} />}
          {activeTab === "medicines" && <Medicines key={patient.id} patient={patient} />}
          {activeTab === "guidance" && <Guidance key={patient.id} patient={patient} />}
          {activeTab === "emergency" && <Emergency key={patient.id} />}
          {activeTab === "appointments" && (
            <Appointments key={patient.id} patient={patient} role={user.role} />
          )}
          {activeTab === "messages" && <Messages key={patient.id} patient={patient} role={user.role} />}
          {activeTab === "questions" && isDoctor && (
            <Questions notes={q.notes} loaded={q.loaded} refresh={q.refresh} />
          )}
          {activeTab === "assistant" && !isDoctor && (
            <Assistant key={patient.id} patient={patient} notes={q.notes} doctor={q.doctor} refresh={q.refresh} />
          )}
          {activeTab === "audit" && isDoctor && <Audit />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  // undefined = still checking, null = signed out
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/session", { cache: "no-store" });
      setSession(res.ok ? ((await res.json()) as Session) : null);
    } catch {
      setSession(null);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/session", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<Session>) : null))
      .catch(() => null)
      .then((s) => {
        if (!cancelled) setSession(s);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function signOut() {
    try {
      // Do not leave a patient’s chat in this browser for the next person.
      Object.keys(sessionStorage)
        .filter((k) => k.startsWith("ortho.chat."))
        .forEach((k) => sessionStorage.removeItem(k));
    } catch {
      /* storage unavailable */
    }
    await fetch("/api/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    }).catch(() => undefined);
    setSession(null);
  }

  if (session === undefined) return <p className="p-6 text-sm text-slate-500">Loading…</p>;
  if (session === null) return <Login onSuccess={load} />;

  return (
    <AppProvider
      key={session.user.name}
      actor={session.user.name}
      initialTab={session.user.role === "doctor" ? "authorization" : "guidance"}
    >
      <Shell session={session} onSignOut={signOut} />
    </AppProvider>
  );
}
