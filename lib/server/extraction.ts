import { createHash } from "node:crypto";
import type { Patient } from "../types";
import { SYSTEM_PROMPT, buildUserPrompt, extractFacts } from "../extract";
import type { ExtractResult } from "../extract";
import { MODEL, chatJson } from "./llm";
import { readJson, updateJson } from "./jsonfile";

const CACHE = "extract-cache.json";
type Cache = Record<string, ExtractResult & { model: string; at: string }>;

/** Same documents + same prompt + same model gives the same answer, so reuse it (saves quota). */
const cacheKey = (p: Pick<Patient, "id" | "docs">) =>
  createHash("sha256")
    .update([MODEL, SYSTEM_PROMPT, p.id, buildUserPrompt(p.docs)].join("\u0000"))
    .digest("hex");

export async function extractForPatient(
  patient: Pick<Patient, "id" | "docs">,
  opts: { fresh?: boolean } = {},
): Promise<ExtractResult & { cached: boolean; model: string }> {
  const key = cacheKey(patient);
  if (!opts.fresh) {
    const hit = (await readJson<Cache>(CACHE, {}))[key];
    if (hit) return { facts: hit.facts, dropped: hit.dropped, cached: true, model: hit.model };
  }
  const result = await extractFacts(patient, (system, user) =>
    chatJson(
      [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      { maxTokens: 2500 },
    ),
  );
  await updateJson<Cache, null>(CACHE, {}, (c) => ({
    next: { ...c, [key]: { ...result, model: MODEL, at: new Date().toISOString() } },
    result: null,
  }));
  return { ...result, cached: false, model: MODEL };
}
