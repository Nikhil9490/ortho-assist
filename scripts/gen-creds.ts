// One-time generator for DEMO credentials.
//   - writes hashed users to lib/data/users.json (what the app reads)
//   - writes plaintext logins to ../sample_creds.md (for the developer only)
// Refuses to overwrite existing files unless run with --force, because the
// plaintext passwords exist only in sample_creds.md.
//
// When a real database replaces this, delete this script and sample_creds.md.

import { randomInt } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { hashPassword } from "../lib/hash";
import { patients } from "../lib/data/patients";
import { doctors } from "../lib/data/clinic";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const usersPath = resolve(root, "lib/data/users.json");
const credsPath = resolve(root, "..", "sample_creds.md");

if ((existsSync(usersPath) || existsSync(credsPath)) && !process.argv.includes("--force")) {
  console.error("users.json or sample_creds.md already exists. Re-run with --force to regenerate (old passwords stop working).");
  process.exit(1);
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789"; // no look-alike characters
const password = () => Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const slug = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/\s+/g, ".");

interface Row {
  id: string;
  role: "doctor" | "patient";
  username: string;
  name: string;
  doctorId?: string;
  patientId?: string;
  plain: string;
}

const rows: Row[] = [
  ...doctors.map((d) => ({
    id: `u-${d.id}`,
    role: "doctor" as const,
    username: `dr.${d.id}`,
    name: d.name,
    doctorId: d.id,
    plain: password(),
  })),
  ...patients.map((p) => ({
    id: `u-${p.id}`,
    role: "patient" as const,
    username: slug(p.name),
    name: p.name,
    patientId: p.id,
    plain: password(),
  })),
];

const usernames = new Set(rows.map((r) => r.username));
if (usernames.size !== rows.length) throw new Error("Duplicate usernames generated");

const users = rows.map(({ plain, ...r }) => ({ ...r, ...hashPassword(plain) }));
writeFileSync(usersPath, JSON.stringify(users, null, 2) + "\n");

const md: string[] = [
  "# Sample credentials (DEMO ONLY)",
  "",
  "> **Synthetic demo accounts for the Ortho Assist prototype.** Every patient and doctor here is fictional.",
  "> Passwords are stored in plaintext in this file on purpose so you can log in during development.",
  "> The app itself stores only salted scrypt hashes (`ortho-assist/lib/data/users.json`).",
  "> **Never reuse these passwords. Delete this file when a real database and real accounts replace it.**",
  "",
  "Login page: http://localhost:3000",
  "",
  "## Doctors (3)",
  "",
  "| Doctor | Focus | Username | Password | Assigned patients |",
  "|---|---|---|---|---|",
  ...rows
    .filter((r) => r.role === "doctor")
    .map((r) => {
      const d = doctors.find((x) => x.id === r.doctorId)!;
      const n = patients.filter((p) => p.providerId === d.id).length;
      return `| ${r.name} | ${d.focus} | \`${r.username}\` | \`${r.plain}\` | ${n} |`;
    }),
  "",
  "A doctor sees only their own 5 patients, with every tab (prior authorization, imaging, medicines, guidance, appointments, messages, audit log).",
  "",
  "## Patients (15)",
  "",
  "A patient sees only their own case: imaging, medicines, care guidance, emergency check, appointments, messages. Patients do not see prior-authorization or audit screens.",
  "",
];

for (const d of doctors) {
  md.push(`### Under ${d.name} (${d.focus})`, "", "| Patient | Username | Password | Case |", "|---|---|---|---|");
  for (const p of patients.filter((x) => x.providerId === d.id)) {
    const r = rows.find((x) => x.patientId === p.id)!;
    md.push(`| ${p.name} (${p.age}${p.sex}) | \`${r.username}\` | \`${r.plain}\` | ${p.complaint} |`);
  }
  md.push("");
}

writeFileSync(credsPath, md.join("\n"));
console.log(`Wrote ${users.length} users to ${usersPath}`);
console.log(`Wrote credentials to ${credsPath}`);
