import type { ConditionId, Doc, Fact, ImagingStudy, Medication, Patient } from "../types";

// ALL PATIENTS ARE SYNTHETIC. No real patient data belongs in this project.
// Doctor assignment: raman = p1,p3,p4,p5,p6   weiss = p2,p7,p8,p9,p10   khan = p11..p15

type DocSpec = [type: Doc["type"], title: string, date: string, text: string];
type FactSpec = [key: string, value: Fact["value"], docNumber: number, quote: string];
type MedSpec = [name: string, dose: string, source: "rx" | "otc", purpose: string, drugClass: Medication["drugClass"]];
type ImgSpec = [modality: ImagingStudy["modality"], bodyPart: string, date: string, impression: string];

interface Spec {
  id: string;
  name: string;
  age: number;
  sex: "F" | "M";
  providerId: "raman" | "weiss" | "khan";
  conditionId: ConditionId;
  complaint: string;
  service: string;
  docs: DocSpec[];
  facts: FactSpec[];
  meds: MedSpec[];
  imaging: ImgSpec[];
}

function build(s: Spec, index: number): Patient {
  return {
    id: s.id,
    name: s.name,
    age: s.age,
    sex: s.sex,
    payer: "Northwind Health (fictional)",
    planId: `NW-${String(10000 + ((index * 7919) % 90000)).padStart(5, "0")}`,
    providerId: s.providerId,
    conditionId: s.conditionId,
    complaint: s.complaint,
    requestedServiceId: s.service,
    requestDate: "2026-12-11",
    docs: s.docs.map(([type, title, date, text], i) => ({
      id: `${s.id}-d${i + 1}`,
      type,
      title,
      date,
      pages: [text],
    })),
    facts: s.facts.map(([key, value, docNumber, quote], i) => ({
      id: `${s.id}-f${i + 1}`,
      key,
      value,
      docId: `${s.id}-d${docNumber}`,
      page: 1,
      quote,
    })),
    meds: s.meds.map(([name, dose, source, purpose, drugClass]) => ({
      name,
      dose,
      source: source === "rx" ? "prescribed" : "OTC (patient-reported)",
      purpose,
      drugClass,
    })),
    imaging: s.imaging.map(([modality, bodyPart, date, impression], i) => ({
      id: `${s.id}-i${i + 1}`,
      modality,
      bodyPart,
      date,
      impression,
    })),
  };
}

