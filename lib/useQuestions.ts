"use client";

import { useCallback, useEffect, useState } from "react";
import type { QuestionNote } from "./chat";

/** Polls the server inbox. Patients get their own notes; doctors get what patients sent them. */
export function useQuestions(intervalMs = 15_000) {
  const [notes, setNotes] = useState<QuestionNote[]>([]);
  const [doctor, setDoctor] = useState("");
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/questions", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { notes: QuestionNote[]; doctor?: string };
      setNotes(data.notes);
      if (data.doctor) setDoctor(data.doctor);
      setLoaded(true);
    } catch {
      /* offline: keep what we have */
    }
  }, []);

  useEffect(() => {
    // Polling starts after mount; the first fetch resolves asynchronously.
    const first = setTimeout(refresh, 0);
    const t = setInterval(refresh, intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [refresh, intervalMs]);

  return { notes, doctor, loaded, refresh };
}

export async function postQuestions(body: unknown) {
  const res = await fetch("/api/questions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? "Request failed");
  return data;
}
