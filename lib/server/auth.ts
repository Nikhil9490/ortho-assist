import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import users from "../data/users.json";
import { patients } from "../data/patients";
import { verifyPassword } from "../hash";
import type { Patient, SessionUser } from "../types";

// Prototype auth: users come from a JSON file. Swap `findUser` and `patientsFor`
// for database queries later; the session and throttling logic stays the same.

export const COOKIE = "ortho_session";
const SESSION_HOURS = 8;

interface StoredUser {
  id: string;
  role: "doctor" | "patient";
  username: string;
  name: string;
  doctorId?: string;
  patientId?: string;
  salt: string;
  hash: string;
}
const db = users as StoredUser[];

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET (32+ characters) is required in production");
  }
  return "dev-only-insecure-secret-do-not-use-in-production";
}

const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

export function makeToken(uid: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid, exp: Date.now() + SESSION_HOURS * 3_600_000 }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function readToken(token: string): string | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(payload));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    return typeof uid === "string" && typeof exp === "number" && exp > Date.now() ? uid : null;
  } catch {
    return null;
  }
}

const toSession = (u: StoredUser): SessionUser => ({
  role: u.role,
  name: u.name,
  doctorId: u.doctorId,
  patientId: u.patientId,
});

// ---- login throttling: 5 failed attempts per username per 10 minutes (in memory)
const WINDOW_MS = 10 * 60_000;
const MAX_FAILS = 5;
const fails = new Map<string, { count: number; first: number }>();

function throttled(key: string): number {
  const f = fails.get(key);
  if (!f) return 0;
  if (Date.now() - f.first > WINDOW_MS) {
    fails.delete(key);
    return 0;
  }
  return f.count >= MAX_FAILS ? Math.ceil((f.first + WINDOW_MS - Date.now()) / 1000) : 0;
}

function recordFail(key: string) {
  if (fails.size > 5000) fails.clear(); // keep memory bounded if someone sprays random usernames
  const f = fails.get(key);
  if (!f || Date.now() - f.first > WINDOW_MS) fails.set(key, { count: 1, first: Date.now() });
  else f.count++;
}

const DUMMY = { salt: "0".repeat(32), hash: "0".repeat(128) };

export type LoginResult =
  | { ok: true; token: string; user: SessionUser }
  | { ok: false; status: 401 | 429; message: string; retryAfter?: number };

export function login(username: string, password: string): LoginResult {
  const key = username.trim().toLowerCase();
  const wait = throttled(key);
  if (wait > 0) {
    return { ok: false, status: 429, message: "Too many attempts. Try again later.", retryAfter: wait };
  }
  const user = db.find((u) => u.username === key);
  // Always run one hash so unknown usernames take the same time as wrong passwords.
  const good = user
    ? verifyPassword(password, user.salt, user.hash)
    : (verifyPassword(password, DUMMY.salt, DUMMY.hash), false);
  if (!user || !good) {
    recordFail(key);
    return { ok: false, status: 401, message: "Invalid username or password." };
  }
  fails.delete(key);
  return { ok: true, token: makeToken(user.id), user: toSession(user) };
}

export async function sessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  const uid = token ? readToken(token) : null;
  const user = uid ? db.find((u) => u.id === uid) : undefined;
  return user ? toSession(user) : null;
}

/** The only patients a user may see: a doctor's own panel, or a patient's own record. */
export function patientsFor(user: SessionUser): Patient[] {
  if (user.role === "doctor") return patients.filter((p) => p.providerId === user.doctorId);
  return patients.filter((p) => p.id === user.patientId);
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_HOURS * 3600,
};

export const isJson = (req: Request) =>
  (req.headers.get("content-type") ?? "").toLowerCase().includes("application/json");