const specs: Spec[] = [
  // ---------------------------------------------------------------- Dr. Raman (spine)
  {
    id: "p1",
    name: "Maria Alvarez",
    age: 52,
    sex: "F",
    providerId: "raman",
    conditionId: "lumbar-radiculopathy",
    complaint: "Low back pain radiating down the left leg for about 9 weeks",
    service: "lumbar-mri",
    docs: [
      ["visit note", "Orthopedic visit (initial)", "2026-10-14", "Date of visit: 2026-10-14. Chief complaint: low back pain radiating to the left posterior thigh and calf, onset about 3 weeks ago. No trauma. No bladder or bowel changes. Exam: positive straight leg raise on the left at 40 degrees; diminished sensation over the left L5 dermatome; strength 5/5. Plan: naproxen 500 mg twice daily with food for 4 weeks, referral to supervised physical therapy, activity modification."],
      ["PT note", "Physical therapy discharge summary", "2026-12-01", "Physical therapy discharge summary. Patient attended 12 sessions between 2026-10-20 and 2026-12-01. Completed 6 weeks of supervised physical therapy including directional preference exercises, core stabilization, and neural mobilization. Patient reports limited improvement in leg symptoms."],
      ["visit note", "Orthopedic follow-up", "2026-12-02", "Date of visit: 2026-12-02. Follow-up for lumbar radiculopathy. Symptoms have been present for roughly 9 weeks. Pain persists at 6/10 despite completed physical therapy and naproxen. Exam: left straight leg raise remains positive; persistent diminished sensation over the L5 dermatome. Assessment: Lumbar radiculopathy (M54.16). Plan: request MRI lumbar spine without contrast."],
    ],
    facts: [
      ["dx_code", "M54.16", 3, "Lumbar radiculopathy (M54.16)"],
      ["exam_date", "2026-12-02", 3, "Date of visit: 2026-12-02"],
      ["symptom_duration_weeks", 9, 3, "Symptoms have been present for roughly 9 weeks"],
      ["radicular_signs", true, 1, "positive straight leg raise on the left at 40 degrees"],
      ["conservative_therapy_weeks", 6, 2, "Completed 6 weeks of supervised physical therapy"],
      ["persistent_after_therapy", true, 3, "Pain persists at 6/10 despite completed physical therapy and naproxen"],
    ],
    meds: [
      ["Naproxen", "500 mg twice daily with food", "rx", "Anti-inflammatory pain relief", "NSAID"],
      ["Ibuprofen", "200 mg as needed", "otc", "Pain relief", "NSAID"],
    ],
    imaging: [["X-ray", "Lumbar spine", "2026-10-14", "Mild L4-L5 disc space narrowing. No acute fracture or malalignment."]],
  },
  {
    id: "p3",
    name: "Linda Chen",
    age: 67,
    sex: "F",
    providerId: "raman",
    conditionId: "back-pain-red-flag",
    complaint: "Low back pain for 3 weeks with new urinary difficulty and saddle-area numbness",
    service: "lumbar-mri",
    docs: [
      ["visit note", "Orthopedic visit", "2026-12-09", "Date of visit: 2026-12-09. Chief complaint: low back pain for 3 weeks. Since yesterday, new difficulty starting urination and numbness in the saddle area. No trauma. Exam: reduced perianal sensation; bilateral leg strength 4/5. Assessment: low back pain with possible cauda equina syndrome (M54.50). Plan: MRI lumbar spine."],
    ],
    facts: [
      ["dx_code", "M54.50", 1, "possible cauda equina syndrome (M54.50)"],
      ["exam_date", "2026-12-09", 1, "Date of visit: 2026-12-09"],
      ["symptom_duration_weeks", 3, 1, "low back pain for 3 weeks"],
      ["red_flag", "urinary difficulty and saddle-area numbness (possible cauda equina)", 1, "new difficulty starting urination and numbness in the saddle area"],
    ],
    meds: [["Lisinopril", "10 mg daily", "rx", "Blood pressure (not orthopedic)", "other"]],
    imaging: [],
  },
  {
    id: "p4",
    name: "Robert Hayes",
    age: 58,
    sex: "M",
    providerId: "raman",
    conditionId: "lumbar-radiculopathy",
    complaint: "Low back and right leg pain for 8 weeks; therapy records not on file",
    service: "lumbar-mri",
    docs: [
      ["visit note", "Orthopedic visit", "2026-11-20", "Date of visit: 2026-11-20. Chief complaint: right leg pain and low back pain for 8 weeks. Exam: positive straight leg raise on the right at 35 degrees; reduced right ankle reflex. Prior treatment: occasional over-the-counter ibuprofen; no physical therapy records available. Assessment: Lumbar radiculopathy (M54.16). Plan: MRI lumbar spine."],
    ],
    facts: [
      ["dx_code", "M54.16", 1, "Lumbar radiculopathy (M54.16)"],
      ["exam_date", "2026-11-20", 1, "Date of visit: 2026-11-20"],
      ["symptom_duration_weeks", 8, 1, "right leg pain and low back pain for 8 weeks"],
      ["radicular_signs", true, 1, "positive straight leg raise on the right at 35 degrees"],
    ],
    meds: [["Ibuprofen", "400 mg as needed", "otc", "Pain relief", "NSAID"]],
    imaging: [],
  },
  {
    id: "p5",
    name: "Priya Nair",
    age: 45,
    sex: "F",
    providerId: "raman",
    conditionId: "cervical-radiculopathy",
    complaint: "Neck pain with right arm tingling for about 10 weeks",
    service: "cervical-mri",
    docs: [
      ["visit note", "Orthopedic visit (initial)", "2026-10-08", "Date of visit: 2026-10-08. Chief complaint: neck pain radiating into the right arm with tingling in the thumb and index finger, onset about 2 weeks ago. Exam: positive Spurling test on the right; diminished sensation over the right C6 dermatome. Plan: naproxen course and referral to supervised physical therapy."],
      ["PT note", "Physical therapy discharge summary", "2026-11-28", "Physical therapy discharge summary. Completed 7 weeks of supervised physical therapy including cervical stabilization and nerve glides. Limited change in arm symptoms."],
      ["visit note", "Orthopedic follow-up", "2026-12-03", "Date of visit: 2026-12-03. Neck and right arm symptoms have been present for approximately 10 weeks. Pain persists at 5/10 despite completed physical therapy. Assessment: Cervical radiculopathy (M54.12). Plan: MRI cervical spine."],
    ],
    facts: [
      ["dx_code", "M54.12", 3, "Cervical radiculopathy (M54.12)"],
      ["exam_date", "2026-12-03", 3, "Date of visit: 2026-12-03"],
      ["symptom_duration_weeks", 10, 3, "symptoms have been present for approximately 10 weeks"],
      ["radicular_signs", true, 1, "positive Spurling test on the right"],
      ["conservative_therapy_weeks", 7, 2, "Completed 7 weeks of supervised physical therapy"],
      ["persistent_after_therapy", true, 3, "Pain persists at 5/10 despite completed physical therapy"],
    ],
    meds: [
      ["Naproxen", "500 mg twice daily with food", "rx", "Anti-inflammatory pain relief", "NSAID"],
      ["Acetaminophen", "500 mg as needed", "otc", "Pain relief", "analgesic"],
    ],
    imaging: [["X-ray", "Cervical spine", "2026-10-08", "Mild C5-C6 disc space narrowing. Normal alignment."]],
  },
  {
    id: "p6",
    name: "Thomas Brennan",
    age: 71,
    sex: "M",
    providerId: "raman",
    conditionId: "cervical-radiculopathy",
    complaint: "Neck and left arm pain after therapy; last exam is out of date",
    service: "cervical-mri",
    docs: [
      ["visit note", "Orthopedic visit", "2026-09-04", "Date of visit: 2026-09-04. Neck pain radiating into the left arm; symptoms have been present for 8 weeks. Exam: positive Spurling test on the left; reduced left biceps strength. Assessment: Cervical radiculopathy (M54.12). Plan: supervised physical therapy, then reassess."],
      ["PT note", "Physical therapy discharge summary", "2026-10-30", "Physical therapy discharge summary. Completed 8 weeks of supervised physical therapy. Patient reports no meaningful improvement in arm symptoms after therapy."],
    ],
    facts: [
      ["dx_code", "M54.12", 1, "Cervical radiculopathy (M54.12)"],
      ["exam_date", "2026-09-04", 1, "Date of visit: 2026-09-04"],
      ["symptom_duration_weeks", 8, 1, "symptoms have been present for 8 weeks"],
      ["radicular_signs", true, 1, "positive Spurling test on the left"],
      ["conservative_therapy_weeks", 8, 2, "Completed 8 weeks of supervised physical therapy"],
      ["persistent_after_therapy", true, 2, "no meaningful improvement in arm symptoms after therapy"],
    ],
    meds: [
      ["Meloxicam", "7.5 mg daily", "rx", "Anti-inflammatory pain relief", "NSAID"],
      ["Amlodipine", "5 mg daily", "rx", "Blood pressure (not orthopedic)", "other"],
    ],
    imaging: [],
  },

  // ---------------------------------------------------------------- Dr. Weiss (sports and knee)
  {
    id: "p2",
    name: "James Okafor",
    age: 34,
    sex: "M",
    providerId: "weiss",
    conditionId: "meniscal-injury",
    complaint: "Right knee pain with catching and locking after a soccer injury",
    service: "knee-mri",
    docs: [
      ["visit note", "Sports medicine visit", "2026-12-04", "Date of visit: 2026-12-04. Chief complaint: right knee pain after a twisting injury playing soccer 12 days ago. Reports a catching and locking sensation when climbing stairs. Exam: mild effusion; tenderness along the medial joint line; range of motion 0 to 120 degrees; ligaments stable. Relative rest, ice, and a knee brace for the past 1 week. Assessment: suspected medial meniscus tear, right knee (S83.241A). Plan: MRI right knee; X-ray not yet obtained."],
    ],
    facts: [
      ["dx_code", "S83.241A", 1, "suspected medial meniscus tear, right knee (S83.241A)"],
      ["exam_date", "2026-12-04", 1, "Date of visit: 2026-12-04"],
      ["acute_injury", true, 1, "twisting injury playing soccer 12 days ago"],
      ["mechanical_symptoms", true, 1, "catching and locking sensation"],
      ["conservative_therapy_weeks", 1, 1, "Relative rest, ice, and a knee brace for the past 1 week"],
      // Deliberately unsupported: simulates a model hallucination. The quote is not in the note,
      // so citation verification must reject it.
      ["positive_knee_exam", true, 1, "McMurray test positive at the medial joint line"],
    ],
    meds: [["Ibuprofen", "400 mg as needed", "otc", "Pain relief", "NSAID"]],
    imaging: [],
  },
  {
    id: "p7",
    name: "Sophie Laurent",
    age: 28,
    sex: "F",
    providerId: "weiss",
    conditionId: "acl-injury",
    complaint: "Left knee swelling and instability after landing from a jump",
    service: "knee-mri",
    docs: [
      ["visit note", "Sports medicine visit", "2026-12-01", "Date of visit: 2026-12-01. Chief complaint: left knee pain and swelling after landing awkwardly from a jump 10 days ago, with a pop felt at the time. Exam: moderate effusion; positive Lachman test on the left; anterior drawer positive. Knee X-ray 2026-12-01 shows no fracture. Assessment: suspected anterior cruciate ligament tear, left knee (S83.512A). Plan: MRI left knee."],
    ],
    facts: [
      ["dx_code", "S83.512A", 1, "suspected anterior cruciate ligament tear, left knee (S83.512A)"],
      ["exam_date", "2026-12-01", 1, "Date of visit: 2026-12-01"],
      ["acute_injury", true, 1, "after landing awkwardly from a jump 10 days ago"],
      ["xray_done", true, 1, "Knee X-ray 2026-12-01 shows no fracture"],
      ["positive_knee_exam", true, 1, "positive Lachman test on the left"],
    ],
    meds: [["Acetaminophen", "500 mg as needed", "otc", "Pain relief", "analgesic"]],
    imaging: [["X-ray", "Left knee", "2026-12-01", "No fracture or dislocation. Joint effusion present."]],
  },
  {
    id: "p8",
    name: "Derek Williams",
    age: 41,
    sex: "M",
    providerId: "weiss",
    conditionId: "rotator-cuff",
    complaint: "Right shoulder pain with overhead activity for 10 weeks",
    service: "shoulder-mri",
    docs: [
      ["visit note", "Sports medicine visit", "2026-11-30", "Date of visit: 2026-11-30. Chief complaint: right shoulder pain with overhead activity for 10 weeks, worse at night. Exam: positive empty-can test with weakness on resisted abduction; painful arc 70 to 120 degrees. Completed 8 weeks of supervised physical therapy with minimal relief. Shoulder X-ray 2026-11-30 shows no fracture or arthritis. Assessment: suspected rotator cuff tear, right shoulder (M75.101). Plan: MRI right shoulder."],
    ],
    facts: [
      ["dx_code", "M75.101", 1, "suspected rotator cuff tear, right shoulder (M75.101)"],
      ["exam_date", "2026-11-30", 1, "Date of visit: 2026-11-30"],
      ["symptom_duration_weeks", 10, 1, "overhead activity for 10 weeks"],
      ["conservative_therapy_weeks", 8, 1, "Completed 8 weeks of supervised physical therapy"],
      ["xray_done", true, 1, "Shoulder X-ray 2026-11-30 shows no fracture or arthritis"],
      ["positive_shoulder_exam", true, 1, "positive empty-can test with weakness on resisted abduction"],
    ],
    meds: [["Naproxen", "500 mg twice daily with food", "rx", "Anti-inflammatory pain relief", "NSAID"]],
    imaging: [["X-ray", "Right shoulder", "2026-11-30", "No fracture. No significant degenerative change."]],
  },
  {
    id: "p9",
    name: "Aisha Rahman",
    age: 36,
    sex: "F",
    providerId: "weiss",
    conditionId: "rotator-cuff",
    complaint: "Left shoulder pain for 3 weeks after starting a gym routine",
    service: "shoulder-mri",
    docs: [
      ["visit note", "Sports medicine visit", "2026-12-08", "Date of visit: 2026-12-08. Chief complaint: left shoulder pain for 3 weeks after starting a new gym routine. Exam: tenderness over the anterior shoulder; full range of motion; strength 5/5. Assessment: pain in left shoulder (M25.512). Plan: rest and activity modification; patient asks about MRI."],
    ],
    facts: [
      ["dx_code", "M25.512", 1, "pain in left shoulder (M25.512)"],
      ["exam_date", "2026-12-08", 1, "Date of visit: 2026-12-08"],
      ["symptom_duration_weeks", 3, 1, "left shoulder pain for 3 weeks"],
    ],
    meds: [["Ibuprofen", "200 mg as needed", "otc", "Pain relief", "NSAID"]],
    imaging: [],
  },
  {
    id: "p10",
    name: "Kevin O'Neill",
    age: 19,
    sex: "M",
    providerId: "weiss",
    conditionId: "meniscal-injury",
    complaint: "Left knee giving way and locking for 6 weeks after a rugby tackle",
    service: "knee-mri",
    docs: [
      ["visit note", "Sports medicine visit", "2026-11-25", "Date of visit: 2026-11-25. Chief complaint: left knee giving way and locking episodes for 6 weeks after a rugby tackle. Completed 5 weeks of physical therapy and bracing without resolution. Knee X-ray 2026-11-18 normal. Assessment: possible meniscus tear, left knee (S83.242A). Plan: MRI left knee."],
    ],
    facts: [
      ["dx_code", "S83.242A", 1, "possible meniscus tear, left knee (S83.242A)"],
      ["exam_date", "2026-11-25", 1, "Date of visit: 2026-11-25"],
      ["acute_injury", true, 1, "after a rugby tackle"],
      ["mechanical_symptoms", true, 1, "giving way and locking episodes"],
      ["conservative_therapy_weeks", 5, 1, "Completed 5 weeks of physical therapy and bracing"],
      ["xray_done", true, 1, "Knee X-ray 2026-11-18 normal"],
    ],
    meds: [["Acetaminophen", "500 mg as needed", "otc", "Pain relief", "analgesic"]],
    imaging: [["X-ray", "Left knee", "2026-11-18", "Normal knee radiographs."]],
  },

  // ---------------------------------------------------------------- Dr. Khan (general orthopedics)
  {
    id: "p11",
    name: "Helen Park",
    age: 63,
    sex: "F",
    providerId: "khan",
    conditionId: "knee-osteoarthritis",
    complaint: "Right knee pain for 2 years, worse with stairs",
    service: "knee-mri",
    docs: [
      ["visit note", "Orthopedic visit", "2026-11-10", "Date of visit: 2026-11-10. Chief complaint: right knee pain for 2 years, worse with stairs and walking. No injury. No locking or catching. Exam: crepitus with range of motion; mild bony enlargement. Knee X-ray 2026-11-10 shows joint space narrowing and osteophytes. Assessment: primary osteoarthritis of the right knee (M17.11). Plan: weight management and physical therapy; MRI requested."],
    ],
    facts: [
      ["dx_code", "M17.11", 1, "primary osteoarthritis of the right knee (M17.11)"],
      ["exam_date", "2026-11-10", 1, "Date of visit: 2026-11-10"],
      ["xray_done", true, 1, "Knee X-ray 2026-11-10 shows joint space narrowing and osteophytes"],
    ],
    meds: [
      ["Celecoxib", "200 mg daily", "rx", "Anti-inflammatory pain relief", "NSAID"],
      ["Acetaminophen", "650 mg as needed", "otc", "Pain relief", "analgesic"],
    ],
    imaging: [["X-ray", "Right knee", "2026-11-10", "Joint space narrowing and marginal osteophytes consistent with osteoarthritis."]],
  },
  {
    id: "p12",
    name: "George Mitchell",
    age: 55,
    sex: "M",
    providerId: "khan",
    conditionId: "rotator-cuff",
    complaint: "Left shoulder weakness after a fall onto an outstretched arm",
    service: "shoulder-mri",
    docs: [
      ["visit note", "Orthopedic visit", "2026-12-02", "Date of visit: 2026-12-02. Chief complaint: left shoulder pain and weakness after falling onto an outstretched arm 9 days ago. Exam: unable to lift arm above shoulder height; positive drop-arm test. Shoulder X-ray 2026-12-02 shows no fracture. Assessment: suspected rotator cuff tear, left shoulder (M75.102). Plan: MRI left shoulder."],
    ],
    facts: [
      ["dx_code", "M75.102", 1, "suspected rotator cuff tear, left shoulder (M75.102)"],
      ["exam_date", "2026-12-02", 1, "Date of visit: 2026-12-02"],
      ["acute_injury", true, 1, "after falling onto an outstretched arm 9 days ago"],
      ["xray_done", true, 1, "Shoulder X-ray 2026-12-02 shows no fracture"],
      ["positive_shoulder_exam", true, 1, "positive drop-arm test"],
    ],
    meds: [["Acetaminophen", "1000 mg as needed", "otc", "Pain relief", "analgesic"]],
    imaging: [["X-ray", "Left shoulder", "2026-12-02", "No acute fracture or dislocation."]],
  },
  {
    id: "p13",
    name: "Nadia Hussain",
    age: 48,
    sex: "F",
    providerId: "khan",
    conditionId: "lumbar-radiculopathy",
    complaint: "Low back pain radiating to the left foot for 11 weeks",
    service: "lumbar-mri",
    docs: [
      ["PT note", "Physical therapy discharge summary", "2026-10-30", "Physical therapy discharge summary. Completed 7 weeks of supervised physical therapy including core stabilization and nerve mobilization."],
      ["visit note", "Orthopedic visit", "2026-11-05", "Date of visit: 2026-11-05. Chief complaint: low back pain radiating to the left foot for 11 weeks. Exam: positive straight leg raise on the left at 45 degrees; reduced great toe extension strength. Assessment: Lumbar radiculopathy (M54.16). Plan: MRI lumbar spine."],
    ],
    facts: [
      ["dx_code", "M54.16", 2, "Lumbar radiculopathy (M54.16)"],
      ["exam_date", "2026-11-05", 2, "Date of visit: 2026-11-05"],
      ["symptom_duration_weeks", 11, 2, "radiating to the left foot for 11 weeks"],
      ["radicular_signs", true, 2, "positive straight leg raise on the left at 45 degrees"],
      ["conservative_therapy_weeks", 7, 1, "Completed 7 weeks of supervised physical therapy"],
    ],
    meds: [["Cyclobenzaprine", "5 mg at bedtime", "rx", "Muscle relaxant", "other"]],
    imaging: [],
  },
  {
    id: "p14",
    name: "Margaret Doyle",
    age: 74,
    sex: "F",
    providerId: "khan",
    conditionId: "spine-fracture-suspected",
    complaint: "Severe back pain after a fall; history of osteoporosis",
    service: "lumbar-mri",
    docs: [
      ["visit note", "Orthopedic visit", "2026-12-10", "Date of visit: 2026-12-10. Chief complaint: sudden severe back pain after a fall from standing height 2 days ago. History of osteoporosis. Exam: marked midline tenderness at L1; unable to stand upright because of pain; no leg weakness. Assessment: suspected lumbar vertebral compression fracture (S32.010A). Plan: MRI lumbar spine."],
    ],
    facts: [
      ["dx_code", "S32.010A", 1, "suspected lumbar vertebral compression fracture (S32.010A)"],
      ["exam_date", "2026-12-10", 1, "Date of visit: 2026-12-10"],
      ["red_flag", "suspected vertebral compression fracture after a fall", 1, "suspected lumbar vertebral compression fracture"],
    ],
    meds: [
      ["Alendronate", "70 mg weekly", "rx", "Bone density (osteoporosis)", "other"],
      ["Calcium with vitamin D", "daily", "otc", "Bone health", "other"],
    ],
    imaging: [],
  },
  {
    id: "p15",
    name: "Samuel Ortiz",
    age: 52,
    sex: "M",
    providerId: "khan",
    conditionId: "cervical-radiculopathy",
    complaint: "Recurrent neck and left arm pain; prior neck fusion in 2019",
    service: "cervical-mri",
    docs: [
      ["visit note", "Orthopedic visit", "2026-11-18", "Date of visit: 2026-11-18. Chief complaint: recurrent neck and left arm pain for 3 weeks. History of anterior cervical discectomy and fusion at C5-C6 in 2019. Exam: positive Spurling test on the left. Assessment: cervical radiculopathy, recurrent (M54.12). Plan: MRI cervical spine."],
    ],
    facts: [
      ["dx_code", "M54.12", 1, "cervical radiculopathy, recurrent (M54.12)"],
      ["exam_date", "2026-11-18", 1, "Date of visit: 2026-11-18"],
      ["symptom_duration_weeks", 3, 1, "arm pain for 3 weeks"],
      ["radicular_signs", true, 1, "positive Spurling test on the left"],
      ["surgery_planned_or_prior", "prior ACDF at C5-C6 (2019)", 1, "anterior cervical discectomy and fusion at C5-C6 in 2019"],
    ],
    meds: [["Gabapentin", "300 mg at night", "rx", "Nerve pain", "other"]],
    imaging: [],
  },
];

export const patients: Patient[] = specs.map(build);
