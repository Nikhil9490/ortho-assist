// End-to-end auth and access-control check against a RUNNING server.
//   npm run dev          (in another terminal)
//   npm run auth-check   (BASE_URL=http://localhost:3000 by default)
// Reads real demo logins from ../sample_creds.md.

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { patients } from "../lib/data/patients";
import { doctors } from "../lib/data/clinic";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const credsPath = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "sample_creds.md");

let checks = 0;
let failures = 0;
function check(label: string, ok: boolean, extra = "") {
  checks++;
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${extra ? `  (${extra})` : ""}`);
}

// username -> password, parsed from the markdown tables
const creds = new Map<string, string>();
for (const m of readFileSync(credsPath, "utf8").matchAll(/`([a-z.]+)` \| `([A-Za-z0-9]{12})`/g)) {
  creds.set(m[1], m[2]);
}
check("sample_creds.md lists 18 logins (3 doctors + 15 patients)", creds.size === 18, `found ${creds.size}`);

const json = { "Content-Type": "application/json" };
const post = (path: string, body: unknown, headers: Record<string, string> = json) =>
  fetch(BASE + path, { method: "POST", headers, body: JSON.stringify(body), redirect: "manual" });

function cookieFrom(res: Response): string | null {
  const raw = res.headers.getSetCookie().find((c) => c.startsWith("ortho_session="));
  return raw ? raw.split(";")[0] : null;
}

async function session(cookie: string | null) {
  const res = await fetch(BASE + "/api/session", { headers: cookie ? { Cookie: cookie } : {} });
  return { status: res.status, body: res.ok ? await res.json() : null };
}

async function signIn(username: string) {
  const res = await post("/api/login", { username, password: creds.get(username) });
  return { res, cookie: cookieFrom(res) };
}

async function main() {
// ---- unauthenticated
check("no cookie -> /api/session is 401", (await session(null)).status === 401);

// ---- bad logins
const badPw = await post("/api/login", { username: "dr.raman", password: "wrong-password" });
const badUser = await post("/api/login", { username: "nobody.here", password: "wrong-password" });
check("wrong password -> 401", badPw.status === 401);
check("unknown user -> 401", badUser.status === 401);
check(
  "wrong password and unknown user give the same message",
  (await badPw.json()).error === (await badUser.json()).error,
);
check("non-JSON content type -> 415", (await post("/api/login", {}, { "Content-Type": "text/plain" })).status === 415);
check("missing fields -> 400", (await post("/api/login", { username: "dr.raman" })).status === 400);

// ---- doctors: each sees exactly their 5 patients
const seen = new Set<string>();
for (const d of doctors) {
  const { res, cookie } = await signIn(`dr.${d.id}`);
  const setCookie = res.headers.getSetCookie().find((c) => c.startsWith("ortho_session=")) ?? "";
  check(`${d.name}: login ok`, res.ok && !!cookie);
  check(`${d.name}: cookie is HttpOnly + SameSite`, /httponly/i.test(setCookie) && /samesite=lax/i.test(setCookie));
  const s = await session(cookie);
  const list = (s.body?.patients ?? []) as { id: string; providerId: string }[];
  check(`${d.name}: sees exactly 5 patients`, list.length === 5, `got ${list.length}`);
  check(`${d.name}: every patient is assigned to them`, list.every((p) => p.providerId === d.id));
  check(`${d.name}: role is doctor`, s.body?.user?.role === "doctor");
  list.forEach((p) => seen.add(p.id));
}
check("doctors together cover all 15 patients with no overlap", seen.size === 15, `${seen.size} unique`);

// ---- patients: each sees only their own record
for (const p of patients) {
  const username = [...creds.keys()].find((u) => !u.startsWith("dr.") && u === p.name.toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/\s+/g, "."));
  if (!username) {
    check(`${p.name}: has a login`, false);
    continue;
  }
  const { res, cookie } = await signIn(username);
  const s = await session(cookie);
  const list = (s.body?.patients ?? []) as { id: string }[];
  check(
    `${p.name}: login ok, sees only own record`,
    res.ok && list.length === 1 && list[0].id === p.id && s.body?.user?.role === "patient",
  );
}

// ---- secrets never leave the server
const raman = await signIn("dr.raman");
const rawSession = JSON.stringify((await session(raman.cookie)).body);
check("session payload has no password/hash/salt fields", !/"(password|hash|salt)"/i.test(rawSession));

// ---- tampered or forged cookies are rejected
if (raman.cookie) {
  const [name, value] = raman.cookie.split("=");
  const [payload, sig] = value.split(".");
  const flipped = sig.slice(0, -1) + (sig.endsWith("A") ? "B" : "A");
  check("tampered signature rejected", (await session(`${name}=${payload}.${flipped}`)).status === 401);
  const forgedPayload = Buffer.from(JSON.stringify({ uid: "u-p1", exp: Date.now() + 1e9 })).toString("base64url");
  check("forged payload with old signature rejected", (await session(`${name}=${forgedPayload}.${sig}`)).status === 401);
  const expired = Buffer.from(JSON.stringify({ uid: "u-raman", exp: Date.now() - 1000 })).toString("base64url");
  check("garbage/expired cookie rejected", (await session(`${name}=${expired}.${sig}`)).status === 401);
}
check("malformed cookie rejected", (await session("ortho_session=not-a-token")).status === 401);

// ---- logout clears the cookie
const out = await post("/api/logout", {});
const clear = out.headers.getSetCookie().find((c) => c.startsWith("ortho_session=")) ?? "";
check("logout clears cookie", out.ok && /max-age=0|expires=/i.test(clear) && !/ortho_session=[^;]+\./.test(clear));

// ---- throttling (uses a fake username so no real account is locked out)
let last = 0;
for (let i = 0; i < 7; i++) last = (await post("/api/login", { username: "throttle.test", password: "nope" })).status;
check("repeated failures get throttled (429)", last === 429, `last status ${last}`);

console.log(`\n${checks - failures}/${checks} checks passed`);
if (failures) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
