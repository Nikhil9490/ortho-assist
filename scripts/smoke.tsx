import { renderToString } from "react-dom/server";
import { patients } from "../lib/data/patients";
import { AppProvider } from "../lib/store";
import PriorAuth from "../components/PriorAuth";
import Imaging from "../components/Imaging";
import Medicines from "../components/Medicines";
import Guidance from "../components/Guidance";
import Emergency from "../components/Emergency";
import Appointments from "../components/Appointments";
import Messages from "../components/Messages";
import Audit from "../components/Audit";
import Assistant from "../components/Assistant";
import Questions from "../components/Questions";
import type { QuestionNote } from "../lib/chat";
import Login from "../components/Login";

// Server-render every tab for every patient (as doctor and as patient) to catch runtime
// errors and check that key safety content shows for the right people.
let failures = 0;
let renders = 0;
const must = (label: string, html: string, text: string, want = true) => {
  const ok = html.includes(text) === want;
  if (!ok) {
    failures++;
    console.log(`FAIL  ${label}: ${want ? "should contain" : "should omit"} "${text}"`);
  }
};

const sample: QuestionNote = {
  id: "n1", patientId: "p1", patientName: "Test Patient", doctorId: "raman", text: "Can I swim?", urgency: "soon",
  aiAnswer: "Gentle swimming is often fine, but ask your doctor.", status: "sent", createdAt: "2026-12-14 10:00:00", origin: "ai",
};
const URGENT = new Set(["p3", "p14"]); // red-flag patients
const UNVERIFIED = new Set(["p2"]); // fabricated citation
const DUP_NSAID = new Set(["p1"]); // two NSAIDs listed

for (const p of patients) {
  for (const role of ["doctor", "patient"] as const) {
    const tabs = {
      authorization: <PriorAuth patient={p} />,
      imaging: <Imaging patient={p} role={role} />,
      medicines: <Medicines patient={p} />,
      guidance: <Guidance patient={p} />,
      emergency: <Emergency />,
      appointments: <Appointments patient={p} role={role} />,
      messages: <Messages patient={p} role={role} />,
      audit: <Audit />,
      assistant: <Assistant patient={p} notes={[{ ...sample, status: "noted" }]} doctor="Dr. Test" refresh={async () => undefined} />,
      questions: <Questions notes={[sample]} loaded refresh={async () => undefined} />,
    };
    for (const [name, el] of Object.entries(tabs)) {
      const html = renderToString(
        <AppProvider actor="Test User">{el}</AppProvider>,
      );
      renders++;
      if (html.length < 200) {
        failures++;
        console.log(`FAIL  ${p.id}/${role}/${name}: suspiciously short output`);
      }
      if (name === "authorization" && role === "doctor") {
        must(`${p.id}/authorization`, html, "Urgent: red-flag finding", URGENT.has(p.id));
        must(`${p.id}/authorization`, html, "unverified citation excluded", UNVERIFIED.has(p.id));
      }
      if (name === "medicines") {
        must(`${p.id}/medicines`, html, "More than one anti-inflammatory", DUP_NSAID.has(p.id));
      }
      if (name === "appointments") {
        const key = role === "patient" ? "Do not wait for a routine appointment" : "Do not book a routine slot";
        must(`${p.id}/${role}/appointments`, html, key, URGENT.has(p.id));
      }
      if (name === "guidance") {
        must(`${p.id}/guidance`, html, "Do not wait for a routine appointment or insurance approval", URGENT.has(p.id));
        must(`${p.id}/guidance`, html, "Draft content pending clinician review", true);
      }
      if (name === "assistant") {
        must(`${p.id}/${role}/assistant`, html, "AI suggestion", true);
        must(`${p.id}/${role}/assistant`, html, "not medical advice", true);
        must(`${p.id}/${role}/assistant`, html, "Send to doctor", true);
      }
      if (name === "questions") {
        must(`${p.id}/${role}/questions`, html, "AI suggestion shown to patient", true);
        must(`${p.id}/${role}/questions`, html, "Can I swim?", true);
      }
      if (name === "messages" && role === "patient") {
        must(`${p.id}/patient/messages`, html, "Physical therapy clinic", false);
      }
      if (name === "imaging" && role === "patient") {
        must(`${p.id}/patient/imaging`, html, "Request X-ray", false);
      }
    }
  }
}

const loginHtml = renderToString(<Login onSuccess={() => undefined} />);
renders++;
must("login", loginHtml, "Sign in");
must("login", loginHtml, 'type="password"');

console.log(failures ? `\n${failures} failure(s) in ${renders} renders` : `smoke test passed (${renders} renders)`);
if (failures) process.exit(1);
