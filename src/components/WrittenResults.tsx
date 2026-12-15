import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, FileText, X } from "lucide-react";
import { CONTAINER, EYEBROW, H2_LIGHT, SECTION_PAD, BTN_SECONDARY, EASE_OUT } from "@/lib/design-system";
import { useModalLock } from "@/lib/modal-lock";
import { writtenExams } from "@/data/written-results";

const ARROW =
  "flex h-10 w-10 items-center justify-center rounded-full border border-[#e5e7eb] bg-white text-[#00568C] shadow-sm transition-transform duration-[120ms] active:scale-[0.97]";

/** Exam tabs, student photos and result PDFs. A swipeable row on the page, a grid in the popup. */
const WrittenPanel = ({ layout }: { layout: "slider" | "grid" }) => {
  const [examId, setExamId] = useState(writtenExams[0].id);
  const row = useRef<HTMLUListElement>(null);
  const exam = writtenExams.find((e) => e.id === examId)!;
  const slide = (dir: number) =>
    row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <div>
      {writtenExams.length > 1 && (
      <div role="tablist" aria-label="Written exam" className="flex flex-wrap justify-center gap-2">
        {writtenExams.map((e) => (
          <button
            key={e.id}
            type="button"
            role="tab"
            aria-selected={e.id === examId}
            onClick={() => setExamId(e.id)}
            className={`rounded-full border px-4 py-2 font-sans text-[13px] font-semibold transition-colors duration-200 ${
              e.id === examId
                ? "border-[#00568C] bg-[#00568C] text-white"
                : "border-[#e5e7eb] bg-white text-[#00568C] hover:border-[#00568C]/40"
            }`}
          >
            {e.label}
          </button>
        ))}
      </div>
      )}

      <div role="tabpanel" aria-label={exam.label} className="mt-8">
        {exam.students.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#00568C]/25 bg-white px-6 py-12 text-center font-sans text-sm text-[#6B7280]">
            {exam.label} list is being updated. Check back soon.
          </p>
        ) : (
          <ul
            key={examId} // fresh scroll position per tab
            ref={row}
            className={
              layout === "slider"
                ? "flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none]"
                : "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4"
            }
          >
            {exam.students.map((s) => (
              <li
                key={s.image}
                className={`overflow-hidden rounded-xl border border-[#e5e7eb] bg-white ${
                  layout === "slider" ? "w-[200px] shrink-0 snap-start sm:w-[240px]" : ""
                }`}
              >
                <img
                  src={s.image}
                  alt={`${s.name}, ${exam.label}`}
                  loading="lazy"
                  className="aspect-[4/5] w-full object-cover object-top"
                />
                <div className="border-t-2 border-[#F6B828] px-3 py-2.5 text-center">
                  <p className="font-serif text-sm font-semibold text-[#00568C]">{s.name}</p>
                  {s.info && <p className="mt-0.5 font-sans text-xs text-[#6B7280]">{s.info}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}

        {layout === "slider" && exam.students.length > 1 && (
          <div className="mt-4 flex justify-center gap-3">
            <button type="button" onClick={() => slide(-1)} aria-label="Previous students" className={ARROW}>
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => slide(1)} aria-label="Next students" className={ARROW}>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {exam.pdfs.length > 0 && (
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {exam.pdfs.map((pdf) => (
              <a key={pdf.url} href={pdf.url} target="_blank" rel="noopener noreferrer" className={BTN_SECONDARY}>
                <FileText className="h-4 w-4 shrink-0" />
                {pdf.label} (PDF)
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const WrittenResultsModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  useModalLock(isOpen);
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[3px]"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="written-modal-title"
            initial={{ scale: 0.96, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 12 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-[#F1FFFF] shadow-[0_32px_80px_rgba(0,0,0,0.35)]"
          >
            <div className="flex items-center justify-between gap-3 bg-[#00568C] px-5 py-4">
              <h2 id="written-modal-title" className="font-serif text-lg font-bold text-white">
                Our Written Recommendations
              </h2>
              <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 hover:bg-white/10">
                <X className="h-5 w-5 text-white" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <WrittenPanel layout="grid" />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const WrittenResultsSection = () => (
  <section className={`border-b border-[#e5e7eb] bg-white ${SECTION_PAD}`}>
    <div className={CONTAINER}>
      <div className="mb-8 text-center">
        <p className={`${EYEBROW} mb-3`}>NDA</p>
        <h2 className={H2_LIGHT}>Our Written Recommendations</h2>
      </div>
      <WrittenPanel layout="slider" />
    </div>
  </section>
);

export default WrittenResultsSection;
