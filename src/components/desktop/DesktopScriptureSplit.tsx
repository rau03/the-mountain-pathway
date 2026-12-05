import React, { useEffect, useRef } from "react";
import { useStore } from "@/lib/store/useStore";
import { pathwayData } from "@/lib/pathway-data";
import { BIBLE_TRANSLATIONS, type BibleTranslation } from "@/lib/psalm139";
import { DesktopStepSplit } from "./DesktopStepSplit";

/** Step 2 (stepIndex 1): scripture reading. */
export const isDesktopScriptureStep = (currentStep: number) =>
  currentStep === 1;

const TRANSLATIONS: BibleTranslation[] = ["KJV", "ESV", "NLT", "NASB", "CSB"];

/**
 * Desktop split layout for Step 2: prompt and translation chips on the
 * left; the passage scrolls inside its own panel on the right, so it stays
 * put while the rest of the page does not scroll.
 */
export const DesktopScriptureSplit: React.FC = () => {
  const step = pathwayData[1];
  const { bibleTranslation, setBibleTranslation } = useStore();
  const scriptureText = BIBLE_TRANSLATIONS[bibleTranslation];
  const panelRef = useRef<HTMLDivElement>(null);

  // A different translation is a different text: start from the top.
  useEffect(() => {
    if (panelRef.current) panelRef.current.scrollTop = 0;
  }, [bibleTranslation]);

  return (
    <DesktopStepSplit
      eyebrow={`Step ${step.stepIndex + 1}`}
      title={step.title}
      subtitle={step.subtitle}
      prompt={step.prompt}
      rightColumn="narrow"
      leftExtra={
        <div className="space-y-3 pt-2">
          <div
            role="group"
            aria-label="Bible translation"
            className="flex flex-wrap gap-2"
          >
            {TRANSLATIONS.map((translation) => {
              const isActive = translation === bibleTranslation;
              return (
                <button
                  key={translation}
                  type="button"
                  onClick={() => setBibleTranslation(translation)}
                  aria-pressed={isActive}
                  className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-brand-gold text-slate-900"
                      : "border border-white/25 bg-black/25 text-white hover:bg-black/35"
                  }`}
                >
                  {translation}
                </button>
              );
            })}
          </div>
          {step.content?.instructions && (
            <p className="text-sm italic text-white/95 [text-shadow:0_1px_4px_rgba(0,0,0,0.5)]">
              {step.content.instructions}
            </p>
          )}
        </div>
      }
    >
      <div
        ref={panelRef}
        role="region"
        aria-label="Psalm 139"
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-white/40 bg-[#f8f4ea] py-6 pl-10 pr-6 font-serif text-lg text-slate-900 shadow-lg scrollbar-thin focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
      >
        <h3 className="mb-4 font-sans text-xs font-semibold uppercase tracking-[0.2em] text-amber-800">
          Psalm 139
        </h3>
        <div className="leading-relaxed">
          {scriptureText.split("\n").map((line, i) => {
            const trimmed = line.trim();
            const isAttribution =
              trimmed.startsWith("—") || trimmed.startsWith("--");

            if (!trimmed) {
              return <div key={i} className="h-3" aria-hidden="true" />;
            }

            return (
              <p
                key={i}
                className={
                  isAttribution
                    ? "mt-6 whitespace-pre-line text-right text-sm italic text-slate-700"
                    : "psalm-verse whitespace-pre-line"
                }
              >
                {line}
              </p>
            );
          })}
        </div>
      </div>
    </DesktopStepSplit>
  );
};
