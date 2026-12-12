import type { Criterion, Op, Pathway, Policy, Recipient } from "../types";

// FICTIONAL, simplified payer policies for the prototype.
// They are illustrative only and are not real clinical or coverage guidance.

function c(
  id: string,
  label: string,
  fact: string,
  op: Op,
  phrase: string,
  action: string,
  to: Recipient,
  value?: number,
): Criterion {
  return { id, label, fact, op, value, phrase, action: { text: action, to } };
}

const dx = c("dx", "Diagnosis code documented", "dx_code", "exists", "Diagnosis: {value}.", "Ask the provider to document a diagnosis code.", "doctor");
const exam = c("exam", "Exam within the last 60 days", "exam_date", "withinDays", "Most recent examination: {value}.", "Schedule or document a current exam (within 60 days).", "doctor", 60);

const xray = (id: string) =>
  c(id, "Plain X-ray completed", "xray_done", "true", "Plain-film X-ray completed.", "Obtain an X-ray, or request the existing report.", "radiology");
const acute = (id: string, what: string) =>
  c(id, "Acute injury documented", "acute_injury", "true", `Acute ${what} injury documented.`, "Provider should document the mechanism and date of injury.", "doctor");

/** Spine pathways shared by lumbar and cervical policies. */
function spinePathways(redFlagLabel: string, surgeryLabel: string): Pathway[] {
  return [
    {
      id: "A",
      label: "A. Red-flag finding",
      criteria: [
        c("A1", redFlagLabel, "red_flag", "exists", "Red-flag finding documented: {value}.", "Provider must document the red-flag finding if present.", "doctor"),
      ],
    },
    {
      id: "B",
      label: "B. Radiculopathy with failed conservative care",
      criteria: [
        c("B1", "Symptoms for at least 6 weeks", "symptom_duration_weeks", "gte", "Symptoms have been present for {value} weeks.", "Provider should document symptom onset and duration.", "doctor", 6),
        c("B2", "Radicular signs on exam or history", "radicular_signs", "true", "Radicular signs documented on examination.", "Provider should document neurological exam findings.", "doctor"),
        c("B3", "At least 6 weeks of conservative therapy", "conservative_therapy_weeks", "gte", "Conservative therapy completed for {value} weeks.", "Request physical therapy records from the PT clinic.", "pt", 6),
        c("B4", "Symptoms persist after therapy", "persistent_after_therapy", "true", "Symptoms persist despite conservative therapy.", "Provider should document a post-therapy reassessment.", "doctor"),
      ],
    },
    {
      id: "C",
      label: "C. Surgical planning or prior surgery",
      criteria: [
        c("C1", surgeryLabel, "surgery_planned_or_prior", "exists", "Surgical history or plan: {value}.", "Provider should document surgical history or plan.", "doctor"),
      ],
    },
  ];
}

export const policies: Policy[] = [
  {
    id: "lumbar-mri",
    service: "MRI lumbar spine without contrast",
    cpt: "72148",
    payerNote: "Fictional policy LS-01. Any one pathway must be fully met.",
    required: [dx, exam],
    pathways: spinePathways(
      "Red flag documented (cauda equina, cancer, infection, fracture, progressive deficit)",
      "Surgery planned or prior lumbar surgery documented",
    ),
  },
  {
    id: "cervical-mri",
    service: "MRI cervical spine without contrast",
    cpt: "72141",
    payerNote: "Fictional policy CS-01. Any one pathway must be fully met.",
    required: [dx, exam],
    pathways: spinePathways(
      "Red flag documented (myelopathy, cancer, infection, fracture, progressive deficit)",
      "Surgery planned or prior cervical surgery documented",
    ),
  },
  {
    id: "knee-mri",
    service: "MRI knee without contrast",
    cpt: "73721",
    payerNote: "Fictional policy KN-01. Any one pathway must be fully met.",
    required: [dx, exam],
    pathways: [
      {
        id: "A",
        label: "A. Acute injury with positive exam",
        criteria: [
          acute("A1", "knee"),
          xray("A2"),
          c("A3", "Positive internal-derangement exam (meniscal or ligament test)", "positive_knee_exam", "true", "Positive knee examination finding documented.", "Provider should document meniscal or ligament exam tests (for example McMurray, Lachman).", "doctor"),
        ],
      },
      {
        id: "B",
        label: "B. Mechanical symptoms after conservative care",
        criteria: [
          c("B1", "Mechanical symptoms (locking, catching, giving way)", "mechanical_symptoms", "true", "Mechanical symptoms (locking, catching, or giving way) documented.", "Provider should document mechanical symptoms.", "doctor"),
          c("B2", "At least 4 weeks of conservative therapy", "conservative_therapy_weeks", "gte", "Conservative therapy for {value} weeks.", "Document conservative care duration or request PT records.", "pt", 4),
          xray("B3"),
        ],
      },
    ],
  },
  {
    id: "shoulder-mri",
    service: "MRI shoulder without contrast",
    cpt: "73221",
    payerNote: "Fictional policy SH-01. Any one pathway must be fully met.",
    required: [dx, exam],
    pathways: [
      {
        id: "A",
        label: "A. Acute injury with positive exam",
        criteria: [
          acute("A1", "shoulder"),
          xray("A2"),
          c("A3", "Positive shoulder exam (weakness, drop-arm, or empty-can test)", "positive_shoulder_exam", "true", "Positive shoulder examination finding documented.", "Provider should document rotator cuff exam tests.", "doctor"),
        ],
      },
      {
        id: "B",
        label: "B. Persistent pain after conservative care",
        criteria: [
          c("B1", "Symptoms for at least 6 weeks", "symptom_duration_weeks", "gte", "Symptoms have been present for {value} weeks.", "Provider should document symptom onset and duration.", "doctor", 6),
          c("B2", "At least 6 weeks of conservative therapy", "conservative_therapy_weeks", "gte", "Conservative therapy completed for {value} weeks.", "Request physical therapy records from the PT clinic.", "pt", 6),
          xray("B3"),
          c("B4", "Positive shoulder exam (weakness, drop-arm, or empty-can test)", "positive_shoulder_exam", "true", "Positive shoulder examination finding documented.", "Provider should document rotator cuff exam tests.", "doctor"),
        ],
      },
    ],
  },
];

export const policyFor = (serviceId: string) =>
  policies.find((p) => p.id === serviceId)!;
