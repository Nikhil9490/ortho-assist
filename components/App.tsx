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
import Audit from "./Audit";
import { btnGhost } from "./ui";

const doctorTabs: { id: TabId; label: string }[] = [
  { id: "authorization", label: "Prior authorization" },
  { id: "imaging", label: "X-rays & imaging" },
  { id: "medicines", label: "Medicines" },
  { id: "guidance", label: "Care guidance" },
  { id: "emergency", label: "Emergency check" },
  { id: "appointments", label: "Appointments" },
  { id: "messages", label: "Messages" },
  { id: "audit", label: "Audit log" },
];
// Patients never see staff-only screens (prior authorization, audit log).
const patientTabs = doctorTabs.filter((t) => t.id !== "authorization" && t.id !== "audit");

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
