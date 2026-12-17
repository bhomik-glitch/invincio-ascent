import { useState } from "react";
import { Check, Lock } from "lucide-react";
import SEO from "@/components/SEO";
import data from "@/data/quiz.json";
import { sendLead } from "@/lib/lead";
import { WA_TEXT_MODAL, waHref } from "@/lib/whatsapp";
import { BG_BASE, BTN_PRIMARY, BTN_SECONDARY, CARD_LIGHT, CONTAINER, EYEBROW, H2_LIGHT, BODY_LIGHT, SECTION_PAD } from "@/lib/design-system";

// src/data/quiz.json holds the result for every answer combination (a snapshot of the
// Defence Career Navigator matcher). Keys are the five option ids joined by "|".
const STEPS = [
  { title: "How old are you?", hint: "Age is the most important factor — entries have strict age windows.", options: [["u17", "Under 17", "Still in school"], ["17-19", "17–19", "Class 12 / just passed"], ["20-23", "20–23", "College / graduate"], ["24-27", "24–27", "Working / postgrad"], ["28+", "28+", "Exploring options"]] },
  { title: "What is your gender?", hint: "Some entries are gender-specific — this helps us show only what applies to you.", options: [["male", "Male"], ["female", "Female"]] },
  { title: "What's your highest qualification?", hint: "Or what you'll have completed by the time you apply.", options: [["10th", "Class 10 passed"], ["12th_pcm", "Class 12 (PCM)"], ["12th_other", "Class 12 (Arts/Commerce/Bio)"], ["btech", "B.Tech / Engineering"], ["graduate", "Graduation (BA/BSc/BCom)"], ["postgraduate", "Post Graduation / MBA"], ["mbbs", "MBBS / Medical"]] },
  { title: "What do you want to become?", hint: "Your goal shapes which entries are most relevant for you.", options: [["officer_combat", "Become a Combat Officer", "Infantry, Armoured Corps, Flying Branch, Naval operations"], ["officer_tech", "Technical Officer", "Engineers, Signals, Electrical — for B.Tech graduates"], ["officer_any", "Any Officer Role", "Open to any branch — show me all options"], ["soldier", "Soldier / Airman / Sailor", "Agniveer, MR, SSR, Havildar — non-officer roles"], ["medical", "Medical / Nursing", "MNS, Army Medical Corps"], ["unsure", "I'm not sure yet", "Show me everything that fits my profile"]] },
  { title: "Which force appeals to you?", hint: "You can always change your mind later.", options: [["army", "Indian Army"], ["navy", "Indian Navy"], ["air_force", "Air Force"], ["coast_guard", "Coast Guard"], ["any", "Any Force"]] },
];
const FREE = 3;
const FORCE: Record<string, string> = { army: "Army", navy: "Navy", air_force: "Air Force", coast_guard: "Coast Guard", capf: "CAPF", all: "All Forces" };
const quiz = data as unknown as {
  entries: Record<string, { name: string; short: string; force: string }>;
  results: [number, [string, number][]][];
  keys: Record<string, number>;
};

