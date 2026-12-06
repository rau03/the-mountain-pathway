import React from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { pathwayData, pathwayContent } from "@/lib/pathway-data";
import { Button } from "@/components/ui/button";
import { DesktopStepSplit } from "./DesktopStepSplit";
import { useDesktopSilenceTimer } from "./useDesktopSilenceTimer";

/** Step 1 (stepIndex 0): the silence timer. */
export const isDesktopTimerStep = (currentStep: number) => currentStep === 0;

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
};

/**
 * Desktop split layout for Step 1: prompt on the left; timer, duration
 * chips and Begin Silence centered in a translucent panel on the right.
 */
export const DesktopTimerSplit: React.FC = () => {
  const step = pathwayData[0];
  const t = useDesktopSilenceTimer();
  const copy = pathwayContent.timerScreen;

  return (
    <DesktopStepSplit
      eyebrow={`Step ${step.stepIndex + 1}`}
      title={step.title}
      subtitle={step.subtitle}
      prompt={step.prompt}
    >
      <div className="my-auto flex w-full max-w-md flex-col items-center gap-6 self-center rounded-2xl border border-white/10 bg-black/35 px-8 py-10 backdrop-blur-sm">
        <div
          role="timer"
          aria-live="off"
          className="font-light tabular-nums text-8xl leading-none text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.65)]"
        >
          {formatTime(t.timeLeft)}
        </div>

        {t.hasStarted && (
          <div className="h-1 w-64 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full bg-brand-gold transition-all duration-1000 ease-linear"
              style={{ width: `${t.progress}%` }}
            />
          </div>
        )}

        {!t.hasStarted ? (
          <>
            <div
              role="group"
              aria-label={copy.durationLabel}
              className="flex justify-center gap-3"
            >
              {[1, 3, 5, 10].map((minutes) => (
                <Button
                  key={minutes}
                  onClick={() => t.setSilenceTimer(minutes)}
                  variant={t.silenceTimer === minutes ? "default" : "ghost"}
                  size="sm"
                  aria-pressed={t.silenceTimer === minutes}
                  className={
                    t.silenceTimer === minutes
                      ? "border border-brand-gold/60 shadow-sm"
                      : "border border-white/25 bg-black/25 text-white hover:bg-black/35"
                  }
                >
                  {minutes}m
                </Button>
              ))}
            </div>
            <Button
              onClick={t.start}
              size="lg"
              className="px-8 py-4 font-semibold shadow-md"
            >
              <Play className="h-5 w-5" />
              <span>{copy.beginButtonText}</span>
            </Button>
          </>
        ) : (
          <div className="flex justify-center gap-4">
            <Button
              onClick={t.isTimerActive ? t.pause : t.start}
              size="lg"
            >
              {t.isTimerActive ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              <span>{t.isTimerActive ? copy.pauseText : copy.resumeText}</span>
            </Button>
            <Button onClick={t.reset} variant="ghost" size="lg">
              <RotateCcw className="h-4 w-4" />
              <span>{copy.resetText}</span>
            </Button>
          </div>
        )}

        {t.timeLeft === 0 && (
          <div className="space-y-1 text-center">
            <p className="font-medium text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.6)]">
              {copy.completionMessage}
            </p>
            <p className="text-sm text-white/90">{copy.completionSubtext}</p>
          </div>
        )}
      </div>
    </DesktopStepSplit>
  );
};
