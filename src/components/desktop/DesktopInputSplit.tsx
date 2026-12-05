import React from "react";
import { useStore } from "@/lib/store/useStore";
import { pathwayData, pathwayContent } from "@/lib/pathway-data";
import { DesktopStepSplit } from "./DesktopStepSplit";

/** Steps 3-8 (stepIndex 2-7): the plain "write your response" steps. */
export const isDesktopInputSplitStep = (currentStep: number) =>
  currentStep >= 2 && currentStep <= 7;

/**
 * Desktop split layout for steps 3-8: prompt on the left, text box on the
 * right filling the available height. No icon circle, no card chrome.
 */
export const DesktopInputSplit: React.FC = () => {
  const { currentStep, currentEntry, updateResponse } = useStore();
  const step = pathwayData[currentStep];
  if (!step) return null;

  const value =
    currentEntry.responses[step.key as keyof typeof currentEntry.responses] ||
    "";

  return (
    <DesktopStepSplit
      eyebrow={`Step ${step.stepIndex + 1} · ${step.subtitle}`}
      title={step.title}
      prompt={step.prompt}
    >
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-2">
        <textarea
          aria-label={step.title}
          value={value}
          onChange={(e) => updateResponse(step.key, e.target.value)}
          placeholder={pathwayContent.general.textareaPlaceholder}
          className="max-h-[26rem] min-h-0 w-full flex-1 resize-none rounded-2xl border border-white/50 bg-white/65 p-6 backdrop-blur-md font-serif text-lg leading-relaxed text-slate-900 shadow-lg placeholder:italic placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-gold"
        />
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
