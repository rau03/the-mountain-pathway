import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { DesktopPrayerSplit, isDesktopPrayerStep } from "./DesktopPrayerSplit";

const updateResponse = vi.fn();
const storeState = {
  currentEntry: { responses: { prayer: "Lord" } as Record<string, string> },
  updateResponse,
};

vi.mock("@/lib/store/useStore", () => ({
  useStore: () => storeState,
}));

describe("DesktopPrayerSplit", () => {
  beforeEach(() => {
    updateResponse.mockReset();
    storeState.currentEntry.responses = { prayer: "Lord" };
  });

  it("applies to step 9 only", () => {
    expect([7, 8, 9].map(isDesktopPrayerStep)).toEqual([false, true, false]);
  });

  it("shows the prompt and final-reflection message on the left", () => {
    render(<DesktopPrayerSplit />);
    expect(
      screen.getByRole("heading", { name: "Commit in Prayer" })
    ).toBeInTheDocument();
    expect(screen.getByText(/This is your final reflection/)).toBeInTheDocument();
  });

  it("keeps the textarea visible with the guide collapsed, then expands the guide inside the same panel", () => {
    render(<DesktopPrayerSplit />);
    const box = screen.getByRole("textbox", { name: "Commit in Prayer" });
    expect(box).toHaveValue("Lord");
    expect(screen.queryByRole("region", { name: "Prayer guide" })).toBeNull();

    const toggle = screen.getByRole("button", { name: /Need a guide for prayer/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const guide = screen.getByRole("region", { name: "Prayer guide" });
    expect(guide).toHaveClass("overflow-y-auto");
    for (const t of ["Adoration", "Confession", "Thanksgiving", "Supplication", "Surrender"]) {
      expect(screen.getByText(t)).toBeInTheDocument();
    }
    // Guide and textarea share one panel; the textarea is still rendered.
    expect(guide.parentElement).toBe(box.parentElement);
    expect(box).toHaveClass("flex-1");
  });

  it("writes typed text to the store", () => {
    render(<DesktopPrayerSplit />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Lord, amen" } });
    expect(updateResponse).toHaveBeenCalledWith("prayer", "Lord, amen");
  });
});
