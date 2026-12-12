export type Status = "met" | "partial" | "missing";

/** What the browser is told about the logged-in user. Never includes credentials. */
export interface SessionUser {
  role: "doctor" | "patient";
  name: string;
  doctorId?: string;
  patientId?: string;
}

export interface Doc {
  id: string;
  type: "visit note" | "PT note" | "imaging report" | "medication list";
  title: string;
  date: string; // YYYY-MM-DD
  pages: string[];
}

/** A fact extracted from a document. Always carries a citation (docId, page, quote). */
export interface Fact {
  id: string;
  key: string;
  value: string | number | boolean;
  docId: string;
  page: number; // 1-based
  quote: string;
}

export interface Medication {
  name: string;
  dose: string;
  source: "prescribed" | "OTC (patient-reported)";
  purpose: string;
  drugClass: "NSAID" | "analgesic" | "other";
}

export interface ImagingStudy {
  id: string;
  modality: "X-ray" | "MRI" | "CT";
  bodyPart: string;
  date: string;
  impression: string;
}

export type ConditionId =
  | "lumbar-radiculopathy"
  | "cervical-radiculopathy"
  | "meniscal-injury"
  | "acl-injury"
  | "knee-osteoarthritis"
  | "rotator-cuff"
  | "back-pain-red-flag"
  | "spine-fracture-suspected";

export interface Patient {
  id: string;
  name: string;
  age: number;
  sex: "F" | "M";
  payer: string;
  planId: string;
  providerId: string;
  conditionId: ConditionId;
  complaint: string;
  requestedServiceId: string;
  requestDate: string;
  docs: Doc[];
  facts: Fact[];
  meds: Medication[];
  imaging: ImagingStudy[];
}

export type Op = "exists" | "true" | "gte" | "withinDays";
export type Recipient = "doctor" | "pt" | "radiology";

export interface Criterion {
  id: string;
  label: string;
  fact: string;
  op: Op;
  value?: number;
  /** Sentence used in the letter when the criterion is met. {value} is replaced. */
  phrase: string;
  /** What staff should do if this is missing or only partly met. */
  action: { text: string; to: Recipient };
}

export interface Pathway {
  id: string;
  label: string;
  criteria: Criterion[];
}

export interface Policy {
  id: string;
  service: string;
  cpt: string;
  payerNote: string;
  required: Criterion[];
  pathways: Pathway[];
}

export interface CriterionResult {
  criterion: Criterion;
  status: Status;
  /** Verified facts that support (or partly support) the criterion. */
  facts: Fact[];
  /** Facts whose quote could not be found in the source: excluded from matching. */
  unverified: Fact[];
}

export interface PathwayResult {
  pathway: Pathway;
  status: Status;
  results: CriterionResult[];
}

export interface PolicyResult {
  policy: Policy;
  required: CriterionResult[];
  pathways: PathwayResult[];
  bestPathway: PathwayResult;
  /** All required criteria met and at least one pathway fully met. */
  ready: boolean;
  gaps: CriterionResult[];
  /** A verified red-flag fact is documented: may need emergency evaluation. */
  urgentFlag: Fact | null;
  unverifiedCount: number;
}
