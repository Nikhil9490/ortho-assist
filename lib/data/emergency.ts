// CURATED STATIC CONTENT. The screening below is deterministic: no model is involved.
// DRAFT: must be reviewed by a licensed clinician before real-world use.

export interface RedFlag {
  id: string;
  group: string;
  label: string;
}

export const redFlags: RedFlag[] = [
  { id: "bladder", group: "Spine", label: "New trouble urinating, or loss of bladder or bowel control" },
  { id: "saddle", group: "Spine", label: "Numbness in the groin, genitals, or inner thighs (saddle area)" },
  { id: "weakness", group: "Spine", label: "Leg weakness that is rapidly getting worse" },
  { id: "open", group: "Injury", label: "Bone visible, or an open wound over a suspected fracture" },
  { id: "deform", group: "Injury", label: "Obvious deformity of a limb or joint after an injury" },
  { id: "circ", group: "Injury", label: "Limb or foot is cold, pale, blue, or numb after an injury" },
  { id: "weight", group: "Injury", label: "Cannot bear any weight after a significant fall or collision" },
  { id: "hotjoint", group: "Infection", label: "Hot, red, very swollen joint with fever or chills" },
  { id: "wound", group: "Infection", label: "Surgical wound with pus, spreading redness, and fever" },
  { id: "calf", group: "Clots", label: "Calf swelling or pain, especially after surgery or immobilization" },
  { id: "chest", group: "Clots", label: "Chest pain or sudden shortness of breath" },
];

export const whileWaiting: string[] = [
  "If a spinal injury is possible, keep the person still and do not move their neck or back.",
  "Cover an open wound with a clean dry dressing and apply gentle pressure to control bleeding.",
  "Do not try to straighten a deformed limb or push bone back in.",
  "Do not give food or drink in case surgery is needed.",
  "Bring a list of medicines and allergies.",
];
