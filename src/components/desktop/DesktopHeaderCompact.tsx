import React from "react";
import { useStore } from "@/lib/store/useStore";
import { pathwayData } from "@/lib/pathway-data";

interface DesktopHeaderCompactProps {
  /** Right-hand slot: account + audio controls. */
  controls?: React.ReactNode;
}

/**
 * ~56px header for the desktop split layout: wordmark (returns home), step
 * dots, and the account/audio controls. Replaces HeaderDesktop (~140px).
 */
export const DesktopHeaderCompact: React.FC<DesktopHeaderCompactProps> = ({
  controls,
}) => {
  const { currentStep, resetJourney } = useStore();

  return (
    <header className="relative grid h-14 flex-shrink-0 grid-cols-[1fr_auto_1fr] items-center px-7">
      {/* Soft dark gradient so the wordmark and step dots stay legible over
          bright photos; fades out just below the header. */}
      <div
        aria-hidden="true"
        data-testid="desktop-header-scrim"
        className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/55 via-black/25 to-transparent"
      />
      <button
        type="button"
        onClick={resetJourney}
        className="relative z-10 justify-self-start cursor-pointer border-none bg-transparent p-0 text-sm font-semibold uppercase tracking-[0.18em] text-brand-gold transition-opacity hover:opacity-80 [text-shadow:0_1px_3px_rgba(0,0,0,0.6)]"
      >
        The Mountain Pathway
      </button>

      <nav aria-label="Journey progress" className="relative z-10">
        <ol className="flex items-center gap-1.5">
          {pathwayData.map((step) => {
            const isActive = currentStep === step.stepIndex;
            const isCompleted = currentStep > step.stepIndex;
            return (
              <li
                key={step.stepIndex}
                aria-current={isActive ? "step" : undefined}
                title={step.title}
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-brand-gold text-black shadow-md"
                    : isCompleted
                    ? "bg-brand-gold/60 text-black/70"
                    : "bg-black/35 text-white/70"
                }`}
              >
                {step.stepIndex + 1}
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="relative z-10 flex items-center justify-self-end gap-2">{controls}</div>
    </header>
  );
};
