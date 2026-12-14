# Ortho Assist

Prototype orthopedic clinic copilot. It assembles prior-authorization packets from patient records, flags missing evidence, and leaves submission to staff. Around that core it has imaging, medicines, care guidance, an emergency check, appointments, and messaging.

**All patients, doctors, payers, and policies are fictional. Do not put real patient data in this project.** The care guidance and emergency text is draft content that has not been reviewed by a clinician.

## Run it

```bash
npm install
cp .env.example .env.local      # set SESSION_SECRET (32+ random chars) and GROQ_API_KEY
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
| `npm run chat-check` | Offline: emergency screen, dose guard, model-output validation, extraction validation, questions-inbox access rules, email |
| `npm run eval:extract` | Live AI extraction scored against the hand-labeled set (results in `EVAL.md`). Uses saved results unless `-- --fresh` |
| `npm run auth-check` | Login, access control, cookie tampering, throttling (needs `npm run dev` running and `../sample_creds.md`) |
| `npm run lint` / `npm run build` | Lint and production build |

## How it works

- `lib/rules.ts`: deterministic criteria matching. A fact counts only if its quote appears verbatim in the cited document.
- `lib/data/`: synthetic charts, fictional payer policies, curated guidance, expected results.
- `lib/server/auth.ts`: signed session cookie, scrypt password hashes, login throttling.

## AI features (Groq, model `openai/gpt-oss-120b`)

**Extraction (staff, Prior authorization tab).** "Run AI extraction" sends a patient's chart text to the model, which returns cited facts from a closed list of keys (`lib/extract.ts`). Output is validated with zod; unknown keys, documents, pages, and wrong value types are dropped; a fact whose quote is not in the cited page is kept but shown as *unverified* and never counts. The rules engine, not the model, decides met / partial / missing. Results are cached in `.data/extract-cache.json` so repeats do not use quota. Latest scores: see `EVAL.md`.

**Patient assistant (patients, "AI assistant" tab).**
- Answers general questions using the patient's own chart summary and the curated guidance. Every model answer is labeled **AI suggestion**.
- Safety in code, not in the prompt: an emergency screen runs *before* the model and replies with fixed text (call emergency services) and sends the question to the doctor immediately; a dose guard replaces any answer that states a dose not on the patient's chart medicine list.
- Notes each question or doubt (max 3 per message). Notes are private until the patient presses **Send to doctor**; urgent ones are sent automatically.
- Sending shows the question in the doctor's **Patient questions** tab (stored server-side, so it works across browsers) and emails the doctor. Doctors can mark as seen or reply; the patient sees the reply.
- Without `SMTP_*` settings, emails go to a demo outbox (`.data/outbox.json`). Email is not a secure channel: before real use, send a notification only, or use a compliant messaging service.
- The browser never sees doctor email addresses or the API key. Limits: 20 chat messages per patient per 10 minutes.

**Quota.** The free Groq tier on this key allows about 100 requests per day and 8,000 tokens per minute. Extraction uses one request per patient; the chat uses one per message.

**Privacy.** Chart text and chat messages are sent to Groq. That is fine for synthetic data only. Real patient data would need a BAA with the vendor first.
- Questions, replies, the extraction cache, and the email outbox live in `.data/` (JSON files, gitignored).
- Bookings, messages, and the audit log are still stored in browser localStorage (demo only).

## Not production-ready

No database, no real calendar, no HIPAA controls, no clinician-reviewed content, and no image viewer. AI answers are not clinically validated. No PDF upload yet (charts are text fixtures).
