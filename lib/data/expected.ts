import type { Status } from "../types";

// Hand-labeled expected results: the test set for the rules engine.
// Labels were written from the charts by hand, not from the engine's output.
// Legend: M = met, P = partial, X = missing.

export interface Expected {
  required: Record<string, Status>;
  pathways: Record<string, Status>;
  ready: boolean;
  urgent: boolean;
  unverified: number;
}

const S: Record<"M" | "P" | "X", Status> = { M: "met", P: "partial", X: "missing" };

function e(
  dx: "M" | "P" | "X",
  exam: "M" | "P" | "X",
  paths: Record<string, "M" | "P" | "X">,
  ready: boolean,
  opts: { urgent?: boolean; unverified?: number } = {},
): Expected {
  return {
    required: { dx: S[dx], exam: S[exam] },
    pathways: Object.fromEntries(Object.entries(paths).map(([k, v]) => [k, S[v]])),
    ready,
    urgent: opts.urgent ?? false,
    unverified: opts.unverified ?? 0,
  };
}

export const expected: Record<string, Expected> = {
  // Dr. Raman (spine)
  p1: e("M", "M", { A: "X", B: "M", C: "X" }, true), // all criteria met via pathway B
  p3: e("M", "M", { A: "M", B: "P", C: "X" }, true, { urgent: true }), // cauda equina red flag
  p4: e("M", "M", { A: "X", B: "P", C: "X" }, false), // no PT records
  p5: e("M", "M", { A: "X", B: "M", C: "X" }, true), // cervical, complete
  p6: e("M", "P", { A: "X", B: "M", C: "X" }, false), // exam is 98 days old
  // Dr. Weiss (sports and knee)
  p2: e("M", "M", { A: "P", B: "P" }, false, { unverified: 1 }), // fabricated citation rejected
  p7: e("M", "M", { A: "M", B: "P" }, true), // ACL, acute pathway
  p8: e("M", "M", { A: "P", B: "M" }, true), // shoulder, persistent pathway
  p9: e("M", "M", { A: "X", B: "P" }, false), // only 3 weeks, no X-ray, no therapy
  p10: e("M", "M", { A: "P", B: "M" }, true), // mechanical symptoms + 5 weeks therapy
  // Dr. Khan (general orthopedics)
  p11: e("M", "M", { A: "P", B: "P" }, false), // osteoarthritis, no injury or locking
  p12: e("M", "M", { A: "M", B: "P" }, true), // fall, acute shoulder pathway
  p13: e("M", "M", { A: "X", B: "P", C: "X" }, false), // no post-therapy reassessment
  p14: e("M", "M", { A: "M", B: "X", C: "X" }, true, { urgent: true }), // suspected compression fracture
  p15: e("M", "M", { A: "X", B: "P", C: "M" }, true), // prior cervical fusion
};
