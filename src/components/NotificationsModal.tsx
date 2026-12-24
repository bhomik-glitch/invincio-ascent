import { motion, AnimatePresence } from "framer-motion";
import { X, FileText, Download, ChevronDown, Clock, ExternalLink } from "lucide-react";
import { EASE_OUT, TAP_SCALE } from "@/lib/design-system";
import { useEffect, useState } from "react";
import armyFeed from "@/data/army-feed.json";
import { WA_LABEL_SITE, trackWhatsApp } from "@/lib/whatsapp";
import { MASTERCLASS, masterclassLive } from "@/data/masterclass";
import { batches, fullNotice } from "@/data/batches";

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface DetailNotification {
  type: "detail";
  title: string;
  badge: string;
  link?: string;
  linkLabel?: string;
  /** Poster/flyer shown at the top of the expanded card. */
  image?: string;
  sections: { heading: string; points: string[] }[];
  highlight?: string;
  expected?: { notification: string; application: string };
}

// Curated Army feed item — see src/data/army-feed.json, fed by scripts/track-army.mjs
interface FeedItem {
  id: string;
  title: string;
  link: string;
  source: string;
  date: string;
  category: "officer" | "soldier" | "general";
  status: "review" | "published" | "hidden";
}

type Notification = DetailNotification;

// SSB offline dates come from src/data/batches.ts, which already drops past slots.
// No slots left (or batch pulled) => the card isn't listed at all.
const ssb = batches.find((b) => b.id === "ssb-offline");
const ssbDates = ssb?.slots.map((s) => s.label) ?? [];
const nextOpenSsb = ssb?.slots.find((s) => !s.full)?.label;
const monthYear = (label: string) => label.split(" ").slice(1).join(" ");
const ssbRange =
  ssbDates.length > 1 && monthYear(ssbDates[0]) !== monthYear(ssbDates[ssbDates.length - 1])
    ? `${monthYear(ssbDates[0])} – ${monthYear(ssbDates[ssbDates.length - 1])}`
    : monthYear(ssbDates[0] ?? "");

// Same source for the online batch date; once it passes, the card says "to be announced".
const onlineStart = batches.find((b) => b.id === "officer-online")?.slots[0]?.label;

