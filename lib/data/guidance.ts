import type { ConditionId } from "../types";

// CURATED STATIC CONTENT, NOT MODEL-GENERATED.
// DRAFT: must be reviewed and approved by a licensed orthopedic clinician before any patient sees it.

export interface Guidance {
  /** True when the condition needs emergency evaluation, not a routine visit. */
  urgent?: boolean;
  title: string;
  summary: string;
  precautions: string[];
  doList: string[];
  avoid: string[];
  diet: string[];
  seekUrgentCare: string[];
  questionsForDoctor: string[];
}

export const guidance: Record<ConditionId, Guidance> = {
  "lumbar-radiculopathy": {
    title: "Lumbar radiculopathy (pinched nerve in the lower back)",
    summary:
      "Irritation of a nerve root in the lower spine, often causing back pain with pain, tingling, or numbness down one leg. Many cases improve with time and exercise-based care.",
    precautions: [
      "Avoid prolonged bed rest; gentle movement is usually better than lying still.",
      "Avoid heavy lifting and repeated bending or twisting while symptoms are active.",
      "Change position at least every 30 minutes if you sit for long periods.",
      "Bend at the hips and knees when picking things up, and keep loads close to your body.",
    ],
    doList: [
      "Short walks as tolerated, building up gradually.",
      "Do the exercises your physical therapist gave you.",
      "Heat or ice for comfort, whichever feels better, with a cloth barrier.",
    ],
    avoid: [
      "Sudden twisting movements and high-impact activity until cleared.",
      "Sitting on soft low sofas for long periods.",
    ],
    diet: [
      "Eat a balanced diet with enough protein, calcium, and vitamin D to support bone and muscle health.",
      "Stay well hydrated through the day.",
      "Take prescribed anti-inflammatory medicines with food, and limit alcohol while taking them.",
      "A healthy body weight reduces load on the spine. No single food cures a pinched nerve.",
    ],
    seekUrgentCare: [
      "New loss of bladder or bowel control, or difficulty urinating.",
      "Numbness around the groin, genitals, or inner thighs (saddle area).",
      "Leg weakness that is getting rapidly worse.",
      "Severe back pain with fever, or after a significant fall or accident.",
    ],
    questionsForDoctor: [
      "What activity level is safe for me this week?",
      "How long should I expect symptoms to last?",
      "What result from the MRI would change my treatment?",
    ],
  },
  "meniscal-injury": {
    title: "Suspected meniscus injury (knee cartilage tear)",
    summary:
      "The meniscus is cushioning cartilage in the knee. Twisting injuries can tear it, causing pain, swelling, and catching or locking.",
    precautions: [
      "Avoid deep squatting, twisting, and pivoting on the injured knee.",
      "Use a brace or crutches only as your clinician instructed.",
      "Do not force a locked knee straight; get it assessed.",
    ],
    doList: [
      "Rest, ice (with a cloth barrier), and elevate the leg as directed.",
      "Gentle range-of-motion movement within comfort, if your clinician agrees.",
      "Keep appointments for imaging and follow-up.",
    ],
    avoid: [
      "Sports and running until a clinician clears you.",
      "Kneeling and prolonged stair climbing while painful.",
    ],
    diet: [
      "Eat enough protein, plus calcium, vitamin D, and vitamin C-rich foods to support tissue healing.",
      "Stay well hydrated.",
      "Take anti-inflammatory medicines with food; avoid taking more than one type unless a clinician says so.",
      "Avoid smoking and heavy alcohol use, which slow healing.",
    ],
    seekUrgentCare: [
      "Hot, red, very swollen knee with fever or chills.",
      "Calf pain or swelling, especially after reduced activity (possible blood clot).",
      "Foot that is cold, pale, blue, or numb.",
      "Visible deformity after a fall or collision, or inability to bear any weight.",
    ],
    questionsForDoctor: [
      "Do I need to avoid weight-bearing, and for how long?",
      "Could this heal without surgery?",
      "When can I return to sport?",
    ],
  },
  "cervical-radiculopathy": {
    title: "Cervical radiculopathy (pinched nerve in the neck)",
    summary:
      "Irritation of a nerve root in the neck, often causing neck pain with pain, tingling, or numbness into one arm or hand. Many cases improve with time and exercise-based care.",
    precautions: [
      "Avoid holding your neck in one position for long, such as looking down at a phone or laptop.",
      "Avoid heavy lifting and overhead reaching while symptoms are active.",
      "Support your neck when sleeping; avoid very high or very flat pillows.",
      "Avoid sudden jerking or forceful neck movements.",
    ],
    doList: [
      "Gentle neck and shoulder movement as tolerated.",
      "Do the exercises your physical therapist gave you.",
      "Heat or ice for comfort, whichever feels better, with a cloth barrier.",
      "Set up your desk so the screen is at eye level.",
    ],
    avoid: [
      "Neck cracking or forceful manipulation unless your clinician approves.",
      "Carrying heavy bags on the affected side.",
    ],
    diet: [
      "Eat a balanced diet with enough protein, calcium, and vitamin D.",
      "Stay well hydrated through the day.",
      "Take prescribed anti-inflammatory medicines with food, and limit alcohol while taking them.",
      "No single food cures a pinched nerve; a healthy weight and not smoking support spine health.",
    ],
    seekUrgentCare: [
      "New difficulty walking, clumsy hands, or frequent dropping of objects.",
      "Loss of bladder or bowel control.",
      "Rapidly worsening weakness in an arm or leg.",
      "Severe neck pain with fever, or after a significant fall or accident.",
    ],
    questionsForDoctor: [
      "What activities are safe for my neck this week?",
      "What would the MRI change about my treatment?",
      "Which symptoms mean I should call right away?",
    ],
  },
  "acl-injury": {
    title: "Suspected ACL injury (knee ligament tear)",
    summary:
      "The anterior cruciate ligament (ACL) stabilizes the knee. It is often injured by sudden stops, pivots, or awkward landings, causing swelling and a feeling that the knee gives way.",
    precautions: [
      "Avoid pivoting, cutting, and jumping until a clinician clears you.",
      "Use crutches or a brace only as instructed.",
      "Be careful on stairs and uneven ground; the knee may give way.",
    ],
    doList: [
      "Rest, ice (with a cloth barrier), and elevate the leg as directed.",
      "Gentle range-of-motion exercises if your clinician agrees.",
      "Keep appointments for imaging and follow-up.",
    ],
    avoid: [
      "Sports and running until cleared.",
      "Forcing the knee through pain or swelling.",
    ],
    diet: [
      "Eat enough protein, plus calcium, vitamin D, and vitamin C-rich foods to support healing.",
      "Stay well hydrated.",
      "Take anti-inflammatory medicines with food; avoid taking more than one type unless a clinician says so.",
    ],
    seekUrgentCare: [
      "Hot, red, very swollen knee with fever or chills.",
      "Calf pain or swelling (possible blood clot).",
      "Foot that is cold, pale, blue, or numb.",
      "Visible deformity, or inability to bear any weight after a significant injury.",
    ],
    questionsForDoctor: [
      "Do I need a brace or crutches, and for how long?",
      "Will I need surgery or can physical therapy be enough?",
      "When can I return to sport?",
    ],
  },
  "knee-osteoarthritis": {
    title: "Knee osteoarthritis (wear-related joint pain)",
    summary:
      "Osteoarthritis is gradual wear of the joint cartilage, causing pain and stiffness that is often worse with stairs and walking. It is usually managed with exercise, weight management, and pain relief.",
    precautions: [
      "Avoid high-impact activity such as running or jumping if it makes pain worse.",
      "Use handrails on stairs and wear supportive shoes.",
      "Avoid kneeling and prolonged deep squatting.",
    ],
    doList: [
      "Low-impact exercise such as walking, cycling, or swimming as tolerated.",
      "Strengthening exercises for the thigh muscles from your physical therapist.",
      "Heat before activity and ice after, with a cloth barrier.",
    ],
    avoid: [
      "Long periods of inactivity, which can stiffen the joint.",
      "Carrying heavy loads up stairs.",
    ],
    diet: [
      "A healthy body weight reduces load on the knees; even modest weight loss can help.",
      "Eat a balanced diet with enough protein, calcium, and vitamin D.",
      "Stay well hydrated.",
      "Take prescribed anti-inflammatory medicines with food, and ask your clinician before combining pain medicines.",
    ],
    seekUrgentCare: [
      "Hot, red, very swollen knee with fever or chills.",
      "Sudden severe pain after a fall, or inability to bear weight.",
      "Calf swelling or pain (possible blood clot).",
    ],
    questionsForDoctor: [
      "What exercises are best for my knee?",
      "Are injections or other options appropriate for me?",
      "How will we know if imaging would change my treatment?",
    ],
  },
  "rotator-cuff": {
    title: "Rotator cuff problem (shoulder tendon injury or strain)",
    summary:
      "The rotator cuff is a group of tendons that stabilize the shoulder. Overuse, injury, or a fall can cause pain, night pain, and weakness lifting the arm.",
    precautions: [
      "Avoid heavy lifting and repeated overhead reaching while painful.",
      "Avoid sleeping on the affected shoulder; support the arm with a pillow.",
      "Use a sling only if your clinician instructs it.",
    ],
    doList: [
      "Gentle pendulum and range-of-motion movement as tolerated, if your clinician agrees.",
      "Do the exercises your physical therapist gave you.",
      "Ice (with a cloth barrier) after activity for comfort.",
    ],
    avoid: [
      "Throwing and overhead sports until cleared.",
      "Pushing through sharp pain.",
    ],
    diet: [
      "Eat enough protein, plus vitamin C, calcium, and vitamin D, to support tendon and bone health.",
      "Stay well hydrated.",
      "Take anti-inflammatory medicines with food; avoid combining more than one type unless a clinician says so.",
    ],
    seekUrgentCare: [
      "Sudden inability to lift the arm after an injury, with visible deformity.",
      "Shoulder that is hot, red, and swollen with fever.",
      "Numbness or a cold, pale, or blue hand.",
      "Chest pain or shortness of breath with arm pain.",
    ],
    questionsForDoctor: [
      "Is this a strain or a tear?",
      "What movements should I avoid?",
      "When can I go back to lifting or sport?",
    ],
  },
  "spine-fracture-suspected": {
    urgent: true,
    title: "Suspected spinal fracture: urgent",
    summary:
      "Sudden severe back pain after a fall, especially with osteoporosis, can mean a fracture of a spinal bone. This needs prompt medical evaluation.",
    precautions: [
      "Do not lift, bend, or twist.",
      "Move slowly and avoid falls; ask for help to stand.",
    ],
    doList: [
      "Seek medical evaluation today as your clinician directs.",
      "Bring your medication list, including osteoporosis medicines.",
    ],
    avoid: ["Delaying care because the pain seems to ease."],
    diet: ["Follow the medical team's instructions about eating before any procedure; ask before taking new supplements."],
    seekUrgentCare: [
      "Weakness or numbness in the legs, or new trouble with bladder or bowel control: go to the emergency department now.",
      "Pain that is worsening or uncontrolled.",
    ],
    questionsForDoctor: [
      "Do I need imaging today?",
      "How should my osteoporosis treatment change?",
    ],
  },
  "back-pain-red-flag": {
    urgent: true,
    title: "Back pain with possible nerve compression: urgent",
    summary:
      "Back pain with new urinary difficulty or saddle-area numbness can signal a serious spinal condition that needs same-day emergency evaluation. Do not wait for imaging approval or a routine appointment.",
    precautions: [
      "Go to the nearest emergency department now.",
      "Do not drive yourself if you have leg weakness or numbness.",
    ],
    doList: [
      "Tell the emergency team about the bladder and numbness symptoms right away.",
      "Bring your medication list.",
    ],
    avoid: ["Delaying care to wait for insurance approval."],
    diet: ["Avoid eating or drinking until the emergency team advises, in case urgent surgery is needed."],
    seekUrgentCare: [
      "This is the urgent situation: go to the emergency department now.",
    ],
    questionsForDoctor: ["Ask the emergency team: do I need an urgent MRI today?"],
  },
};