const FindYourEntry = () => {
  const [answers, setAnswers] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const done = step === STEPS.length;
  // The source matcher returns the best 8; its "total" counts far-off entries too, so it isn't shown.
  const matches = done ? quiz.results[quiz.keys[answers.join("|")]][1] : [];
  const eligibleCount = matches.filter(([, e]) => e).length;
  const unlocked = status === "sent";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    const profile = answers.map((a, i) => STEPS[i].options.find((o) => o[0] === a)![1]).join(", ");
    try {
      await sendLead(`Find Your Entry quiz lead — ${profile}`, name.trim(), phone);
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  const current = STEPS[step];
  const input = "w-full px-3.5 py-2.5 text-base rounded-lg border border-[#e5e7eb] bg-white outline-none focus:border-[#2FB4E7] focus:ring-2 focus:ring-[#2FB4E7]/20";

  return (
    <section className={`${BG_BASE} ${SECTION_PAD} min-h-[80vh]`}>
      <SEO title="Find Your Defence Entry — Free 5-Question Quiz | Invincio" description="Answer 5 questions and see which Army, Navy, Air Force and Coast Guard entries you can apply for." path="/find-your-entry" />
      <div className={`${CONTAINER} max-w-[640px]`}>
        {!done ? (
          <>
            <p className={EYEBROW}>Step {step + 1} of {STEPS.length}</p>
            <div className="mt-3 h-1 rounded-full bg-[#00568C]/10">
              <div className="h-1 rounded-full bg-[#00568C] transition-[width] duration-300" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
            </div>
            <h1 className={`${H2_LIGHT} mt-8`}>{current.title}</h1>
            <p className={`${BODY_LIGHT} mt-2`}>{current.hint}</p>
            <div className="mt-6 grid gap-3">
              {current.options.map(([id, label, desc]) => {
                const chosen = answers[step] === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={chosen}
                    onClick={() => setAnswers((a) => Object.assign([...a], { [step]: id }))}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-[border-color,background-color] duration-150 active:scale-[0.99] ${chosen ? "border-[#00568C] bg-[#00568C]/5" : "border-[#e5e7eb] bg-white hover:border-[#2FB4E7]"}`}
                  >
                    <span>
                      <span className="block font-sans text-base font-semibold text-[#374151]">{label}</span>
                      {desc && <span className="block font-sans text-sm text-[#6B7280]">{desc}</span>}
                    </span>
                    {chosen && <Check className="w-4 h-4 shrink-0 text-[#00568C]" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-8 flex justify-between gap-4">
              <button type="button" onClick={() => setStep(step - 1)} disabled={step === 0} className={`${BTN_SECONDARY} disabled:opacity-40`}>Back</button>
              <button type="button" onClick={() => setStep(step + 1)} disabled={!answers[step]} className={`${BTN_PRIMARY} disabled:opacity-40`}>
                {step === STEPS.length - 1 ? "See my entries" : "Next"}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className={EYEBROW}>Your result</p>
            <h1 className={`${H2_LIGHT} mt-2`}>{matches.length ? `${eligibleCount} eligible, ${matches.length - eligibleCount} near miss` : "No direct match found"}</h1>
            <p className={`${BODY_LIGHT} mt-2`}>Indicative only. Confirm age and qualification rules in the official notification.</p>

            <ul className="mt-6 grid gap-3">
              {matches.map(([slug, eligible], i) => {
                const entry = quiz.entries[slug];
                if (i >= FREE && !unlocked) {
                  return (
                    <li key={slug} className="flex items-center gap-3 rounded-xl border border-dashed border-[#00568C]/30 bg-white p-4 font-sans text-sm text-[#6B7280]">
                      <Lock className="w-4 h-4" /> Locked entry
                    </li>
                  );
                }
                return (
                  <li key={slug} className="rounded-xl border border-[#e5e7eb] bg-white p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-lg font-bold text-[#00568C]">{entry.short}</span>
                      <span className={`rounded-full px-2 py-0.5 font-sans text-xs font-semibold ${eligible ? "bg-green-100 text-green-800" : "bg-[#F6B828]/15 text-[#8a6410]"}`}>{eligible ? "Eligible" : "Near miss"}</span>
                      <span className="font-sans text-xs text-[#6B7280]">{FORCE[entry.force] ?? entry.force}</span>
                    </div>
                    <p className="mt-1 font-sans text-sm text-[#374151]">{entry.name}</p>
                  </li>
                );
              })}
            </ul>

            <div className={`${CARD_LIGHT} mt-6`}>
              {unlocked ? (
                <p role="status" className={BODY_LIGHT}>Thank you, {name.trim()}. An Invincio mentor will call you to go through your entries and how to prepare.</p>
              ) : (
                <form onSubmit={submit} className="grid gap-3">
                  <p className="font-serif text-xl font-bold text-[#00568C]">
                    {matches.length > FREE ? "Unlock your other matches" : "Talk to a mentor about your options"}
                  </p>
                  <p className="font-sans text-sm text-[#6B7280]">Free. A mentor will call you with a preparation roadmap.</p>
                  <input className={input} aria-label="Full name" placeholder="Full name" autoComplete="name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
                  <input className={input} aria-label="Phone number" placeholder="10-digit phone number" type="tel" inputMode="numeric" autoComplete="tel" required pattern="\d{10}" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} />
                  <button type="submit" disabled={status === "sending"} className={`${BTN_PRIMARY} justify-center disabled:opacity-60`}>
                    {status === "sending" ? "Sending…" : matches.length > FREE ? "Show my matches" : "Request a call"}
                  </button>
                  {status === "error" && (
                    <p role="alert" className="font-sans text-sm text-red-600">
                      Something went wrong. Please try again or <a className="underline" href={waHref(WA_TEXT_MODAL)} target="_blank" rel="noopener noreferrer">WhatsApp us</a>.
                    </p>
                  )}
                </form>
              )}
            </div>
            <button type="button" onClick={() => { setStep(0); setAnswers([]); }} className="mt-6 font-sans text-sm font-medium text-[#6B7280] hover:text-[#00568C]">Start again</button>
          </>
        )}
      </div>
    </section>
  );
};

export default FindYourEntry;