const notifications: Notification[] = [
  ...(masterclassLive ? [{
    type: "detail" as const,
    title: "FREE 4-Day Live Current Affairs & GD Masterclass",
    badge: MASTERCLASS.dates,
    image: MASTERCLASS.poster,
    link: MASTERCLASS.registerHref,
    linkLabel: "Register Now on WhatsApp",
    sections: [
      {
        heading: "Schedule — Live on Zoom, 7:00 PM – 9:15 PM (IST)",
        points: [
          "Day 1 · 28 Sep (Mon) — India's Demography + Personality Development",
          "Day 2 · 29 Sep (Tue) — India's Coastline & Maritime Power + Communication Skills",
          "Day 3 · 30 Sep (Wed) — Key Current Affairs for Interviews + Thinking Under Pressure",
          "Day 4 · 01 Oct (Thu) — The Invincio Live Lab: live GDs with mentor feedback + Integrated Session",
        ],
      },
      {
        heading: "Mentors",
        points: [
          "Lt Col Ankur Sabharwal — Military Veteran, Former GTO & Mentor of Assessors at DIPR",
          "Ms Vanshika — GS Faculty, Invincio",
        ],
      },
      {
        heading: "Who Should Attend",
        points: [
          "NDA / CDS / AFCAT aspirants and SSB candidates (all entries)",
          "College students facing GDs & interviews, campus & corporate job aspirants",
          "Anyone looking to improve confidence, communication & current affairs understanding",
        ],
      },
    ],
    highlight: "Free to attend — registration mandatory. 2–3 scholarships will be considered for deserving, serious participants based on consistency, participation and genuine need.",
  }] : []),
  ...(ssb ? [{
    type: "detail" as const,
    title: "SSB Mentorship Program — Offline Batches",
    badge: ssbRange,
    sections: [
      {
        heading: "Batch Start Dates",
        points: ssb.slots.map((s) => (s.full ? `${s.label} (FULL)` : s.label)),
      },
      {
        heading: "Program Details",
        points: [
          "Fully offline, intensive & holistic module conducted exactly on SSB lines",
          "21 days of extensive training, then online support as part of the Future Leaders' group till SSB — even if after 6 months",
          "Psychology tests, GTO tasks & interview readiness with live GTO practice on real GTO grounds",
          "Orientation by Interviewing Officers, Psychologists & GTOs; mock practices with detailed feedback",
          "Individual correction, hand-holding, personality development, communication & current affairs classes",
        ],
      },
      {
        heading: "Investment",
        points: [
          "Rs 23,600/- (incl. GST) — excludes accommodation & food",
          "Registration amount Rs 3,600/- (non-refundable)",
          "25 seats only per batch",
        ],
      },
    ],
    highlight: `${ssbDates.length} offline ${ssbDates.length === 1 ? "batch" : "batches"} (${ssbRange}). 25 seats only — enroll early to avoid missing your batch. ${fullNotice(ssb) ?? ""}`.trim(),
    expected: {
      notification: "Admissions Open",
      application: nextOpenSsb ? `Next batch starts ${nextOpenSsb}` : "Next batch: to be announced",
    },
  }] : []),
  {
    type: "detail",
    title: "Online Officer Mentorship Program",
    badge: onlineStart ? `Starts: ${onlineStart}` : "Next batch soon",
    sections: [
      {
        heading: "Batch Start Date",
        points: [onlineStart ?? "Next launch date to be announced"],
      },
      {
        heading: "Program Details",
        points: [
          "For defence aspirants who want structured guidance, clarity & personality orientation without full-time offline coaching",
          "Initial 15 days: daily discipline, officer-like mindset, communication, interview presence & handling pressure",
          "Outcome: personality assessed on SSB lines, strengths & weaknesses identified",
          "Thereafter: regular live interactive sessions, guided tasks, personal feedback & mentoring till SSB",
          "Ideal if you are balancing college, a job or academics",
        ],
      },
      {
        heading: "Investment",
        points: ["Rs 17,700/-"],
      },
    ],
    highlight: `It is not coaching. It is officer-readiness mentoring. ${onlineStart ? `Next online batch starts ${onlineStart} — enroll now.` : "Message us to be notified of the next batch."}`,
    expected: {
      notification: "Admissions Open",
      application: onlineStart ? `Next batch starts ${onlineStart}` : "Next batch: to be announced",
    },
  },
  {
    type: "detail",
    title: "NDA, NDA Foundation & CDS Integrated Programs (Written + SSB)",
    badge: "Starts: 15 Oct 2026",
    sections: [
      {
        heading: "Programs Available",
        points: [
          "NDA Integrated Program (Written + SSB) — online & offline",
          "NDA Foundation Program (Written + SSB) — online",
          "CDS Integrated Program (Written + SSB) — online & offline",
        ],
      },
      {
        heading: "Program Details",
        points: [
          "Progressive learning model: learn, practice, revise, test, analyse, correct — no one left behind",
          "185 structured touchpoints: 131 training days, 17 mocks, 15 feedback sessions, 22 doubt-clearing sessions",
          "In-house Shaastra study material, DPPs, map practice & current affairs",
          "Individual feedback reports, one-to-one mentoring & psychology and performance support",
          "SSB orientation alongside the written syllabus, small batches",
        ],
      },
      {
        heading: "Important Dates & Investment",
        points: [
          "Batch Commencement: 15th October 2026 (postponed from 01st October)",
          "Phases run Oct 2026 to Apr 2027 (exam mode Mar – Apr 2027)",
          "Fees (NDA & CDS Written): Online Rs 30,000/- + GST · Offline Rs 60,000/- + GST",
          "Fees (NDA Foundation): Online Rs 30,000/- + GST",
        ],
      },
    ],
    highlight: "All three integrated programs now start 15 October 2026. The objective: your name in the final merit.",
    expected: {
      notification: "Admissions Open",
      application: "Starts 15 Oct 2026",
    },
  },
  {
    type: "detail",
    title: "Indian Army – SSC NCC Special Entry 125th Course, Men & Women (Apr 2027)",
    badge: "Applications Open",
    link: "https://www.joinindianarmy.nic.in",
    linkLabel: "Join Indian Army Portal",
    sections: [
      {
        heading: "Important Dates",
        points: [
          "Online Applications Open: 20th July 2026 at 1500 HRS",
          "Last Date to Apply (Men): 20th August 2026",
          "Last Date to Apply (Women): 21st August 2026",
        ],
      },
      {
        heading: "Eligibility Details",
        points: [
          "Unmarried Male & Female candidates (including Wards of Battle Casualties of Army Personnel)",
          "Education: Graduation degree with minimum 'B' grade in NCC 'C' Certificate examination",
          "Age: 19 to 25 years",
          "Short Service Commission (NT) — course starting April 2027",
        ],
      },
    ],
    highlight: "Applications close 20th August 2026 (Men) and 21st August 2026 (Women). Direct shortlisting for SSB interview without written exam.",
    expected: {
      notification: "Released (125th Course)",
      application: "Closes 20 Aug 2026 (Men) / 21 Aug 2026 (Women)",
    },
  },
  {
    type: "detail",
    title: "UPSC – NDA 2-2026",
    badge: "Exam: 13 Sept",
    link: "https://www.upsc.gov.in",
    linkLabel: "UPSC Official Portal",
    sections: [
      {
        heading: "Exam Date",
        points: [
          "Written Examination: 13th September 2026",
        ],
      },
      {
        heading: "Eligibility Details",
        points: [
          "Gender: Unmarried Male & Female candidates",
          "Age Limit: Between 16.5 and 19.5 years",
          "Educational Qualification: 12th Pass (Army Wing) / 12th Pass with Physics & Mathematics (Air Force & Navy Wings)",
        ],
      },
    ],
    highlight: "Exam Date: 13th September 2026. Joint services academy of the Indian Armed Forces, recruiting candidates right after high school.",
  },
  {
    type: "detail",
    title: "UPSC – CDS 2-2026",
    badge: "Exam: 13 Sept",
    link: "https://www.upsc.gov.in",
    linkLabel: "UPSC Official Portal",
    sections: [
      {
        heading: "Exam Date",
        points: [
          "Written Examination: 13th September 2026",
        ],
      },
      {
        heading: "Eligibility Details",
        points: [
          "Age Limits: 19 to 24 years (IMA & INA), 19 to 25 years (OTA & AFA)",
          "Educational Qualification: Graduation (IMA/OTA), B.E/B.Tech (INA/AFA)",
        ],
      },
    ],
    highlight: "Exam Date: 13th September 2026. Recruitment for Indian Military Academy, Indian Naval Academy, Air Force Academy, and Officers Training Academy.",
  },
  {
    type: "detail",
    title: "Indian Navy – B.Tech Entry (10+2)",
    badge: "Upcoming 2027",
    link: "https://www.joinindiannavy.gov.in",
    linkLabel: "Indian Navy Official Portal",
    sections: [
      {
        heading: "Eligibility",
        points: [
          "Class 12 with Physics, Chemistry & Mathematics (PCM)",
          "High PCM percentage required",
          "Valid JEE Main score mandatory",
        ],
      },
      {
        heading: "Selection Process",
        points: [
          "Direct shortlisting through JEE Main score",
          "Followed by SSB Interview",
        ],
      },
    ],
    highlight: "No separate written exam like NDA — a very strong alternative to TES, especially for girls.",
    expected: {
      notification: "December 2026 or early January 2027",
      application: "Approximately 2–3 weeks after notification release",
    },
  },
];

