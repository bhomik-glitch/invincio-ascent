// Single source of truth for batch cards (UpcomingBatches + NewCoursesModal).
// Edit dates/fees here; both views pick them up.
import { plusDays, isCurrent, today, SSB_VISIBLE_DAYS, WRITTEN_EXAM_END } from "@/lib/batch-visibility";
import { CATALOGUE, FULL_SLOTS } from "./catalogue";

export interface Slot {
  start: string; // YYYY-MM-DD
  label: string; // "15 Sep 2026" — also goes into the WhatsApp message
  until: string; // last day the slot stays listed (YYYY-MM-DD)
  full?: boolean; // sold out: still listed, not bookable
}

export interface Batch {
  id: keyof typeof CATALOGUE; // key into the price catalogue
  title: string;
  highlight: string; // badge text
  tagline: string;
  description: string;
  points: string[];
  fee: string;
  note?: string;
  duration: string;
  slots: Slot[];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const label = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d} ${MONTHS[+m - 1]} ${y}`;
};

// SSB slots drop off the day after they start.
const ssbSlot = (iso: string): Slot => ({ start: iso, label: label(iso), until: plusDays(iso, SSB_VISIBLE_DAYS) });
// Integrated (written + SSB) slots stay until the exam.
const writtenSlot = (iso: string, exam: keyof typeof WRITTEN_EXAM_END): Slot => ({
  start: iso,
  label: label(iso),
  until: WRITTEN_EXAM_END[exam],
});

const integrated = (exam: "NDA" | "CDS", id: string, focus: string): Batch => ({
  id,
  title: CATALOGUE[id].title,
  highlight: "Written + SSB",
  tagline: "The objective: your name in the final merit.",
  description: `Integrated written + SSB mentorship for ${exam} in small batches, Oct 2026 to Apr 2027, available ${CATALOGUE[id].options.length > 1 ? "in both online and offline (classroom) mode" : "in online mode"}. A progressive learn → practice → revise → test → analyse → correct model, with SSB orientation running alongside the written syllabus so no one is left behind.`,
  points: [
    "185 structured touchpoints: 131 training days, 17 mocks, 15 feedback sessions, 22 doubt-clearing sessions",
    focus,
    "In-house Shaastra study material, DPPs, map practice & weekly current affairs",
    "Individual feedback report after every mock & one-to-one mentoring (Vyaktigat Margdarshan)",
    "Psychology & performance support: time optimisation, stress management, answering techniques",
  ],
  fee: CATALOGUE[id].options.map((o) => `${o.label} ₹${o.amount.toLocaleString("en-IN")}`).join("  ·  "),
  note:
    CATALOGUE[id].options.length > 1
      ? "Online ₹30,000 + 18% GST · Offline ₹60,000 + 18% GST"
      : "Online mode only · ₹30,000 + 18% GST",
  duration: "Oct 2026 – Apr 2027",
  slots: [writtenSlot("2026-10-15", exam)],
});

const allBatches: Batch[] = [
  {
    id: "ssb-offline",
    title: CATALOGUE["ssb-offline"].title,
    highlight: "Offline Mode",
    tagline: "The Ultimate 21-Day Immersive SSB Simulation.",
    description:
      "A fully offline, intensive and holistic module conducted exactly on SSB lines. 21 days of extensive training, then online support as part of the Future Leaders' group till your SSB — even if it is six months away.",
    points: [
      "SSB-style personality assessment, psych tests, GTO tasks & interview readiness",
      "Live GTO practice on real GTO grounds",
      "Orientation by Interviewing Officers, Psychologists & GTOs",
      "Mock practices with detailed feedback, individual correction & hand-holding till SSB",
      "Personality development, communication skills & current affairs classes",
    ],
    fee: "₹23,600 (incl. GST)",
    note: "Excludes accommodation & food · Registration ₹3,600 (non-refundable) · 25 seats only",
    duration: "21 Days + Support till SSB",
    // Batch calendar (Ankur Sir's list, Oct 2026 – Mar 2027). Past dates drop off on their own.
    slots: [
      "2026-10-26",
      "2026-11-02",
      "2026-11-16",
      "2026-11-23",
      "2026-12-07",
      "2026-12-14",
      "2026-12-28",
      "2027-01-04",
      "2027-01-18",
      "2027-01-25",
      "2027-02-08",
      "2027-02-15",
      "2027-03-01",
      "2027-03-08",
      "2027-03-22",
      "2027-03-29",
    ].map(ssbSlot),
  },
  {
    id: "officer-online",
    title: CATALOGUE["officer-online"].title,
    highlight: "Online Mode",
    tagline: "It is not coaching. It is officer-readiness mentoring.",
    description:
      "Structured guidance, clarity and personality orientation without full-time offline coaching. The initial 15 days assess your personality on SSB lines and identify strengths and weaknesses, followed by online hand-holding till your SSB.",
    points: [
      "Daily discipline, structured routine & officer-like decision-making",
      "Confidence, effective communication, interview presence & articulation",
      "Regular live interactive sessions with guided tasks & reflections",
      "Personal feedback, mentoring & exposure to SSB assessment logic",
      "Ideal if you are balancing college, a job or academics",
    ],
    fee: "₹17,700",
    duration: "15 Days + Online Support",
    slots: ["2026-12-11"].map(ssbSlot),
  },
  integrated(
    "NDA",
    "nda-integrated",
    "Phase-wise syllabus: Foundation (Oct) → Academic Build-Up (Nov) → Complete Syllabus (Dec–Jan) → Consolidation (Feb) → NDA Exam Mode (Mar–Apr 2027)",
  ),
  integrated(
    "NDA",
    "nda-foundation",
    "Phase-wise syllabus: Foundation (Oct) → Academic Build-Up (Nov) → Integrated Build-Up across GS, Physics, Chemistry, Biology, English & Maths (Dec–Feb) → Consolidated revision (Mar–Apr 2027)",
  ),
  integrated(
    "CDS",
    "cds-integrated",
    "Phase-wise syllabus: Foundation (Oct) → Academic Build-Up (Nov) → Complete Syllabus (Dec–Jan) → Consolidation (Feb) → CDS Exam Mode (Mar–Apr 2027)",
  ),
];

// Expired slots disappear; a batch with no open slot disappears with them.
export const batches: Batch[] = allBatches
  .map((b) => ({
    ...b,
    slots: b.slots.filter(isCurrent).map((s) => ({ ...s, full: !!FULL_SLOTS[b.id]?.includes(s.label) })),
  }))
  .filter((b) => b.slots.length > 0);

// The batch starting soonest, for the hero "Join" button. Undefined when nothing is open.
// Written-prep slots stay enrollable after their start date (they run till the exam),
// so prefer a start that hasn't happened yet and only fall back to one in progress.
const openSlots = batches
  .flatMap((batch) => batch.slots.filter((s) => !s.full).map((slot) => ({ batch, slot })))
  .sort((a, b) => a.slot.start.localeCompare(b.slot.start));

export const nextBatch: { batch: Batch; slot: Slot } | undefined =
  openSlots.find(({ slot }) => slot.start >= today()) ?? openSlots[0];

// Hero CTA ticker — one entry per open batch, so it rotates through the offline
// and online programmes. `slot` is the batch's next start, left off once a batch
// is under way (written prep stays enrollable till the exam) so no stale date shows.
export const batchCtas: { batch: Batch; slot?: Slot }[] = batches.map((batch) => ({
  batch,
  slot: batch.slots.find((s) => !s.full && s.start >= today()),
}));

// "SSB Mentorship Program (Offline)" -> "SSB Mentorship Program", to keep the
// hero button on one line. The modal still shows the full title.
export const shortTitle = (title: string) => title.replace(/\s*\(.*\)\s*/, "");

// Shown only while a sold-out date is still listed, so it removes itself with that date.
export const fullNotice = (batch: Batch) => {
  const full = batch.slots.filter((s) => s.full).map((s) => s.label);
  return full.length
    ? `The ${full.join(" and ")} batch is full. Book your seat in another batch before those fill up too.`
    : undefined;
};
