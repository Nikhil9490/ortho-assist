"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

export type TabId =
  | "authorization"
  | "imaging"
  | "medicines"
  | "guidance"
  | "emergency"
  | "appointments"
  | "messages"
  | "assistant"
  | "questions"
  | "audit";

export interface AuditEntry {
  at: string;
  actor: string;
  action: string;
  detail: string;
}
export interface Message {
  id: string;
  patientId: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  sentAt: string;
}
export interface Booking {
  id: string;
  patientId: string;
  doctorId: string;
  slot: string; // "YYYY-MM-DD HH:mm"
  reason: string;
  bookedBy: string;
  bookedAt: string;
}
export interface Draft {
  to: string;
  subject: string;
  body: string;
}

interface AppState {
  tab: TabId;
  setTab: (t: TabId) => void;
  audit: AuditEntry[];
  log: (action: string, detail: string) => void;
  messages: Message[];
  sendMessage: (m: Omit<Message, "id" | "sentAt" | "from">) => void;
  bookings: Booking[];
  book: (b: Omit<Booking, "id" | "bookedAt" | "bookedBy">) => void;
  draft: Draft | null;
  setDraft: (d: Draft | null) => void;
}

const Ctx = createContext<AppState | null>(null);

function usePersisted<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable: demo continues in memory */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

const stamp = () => new Date().toISOString().replace("T", " ").slice(0, 19);
const uid = () => Math.random().toString(36).slice(2, 10);

/**
 * Demo storage: audit, messages, and bookings live in this browser's localStorage,
 * shared by whoever logs in here. A real database replaces this later.
 */
export function AppProvider({
  actor,
  initialTab = "authorization",
  children,
}: {
  actor: string;
  initialTab?: TabId;
  children: ReactNode;
}) {
  const [tab, setTab] = useState<TabId>(initialTab);
  const [audit, setAudit] = usePersisted<AuditEntry[]>("ortho.audit", []);
  const [messages, setMessages] = usePersisted<Message[]>("ortho.messages", []);
  const [bookings, setBookings] = usePersisted<Booking[]>("ortho.bookings", []);
  const [draft, setDraft] = useState<Draft | null>(null);

  const log = useCallback(
    (action: string, detail: string) =>
      setAudit((a) => [{ at: stamp(), actor, action, detail }, ...a]),
    [setAudit, actor],
  );

  const sendMessage: AppState["sendMessage"] = (m) => {
    setMessages((xs) => [{ ...m, from: actor, id: uid(), sentAt: stamp() }, ...xs]);
    log("message.queued", `To ${m.to}: ${m.subject}`);
  };

  const book: AppState["book"] = (b) => {
    setBookings((xs) => [{ ...b, bookedBy: actor, id: uid(), bookedAt: stamp() }, ...xs]);
    log("appointment.booked", `${b.doctorId} at ${b.slot} (${b.reason})`);
  };

  return (
    <Ctx.Provider
      value={{ tab, setTab, audit, log, messages, sendMessage, bookings, book, draft, setDraft }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppProvider");
  return v;
}
