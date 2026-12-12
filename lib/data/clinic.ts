export interface Doctor {
  id: string;
  name: string;
  focus: string;
}

export const doctors: Doctor[] = [
  { id: "raman", name: "Dr. Priya Raman", focus: "Spine" },
  { id: "weiss", name: "Dr. Daniel Weiss", focus: "Sports & knee" },
  { id: "khan", name: "Dr. Aisha Khan", focus: "General orthopedics" },
];

export const doctorName = (id: string) =>
  doctors.find((d) => d.id === id)?.name ?? id;

export const outsideRecipients = [
  { id: "pt", name: "Physical therapy clinic (records)" },
  { id: "radiology", name: "Radiology (imaging records)" },
];

export function recipientName(key: "doctor" | "pt" | "radiology", providerId: string) {
  if (key === "doctor") return doctorName(providerId);
  return outsideRecipients.find((r) => r.id === key)?.name ?? key;
}