const DetailCard = ({ notif, index }: { notif: DetailNotification; index: number }) => {
  const [open, setOpen] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.1 + index * 0.04, duration: 0.2 }}
      className="rounded-xl border border-[#F6B828]/40 bg-gradient-to-br from-[#fffbe6] to-white shadow-sm overflow-hidden"
    >
      {/* Card header — always visible */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between p-4 text-left group"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-lg bg-[#F6B828]/20 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4 text-[#b8860b]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[14px] font-semibold text-[#374151] leading-snug group-hover:text-[#00568C] transition-colors duration-200">
                {notif.title}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F6B828] text-[#5a3e00]">
                {notif.badge}
              </span>
            </div>
            <p className="text-[11px] text-[#6B7280] mt-0.5">Click to see eligibility & details</p>
          </div>
        </div>
        <ChevronDown
          className="w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200"
          style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
        />
      </button>

      {/* Expandable details */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="detail-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: EASE_OUT }}
          >
            <div className="px-4 pb-4 space-y-3 border-t border-[#F6B828]/20 pt-3">

              {notif.image && (
                <img src={notif.image} alt={notif.title} loading="lazy" className="w-full rounded-lg border border-gray-100" />
              )}

              {/* Sections */}
              {notif.sections.map((sec) => (
                <div key={sec.heading}>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#00568C] mb-1.5">
                    📌 {sec.heading}
                  </p>
                  <ul className="space-y-1">
                    {sec.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2 text-[13px] text-[#374151]">
                        <span className="text-[#F6B828] mt-0.5 shrink-0">•</span>
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              {/* Highlight */}
              {notif.highlight && (
                <div className="rounded-lg bg-[#eaf6f8] border border-[#2FB4E7]/30 px-3 py-2">
                  <p className="text-[12px] font-semibold text-[#00568C] leading-snug">
                    ⭐ Major Advantage
                  </p>
                  <p className="text-[12px] text-[#374151] mt-0.5">{notif.highlight}</p>
                </div>
              )}

              {/* Expected dates */}
              {notif.expected && (
                <div className="rounded-lg bg-white border border-gray-100 px-3 py-2 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">Expected Dates</p>
                  <p className="text-[12px] text-[#374151]">
                    <span className="font-semibold text-[#00568C]">Notification: </span>
                    {notif.expected.notification}
                  </p>
                  <p className="text-[12px] text-[#374151]">
                    <span className="font-semibold text-[#00568C]">Application Window: </span>
                    {notif.expected.application}
                  </p>
                </div>
              )}

              {/* Official link */}
              {notif.link && (
                <a
                  href={notif.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => notif.link!.startsWith("https://wa.me/") && trackWhatsApp(WA_LABEL_SITE)}
                  className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#2FB4E7] hover:text-[#00568C] transition-colors duration-150"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {notif.linkLabel ?? notif.link}
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const NotificationsModal = ({ isOpen, onClose }: NotificationsModalProps) => {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (isOpen) document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  // Detail cards (hand-authored) first, then the curated Army feed, newest first
  const detailCards = notifications.filter((n): n is DetailNotification => n.type === "detail");
  const linkCards = (armyFeed.items as FeedItem[])
    .filter((i) => i.status === "published")
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-[3px]"
          />

          <div className="fixed inset-0 z-[101] flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 15 }}
              transition={{ duration: 0.3, ease: EASE_OUT }}
              className="relative w-full max-w-xl bg-white rounded-2xl shadow-[0_32px_80px_rgba(0,0,0,0.35)] overflow-hidden pointer-events-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-[#00568C] to-[#004471]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 backdrop-blur-md">
                    <FileText className="w-5 h-5 text-[#F6B828]" />
                  </div>
                  <div>
                    <h2 className="text-lg font-serif font-bold text-white tracking-tight">Latest Notifications</h2>
                    <p className="text-[11px] text-white/60 font-sans uppercase tracking-widest">Defence Selection Board</p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors group"
                >
                  <X className="w-5 h-5 text-white/70 group-hover:text-white" />
                </button>
              </div>

              {/* Content List */}
              <div className="max-h-[60vh] overflow-y-auto p-5 space-y-2.5 bg-[#F1FFFF]/30">

                {/* Upcoming / detail cards */}
                {detailCards.map((notif, i) => (
                  <DetailCard key={notif.title} notif={notif} index={i} />
                ))}

                {/* PDF link cards */}
                {linkCards.map((notif, index) => (
                  <motion.a
                    key={notif.id}
                    href={notif.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + (detailCards.length + index) * 0.04, duration: 0.2 }}
                    whileTap={TAP_SCALE}
                    className="group flex items-center justify-between p-4 rounded-xl border border-white bg-white shadow-sm hover:shadow-md hover:border-[#F6B828]/40 transition-all duration-200"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-9 h-9 rounded-lg bg-[#F1FFFF] flex items-center justify-center group-hover:bg-[#F6B828] transition-colors duration-200 shrink-0">
                        <FileText className="w-4 h-4 text-[#00568C] group-hover:text-white" />
                      </div>
                      <div>
                        <span className="block text-[14px] font-semibold text-[#374151] group-hover:text-[#00568C] transition-colors duration-200 leading-snug">
                          {notif.title}
                        </span>
                        <span className="text-[11px] text-[#6B7280]">
                          {notif.source}
                          {notif.date
                            ? ` · ${new Date(notif.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`
                            : ""}
                        </span>
                      </div>
                    </div>
                    <Download className="w-4 h-4 text-gray-300 group-hover:text-[#F6B828] transition-colors duration-200 shrink-0" />
                  </motion.a>
                ))}
              </div>

              {/* Footer */}
              <div className="p-4 bg-gray-50 border-t border-gray-100 text-center">
                <p className="text-[10px] text-gray-400 font-sans uppercase tracking-[0.2em]">
                  Invincio Ascent — Your Path to Uniform
                </p>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};

export default NotificationsModal;
