# Ortho Assist

Prototype orthopedic clinic copilot. It assembles prior-authorization packets from patient records, flags missing evidence, and leaves submission to staff. Around that core it has imaging, medicines, care guidance, an emergency check, appointments, and messaging.

**All patients, doctors, payers, and policies are fictional. Do not put real patient data in this project.** The care guidance and emergency text is draft content that has not been reviewed by a clinician.

## Run it

```bash
npm install
cp .env.example .env.local      # then set SESSION_SECRET to a random 32+ character value
npm run gen-creds -- --force    # creates demo logins; plaintext goes to ../sample_creds.md
npm run dev                     # http://localhost:3000
```

`gen-creds` writes salted password hashes to `lib/data/users.json` and the plaintext logins to `../sample_creds.md` (outside this repo). The committed `users.json` belongs to the original author's logins, so regenerate your own with `--force`.

Generate a secret with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

## Demo accounts

3 doctors (`dr.raman`, `dr.weiss`, `dr.khan`) and 15 patients, five per doctor. A doctor sees only their own patients and all tabs. A patient sees only their own record and no staff screens. Access is enforced on the server (`/api/session`).

## Checks

| Command | What it checks |
|---|---|
| `npm run eval` | Rules engine against hand-labeled results for all 15 patients |
| `npm run smoke` | Server-renders every tab for every patient and role |
| `npm run auth-check` | Login, access control, cookie tampering, throttling (needs `npm run dev` running and `../sample_creds.md`) |
| `npm run lint` / `npm run build` | Lint and production build |

## How it works

- `lib/rules.ts`: deterministic criteria matching. A fact counts only if its quote appears verbatim in the cited document.
- `lib/data/`: synthetic charts, fictional payer policies, curated guidance, expected results.
- `lib/server/auth.ts`: signed session cookie, scrypt password hashes, login throttling.
- Extraction is fixture data for now. Claude-based extraction is planned.
- Bookings, messages, and the audit log are stored in browser localStorage (demo only).

## Not production-ready

No database, no real calendar or messaging, no HIPAA controls, no clinician-reviewed content, and no image viewer.
