import React from "react";

interface DesktopStepSplitProps {
  /** Small gold uppercase line above the title. */
  eyebrow: string;
  title: string;
  /** Optional italic line under the title. */
  subtitle?: string;
  prompt?: string;
  /** Optional extra content under the prompt (e.g. translation chips). */
  leftExtra?: React.ReactNode;
  /** "wide" (default): 2fr/3fr. "narrow": right column capped at 38rem, for
   *  short-line content like verse text. */
  rightColumn?: "wide" | "narrow";
  /** Right-column content; it fills the available height. */
  children: React.ReactNode;
}

/**
 * Two-column frame shared by the desktop journey steps: prompt on the left
 * (over a gradient scrim for contrast on bright photos), interactive panel
 * on the right filling the available height.
 */
export const DesktopStepSplit: React.FC<DesktopStepSplitProps> = ({
  eyebrow,
  title,
  subtitle,
  prompt,
  leftExtra,
  rightColumn = "wide",
  children,
}) => (
  <div
    className={`grid h-full min-h-0 gap-10 ${
      rightColumn === "narrow"
        ? "grid-cols-[minmax(300px,1fr)_minmax(0,38rem)]"
        : "grid-cols-[minmax(300px,2fr)_3fr]"
    }`}
  >
    <section className="relative flex min-h-0 flex-col justify-center">
      {/* Scrim: one element running from the viewport's left edge to just
          past the text. The gradient is measured from its right edge, so
          the shading is solid out to the left with no seam. */}
      <div
        aria-hidden="true"
        data-testid="desktop-left-scrim"
        className="pointer-events-none absolute -inset-y-8 -right-4 [mask-image:linear-gradient(to_bottom,transparent,black_25%,black_75%,transparent)]"
        style={{
          left: "-100vw",
          backgroundImage:
            "linear-gradient(to left, rgba(0,0,0,0) 0, rgba(0,0,0,0.4) 18rem, rgba(0,0,0,0.6) 36rem)",
        }}
      />
      <div className="relative z-10 space-y-3 pr-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-gold [text-shadow:0_1px_4px_rgba(0,0,0,0.6)]">
          {eyebrow}
        </p>
        <h2 className="font-serif text-4xl leading-tight text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.65)]">
          {title}
        </h2>
        {subtitle && (
          <p className="font-serif text-lg italic text-white/90 [text-shadow:0_2px_7px_rgba(0,0,0,0.6)]">
            {subtitle}
          </p>
        )}
        {prompt && (
          <p className="font-serif text-lg leading-relaxed text-white/95 [text-shadow:0_2px_7px_rgba(0,0,0,0.6)]">
            {prompt}
          </p>
        )}
        {leftExtra}
      </div>
    </section>

    <section className="flex min-h-0 flex-col">{children}</section>
  </div>
);
