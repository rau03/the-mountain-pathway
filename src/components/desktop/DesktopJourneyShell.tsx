import React from "react";
import { DesktopHeaderCompact } from "./DesktopHeaderCompact";

interface DesktopJourneyShellProps {
  /** Account + audio controls shown at the right of the header. */
  headerControls?: React.ReactNode;
  /** Pinned footer (DesktopSaveFooter). */
  footer: React.ReactNode;
  /** "stacked": centered 672px column that scrolls. "split": full-width,
   *  full-height region the child fills itself (no outer scroll). */
  layout?: "stacked" | "split";
  /** Scroll container ref, used by useDesktopStepScrollReset. */
  scrollRef?: React.Ref<HTMLDivElement>;
  children: React.ReactNode;
}

/**
 * Desktop (web, >= lg) journey frame: compact header, a flexible content
 * region (`flex-1 min-h-0` so children can fill the height and scroll
 * internally), and a pinned footer. Fills its parent; the parent supplies
 * the height and background.
 */
export const DesktopJourneyShell: React.FC<DesktopJourneyShellProps> = ({
  headerControls,
  footer,
  layout = "stacked",
  scrollRef,
  children,
}) => (
  <div className="flex h-full min-h-0 w-full flex-col">
    <DesktopHeaderCompact controls={headerControls} />

    {layout === "split" ? (
      <div
        ref={scrollRef}
        data-layout="split"
        className="flex min-h-0 flex-1 justify-center px-8 pb-4 pt-3"
      >
        <div className="h-full min-h-0 w-full max-w-[1200px]">{children}</div>
      </div>
    ) : (
      <div
        ref={scrollRef}
        className="flex min-h-0 flex-1 justify-center overflow-y-auto px-8 scrollbar-thin"
      >
        <div className="w-full max-w-[672px] py-4">{children}</div>
      </div>
    )}

    <div className="flex-shrink-0 bg-black/30 px-8 py-2 backdrop-blur-sm">
      {footer}
    </div>
  </div>
);
