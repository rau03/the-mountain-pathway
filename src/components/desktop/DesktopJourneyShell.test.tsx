import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { DesktopJourneyShell } from "./DesktopJourneyShell";

const resetJourney = vi.fn();
const storeState = { currentStep: 2, resetJourney };

vi.mock("@/lib/store/useStore", () => ({
  useStore: () => storeState,
}));

describe("DesktopJourneyShell", () => {
  beforeEach(() => {
    resetJourney.mockReset();
    storeState.currentStep = 2;
  });

  it("renders header controls, content and footer, with a min-h-0 flexible content region", () => {
    render(
      <DesktopJourneyShell
        headerControls={<span>controls</span>}
        footer={<span>footer</span>}
      >
        <span>content</span>
      </DesktopJourneyShell>
    );

    expect(screen.getByText("controls")).toBeInTheDocument();
    expect(screen.getByText("footer")).toBeInTheDocument();
    const region = screen.getByText("content").parentElement!.parentElement!;
    expect(region).toHaveClass("min-h-0", "flex-1", "overflow-y-auto");
  });

  it("marks the current step and completed steps in the dot nav", () => {
    render(
      <DesktopJourneyShell footer={null}>
        <span />
      </DesktopJourneyShell>
    );

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(9);
    expect(items[2]).toHaveAttribute("aria-current", "step");
    expect(items[1]).not.toHaveAttribute("aria-current");
  });

  it("renders a non-interactive scrim behind the header for contrast on bright photos", () => {
    render(
      <DesktopJourneyShell footer={null}>
        <span />
      </DesktopJourneyShell>
    );
    const scrim = screen.getByTestId("desktop-header-scrim");
    expect(scrim).toHaveAttribute("aria-hidden", "true");
    expect(scrim).toHaveClass("pointer-events-none", "bg-gradient-to-b");
  });

  it("returns home via the wordmark", () => {
    render(
      <DesktopJourneyShell footer={null}>
        <span />
      </DesktopJourneyShell>
    );
    fireEvent.click(screen.getByText("The Mountain Pathway"));
    expect(resetJourney).toHaveBeenCalledTimes(1);
  });
});
