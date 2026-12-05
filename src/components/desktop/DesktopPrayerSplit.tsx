import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useStore } from "@/lib/store/useStore";
import { pathwayData, pathwayContent } from "@/lib/pathway-data";
import { DesktopStepSplit } from "./DesktopStepSplit";

/** Step 9 (stepIndex 8): "Commit in Prayer". */
export const isDesktopPrayerStep = (currentStep: number) => currentStep === 8;

// Same framework InputScreen shows on Step 9 (kept separate so the shared
// mobile/desktop screen stays untouched).
const prayerGuidance = [
  {
    title: "Adoration",
    content:
      "Begin by acknowledging who God is. Praise Him for His character, His love, and His faithfulness in your life.",
  },
  {
    title: "Confession",
    content:
      "Honestly bring before God any areas where you've fallen short. Ask for His forgiveness and cleansing.",
  },
  {
    title: "Thanksgiving",
    content:
      "Thank God for His blessings, His provision, and the ways He has worked in your situation.",
  },
  {
    title: "Supplication",
    content:
      "Present your requests, concerns, and needs to God. Ask for His guidance and intervention.",
  },
  {
    title: "Surrender",
    content:
      "Release control of your situation to God. Trust Him with the outcome and commit to following His lead.",
  },
];

/**
 * Desktop split layout for Step 9: prompt on the left; on the right a single
 * panel holding a collapsible prayer guide (scrolls inside the panel) above
 * the text box, which always keeps room to write.
 */
export const DesktopPrayerSplit: React.FC = () => {
  const step = pathwayData[8];
  const { currentEntry, updateResponse } = useStore();
  const [guideOpen, setGuideOpen] = useState(false);

  const value =
    currentEntry.responses[step.key as keyof typeof currentEntry.responses] ||
    "";

  return (
    <DesktopStepSplit
      eyebrow={`Step ${step.stepIndex + 1} · ${step.subtitle}`}
      title={step.title}
      prompt={step.prompt}
      leftExtra={
        step.content?.specialMessage ? (
          <p className="pt-2 text-sm italic text-white/95 [text-shadow:0_1px_4px_rgba(0,0,0,0.5)]">
            {step.content.specialMessage}
          </p>
        ) : null
      }
    >
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-2">
        <div className="flex max-h-[32rem] min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-white/50 bg-white/65 shadow-lg backdrop-blur-md">
          <button
            type="button"
            onClick={() => setGuideOpen((o) => !o)}
            aria-expanded={guideOpen}
            aria-controls="desktop-prayer-guide"
            className="flex shrink-0 cursor-pointer items-center justify-between border-b border-slate-300/70 px-6 py-3 text-left text-sm font-semibold text-amber-800 hover:bg-black/5"
          >
            <span>Need a guide for prayer?</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                guideOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {guideOpen && (
            <div
              id="desktop-prayer-guide"
              role="region"
              aria-label="Prayer guide"
              tabIndex={0}
              className="max-h-[45%] shrink-0 space-y-3 overflow-y-auto border-b border-slate-300/70 px-6 py-4 scrollbar-thin focus:outline-none"
            >
              <p className="text-sm text-slate-800">
                Here&apos;s a simple framework to help structure your prayer:
              </p>
              {prayerGuidance.map((guide) => (
                <div
                  key={guide.title}
                  className="border-l-2 border-brand-gold/70 pl-4"
                >
                  <h4 className="text-sm font-semibold text-slate-900">
                    {guide.title}
                  </h4>
                  <p className="text-sm leading-relaxed text-slate-800">
                    {guide.content}
                  </p>
                </div>
              ))}
            </div>
          )}

          <textarea
            aria-label={step.title}
            value={value}
            onChange={(e) => updateResponse(step.key, e.target.value)}
            placeholder={pathwayContent.general.textareaPlaceholder}
            className="min-h-[140px] w-full flex-1 resize-none bg-transparent p-6 font-serif text-lg leading-relaxed text-slate-900 placeholder:italic placeholder:text-slate-600 focus:outline-none"
          />
        </div>
        <p className="text-right text-xs text-white/95 [text-shadow:0_1px_4px_rgba(0,0,0,0.5)]">
          {pathwayContent.general.characterCountText.replace(
            "{count}",
            value.length.toString()
          )}
        </p>
      </div>
    </DesktopStepSplit>
  );
};
