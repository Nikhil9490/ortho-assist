// Offline checks (no network, no server) for the safety logic around the AI features:
// emergency screening, the dose guard, model-output validation, extraction validation,
// and the questions inbox access rules. Run: npm run chat-check
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { patients } from "../lib/data/patients";
import { parseExtraction } from "../lib/extract";
import { evaluatePolicy } from "../lib/rules";
import { policyFor } from "../lib/data/policies";
import { buildSystemPrompt, doseGuard, emergencyScreen, parseChatOutput } from "../lib/chat";

let checks = 0;
let failures = 0;
function check(label: string, got: unknown, want: unknown) {
  checks++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok ? "" : `  (got ${JSON.stringify(got)}, want ${JSON.stringify(want)})`}`);
}

async function main() {
  // Keep the demo's real .data folder untouched.
  process.chdir(mkdtempSync(path.join(tmpdir(), "ortho-check-")));

  console.log("\n== emergency screen");
  const emerg = [
    "I can't pee since this morning",
    "I have numbness in my groin area",
    "I lost control of my bladder last night",
    "I have chest pain and shortness of breath",
    "my calf is swollen and hot after surgery",
    "the bone is sticking out of my skin",
    "my foot looks pale and blue",
    "I fainted after the exercise",
    "I want to kill myself",
  ];
  for (const t of emerg) check(`flags: ${t}`, emergencyScreen(t) !== null, true);
  const calm = [
    "How long should I rest my back?",
    "I have no trouble urinating, just back pain",
    "Can I take a short walk every day?",
    "I have a faint ache in my knee",
    "my calf hurts when I walk",
    "my hands are cold today",
    "No bladder problems, I only wanted to ask about stretching",
    "Is it okay to sit for two hours?",
  ];
  for (const t of calm) check(`does not flag: ${t}`, emergencyScreen(t), null);

  console.log("\n== dose guard");
  const p1 = patients.find((p) => p.id === "p1")!; // chart: naproxen 500 mg, ibuprofen 200 mg
  check("chart dose allowed", doseGuard("Your chart lists naproxen 500 mg twice daily.", p1).ok, true);
  check("chart dose, spacing differs", doseGuard("You are on 500mg.", p1).ok, true);
  check("invented dose blocked", doseGuard("You could take 800 mg of ibuprofen.", p1).ok, false);
  check("another dose blocked", doseGuard("Try 1000 mg paracetamol", p1).ok, false);
  check("no dose is fine", doseGuard("Gentle walking usually helps.", p1).ok, true);

  console.log("\n== model output validation (chat)");
  check(
    "valid output parsed",
    parseChatOutput('{"answer":"Rest.","questions":[{"text":"How long to rest?","urgency":"soon"}]}'),
    { answer: "Rest.", questions: [{ text: "How long to rest?", urgency: "soon" }] },
  );
  check(
    "unknown urgency becomes routine",
    parseChatOutput('{"answer":"Hi","questions":[{"text":"q","urgency":"critical!!"}]}').questions[0].urgency,
    "routine",
  );
  check("max 3 questions", parseChatOutput(JSON.stringify({ answer: "a", questions: Array.from({ length: 6 }, (_, i) => ({ text: `q${i}`, urgency: "routine" })) })).questions.length, 3);
  let threw = false;
  try { parseChatOutput("not json"); } catch { threw = true; }
  check("non-JSON rejected", threw, true);
  threw = false;
  try { parseChatOutput('{"answer":""}'); } catch { threw = true; }
  check("empty answer rejected", threw, true);

  console.log("\n== system prompt scope");
  const prompt = buildSystemPrompt(p1);
  check("includes own name", prompt.includes("Maria Alvarez"), true);
  check("excludes other patients", patients.filter((p) => p.id !== "p1").some((p) => prompt.includes(p.name)), false);

  console.log("\n== extraction validation (a model that misbehaves)");
  const doc1 = p1.docs[0].id;
  const raw = JSON.stringify({
    facts: [
      { key: "dx_code", value: "M54.16", doc: p1.docs[2].id, page: 1, quote: "Lumbar radiculopathy (M54.16)" }, // good
      { key: "made_up_key", value: true, doc: doc1, page: 1, quote: "positive straight leg raise" }, // key not allowed
      { key: "radicular_signs", value: true, doc: "no-such-doc", page: 1, quote: "positive straight leg raise" }, // doc not found
      { key: "radicular_signs", value: true, doc: doc1, page: 9, quote: "positive straight leg raise" }, // page out of range
      { key: "symptom_duration_weeks", value: "nine", doc: doc1, page: 1, quote: "about 3 weeks ago" }, // wrong type
      { key: "conservative_therapy_weeks", value: 12, doc: doc1, page: 1, quote: "Eight weeks of acupuncture" }, // fabricated quote: kept, but rules reject it
    ],
  });
  const ex = parseExtraction(raw, p1);
  check("only plausible rows kept", ex.facts.map((f) => f.key), ["dx_code", "conservative_therapy_weeks"]);
  check("bad rows reported as dropped", ex.dropped.length, 4);
  const withFake = evaluatePolicy(policyFor(p1.requestedServiceId), { ...p1, facts: ex.facts });
  check("fabricated quote does not count as met", withFake.required.find((r) => r.criterion.id === "dx")?.status, "met");
  const therapy = withFake.pathways.find((x) => x.pathway.id === "B")!.results.find((r) => r.criterion.id === "B3")!;
  check("fabricated therapy fact is unverified, status missing", [therapy.status, therapy.unverified.length], ["missing", 1]);
  threw = false;
  try { parseExtraction("garbage", p1); } catch { threw = true; }
  check("non-JSON extraction rejected", threw, true);

  console.log("\n== questions inbox access rules");
  const inbox = await import("../lib/server/inbox");
  const alvarez = patients.find((p) => p.id === "p1")!; // Dr. Raman
  const okafor = patients.find((p) => p.id === "p2")!; // Dr. Weiss
  const mk = (text: string, urgency: "routine" | "urgent" = "routine") => ({ text, urgency, aiAnswer: "AI text", origin: "ai" as const });

  const a = await inbox.addNotes(alvarez, [mk("How long will recovery take?"), mk("Can I swim?")], (n) => n.urgency === "urgent");
  const b = await inbox.addNotes(okafor, [mk("Knee clicks. Is that bad?")], () => false);
  check("created as noted (private)", [a.length, a.every((n) => n.status === "noted"), b.length], [2, true, 1]);
  check("duplicate question not added twice", (await inbox.addNotes(alvarez, [mk("how long will recovery take")], () => false)).length, 0);
  check("doctor sees nothing before patient sends", (await inbox.notesForDoctor("raman")).length, 0);
  check("patient sees own notes only", (await inbox.notesForPatient("p1")).length, 2);
  check("other patient sees none of p1", (await inbox.notesForPatient("p2")).every((n) => n.patientId === "p2"), true);

  const urgent = await inbox.addNotes(alvarez, [mk("My leg suddenly went numb", "urgent")], (n) => n.urgency === "urgent");
  check("urgent auto-sent", urgent[0].status, "sent");
  check("doctor sees urgent first", (await inbox.notesForDoctor("raman"))[0].text, "My leg suddenly went numb");

  const sent = await inbox.sendNotes("p2", [a[0].id]); // p2 tries to send p1's note
  check("cannot send another patient's note", sent.length, 0);
  check("p1 note still unsent", (await inbox.notesForPatient("p1")).find((n) => n.id === a[0].id)?.status, "noted");
  const sentOk = await inbox.sendNotes("p1", "all");
  check("patient sends own notes", sentOk.length, 2);
  check("doctor Raman sees 3", (await inbox.notesForDoctor("raman")).length, 3);
  check("doctor Weiss sees none of them", (await inbox.notesForDoctor("weiss")).length, 0);

  check("wrong doctor cannot reply", await inbox.doctorUpdate("weiss", a[0].id, { status: "answered", reply: "hi" }), null);
  const replied = await inbox.doctorUpdate("raman", a[0].id, { status: "answered", reply: "About 6 weeks." });
  check("right doctor replies", [replied?.status, replied?.doctorReply], ["answered", "About 6 weeks."]);
  check("cannot delete after sending", await inbox.deleteUnsent("p1", a[0].id), false);
  const unsentDelete = (await inbox.addNotes(alvarez, [mk("Temporary question")], () => false))[0];
  check("can delete own unsent note", await inbox.deleteUnsent("p1", unsentDelete.id), true);
  check("cannot delete another patient's unsent note",
    await inbox.deleteUnsent("p1", (await inbox.addNotes(okafor, [mk("Weiss patient private")], () => false))[0].id), false);
  check("doctor cannot touch an unsent note", await inbox.doctorUpdate("weiss", (await inbox.notesForPatient("p2")).find((n) => n.status === "noted")!.id, { status: "reviewed" }), null);

  console.log("\n== doctor email");
  const { composeDoctorEmail, doctorAddress } = await import("../lib/server/mailer");
  const mail = composeDoctorEmail("raman", urgent);
  check("urgent subject marked", mail.subject.startsWith("URGENT: "), true);
  check("email labels AI text as AI suggestion", mail.body.includes("AI suggestion"), true);
  check("recipient comes from server config", doctorAddress("raman").endsWith(".example") || !!process.env.DOCTOR_EMAIL_RAMAN, true);
  check("unknown doctor has no address", doctorAddress("nobody"), "");
  const nasty = composeDoctorEmail("raman", [{ ...urgent[0], patientName: "Eve\r\nBcc: x@evil.test" }]);
  check("header injection stripped from subject", /[\r\n]/.test(nasty.subject), false);

  console.log(`\n${checks - failures}/${checks} checks passed`);
  if (failures) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
