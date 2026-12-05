import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store/useStore";

/**
 * Silence-timer state for the desktop Step 1 panel. Mirrors the logic in
 * TimerScreen (kept separate so the shared mobile/desktop screen stays
 * untouched): store-backed duration + active flag, local countdown, chime
 * on completion.
 */
export function useDesktopSilenceTimer() {
  const { silenceTimer, setSilenceTimer, isTimerActive, startTimer, stopTimer } =
    useStore();
  const [timeLeft, setTimeLeft] = useState(silenceTimer * 60);
  const [hasStarted, setHasStarted] = useState(false);
  const chimeRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setTimeLeft(silenceTimer * 60);
  }, [silenceTimer]);

  useEffect(() => {
    if (!isTimerActive) return;
    const id = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [isTimerActive]);

  useEffect(() => {
    if (timeLeft === 0 && isTimerActive) {
      chimeRef.current?.play().catch((err) => {
        console.warn("[chime] Playback blocked:", err);
      });
      if (chimeRef.current) chimeRef.current.currentTime = 0;
      stopTimer();
    }
  }, [timeLeft, isTimerActive, stopTimer]);

  useEffect(
    () => () => {
      if (chimeRef.current) {
        chimeRef.current.pause();
        chimeRef.current = null;
      }
    },
    []
  );

  const start = useCallback(() => {
    setHasStarted(true);
    startTimer();
    if (!chimeRef.current) {
      chimeRef.current = new Audio("/chime.wav");
      chimeRef.current.volume = 0.5;
      chimeRef.current.load();
    }
  }, [startTimer]);

  const pause = useCallback(() => stopTimer(), [stopTimer]);

  const reset = useCallback(() => {
    stopTimer();
    setTimeLeft(silenceTimer * 60);
    setHasStarted(false);
  }, [stopTimer, silenceTimer]);

  return {
    silenceTimer,
    setSilenceTimer,
    isTimerActive,
    timeLeft,
    hasStarted,
    progress: ((silenceTimer * 60 - timeLeft) / (silenceTimer * 60)) * 100,
    start,
    pause,
    reset,
  };
}
