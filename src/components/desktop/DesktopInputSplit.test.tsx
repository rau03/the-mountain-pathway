import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  DesktopInputSplit,
  isDesktopInputSplitStep,
} from "./DesktopInputSplit";
import { DesktopJourneyShell } from "./DesktopJourneyShell";

const updateResponse = vi.fn();
const storeState = {
  currentStep: 2,
  resetJourney: vi.fn(),
  currentEntry: { responses: { respond: "hello" } as Record<string, string> },
  updateResponse,
};

vi.mock("@/lib/store/useStore", () => ({
  useStore: () => storeState,
}));

describe("DesktopInputSplit", () => {
  beforeEach(() => {
    updateResponse.mockReset();
    storeState.currentStep = 2;
    storeState.currentEntry.responses = { respond: "hello" };
  });

  it("applies to steps 3-8 only", () => {
    expect([0, 1, 2, 7, 8, 9].map(isDesktopInputSplitStep)).toEqual([
      false,
      false,
      true,
      true,
      false,
      false,
    ]);
  });

  it("shows eyebrow, title and prompt on the left with a scrim, and no icon circle", () => {
    const { container } = render(<DesktopInputSplit />);
    expect(screen.getByText(/Step 3 · Define Your Focus/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Name the Issue" })
    ).toBeInTheDocument();
    expect(screen.getByTestId("desktop-left-scrim")).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeNull();
  });

  it("fills the height with the textarea and reports typed changes to the store", () => {
    render(<DesktopInputSplit />);
    const box = screen.getByRole("textbox", { name: "Name the Issue" });
    expect(box).toHaveValue("hello");
    expect(box).toHaveClass("flex-1", "min-h-0", "max-h-[26rem]");
    expect(box.className).not.toMatch(/\bh-48\b/);

    fireEvent.change(box, { target: { value: "hello world" } });
    expect(updateResponse).toHaveBeenCalledWith("respond", "hello world");
  });

  it("shell split layout is full-height with no outer scroll", () => {
    const { container } = render(
      <DesktopJourneyShell layout="split" footer={null}>
        <DesktopInputSplit />
      </DesktopJourneyShell>
    );
    const region = container.querySelector('[data-layout="split"]')!;
    expect(region).toHaveClass("min-h-0", "flex-1");
    expect(region).not.toHaveClass("overflow-y-auto");
  });
});
