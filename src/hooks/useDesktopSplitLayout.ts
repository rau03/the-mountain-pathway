import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";

/** Matches Tailwind's `lg` breakpoint (--breakpoint-lg in globals.css). */
const MIN_WIDTH_QUERY = "(min-width: 1024px)";

/**
 * True only for the redesigned desktop journey layout: a web browser at
 * >= 1024px. Native shells (iPad / Android tablets in Capacitor) and
 * narrower widths keep the existing stacked layout.
 *
 * Defaults to false so SSR, hydration and environments without matchMedia
 * (jsdom) all render the existing layout; the value resolves after mount.
 */
export function useDesktopSplitLayout(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      setEnabled(false);
      return;
    }
    if (typeof window.matchMedia !== "function") return;

    const mql = window.matchMedia(MIN_WIDTH_QUERY);
    const update = () => setEnabled(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  return enabled;
}
