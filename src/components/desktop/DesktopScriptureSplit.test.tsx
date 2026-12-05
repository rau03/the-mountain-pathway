import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  DesktopScriptureSplit,
  isDesktopScriptureStep,
} from "./DesktopScriptureSplit";

const setBibleTranslation = vi.fn();
const storeState = { bibleTranslation: "ESV", setBibleTranslation };

vi.mock("@/lib/store/useStore", () => ({
  useStore: () => storeState,
}));

describe("DesktopScriptureSplit", () => {
  beforeEach(() => {
    setBibleTranslation.mockReset();
    storeState.bibleTranslation = "ESV";
  });

  it("applies to step 2 only", () => {
    expect([0, 1, 2].map(isDesktopScriptureStep)).toEqual([false, true, false]);
  });

  it("shows prompt and all five translation chips on the left, with the active one pressed", () => {
    render(<DesktopScriptureSplit />);
    expect(
      screen.getByRole("heading", { name: "Ground Yourself In Scripture" })
    ).toBeInTheDocument();
    for (const t of ["KJV", "ESV", "NLT", "NASB", "CSB"]) {
      expect(screen.getByRole("button", { name: t })).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "ESV" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("changes translation via the chips", () => {
    render(<DesktopScriptureSplit />);
    fireEvent.click(screen.getByRole("button", { name: "KJV" }));
    expect(setBibleTranslation).toHaveBeenCalledWith("KJV");
  });

  it("renders the passage in its own scrolling, focusable panel", () => {
    const { container } = render(<DesktopScriptureSplit />);
    const panel = screen.getByRole("region", { name: "Psalm 139" });
    expect(panel).toHaveClass("overflow-y-auto", "min-h-0", "flex-1");
    expect(panel).toHaveAttribute("tabindex", "0");
    expect(container.querySelectorAll(".psalm-verse").length).toBeGreaterThan(5);
  });
});
