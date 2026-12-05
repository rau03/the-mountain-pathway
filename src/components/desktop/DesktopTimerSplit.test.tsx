import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { DesktopTimerSplit, isDesktopTimerStep } from "./DesktopTimerSplit";

const setSilenceTimer = vi.fn();
const startTimer = vi.fn(() => {
  storeState.isTimerActive = true;
});
const stopTimer = vi.fn(() => {
  storeState.isTimerActive = false;
});
const storeState = {
  silenceTimer: 3,
  isTimerActive: false,
  setSilenceTimer,
  startTimer,
  stopTimer,
};

vi.mock("@/lib/store/useStore", () => ({
  useStore: () => storeState,
}));

describe("DesktopTimerSplit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    storeState.silenceTimer = 3;
    storeState.isTimerActive = false;
    setSilenceTimer.mockClear();
    startTimer.mockClear();
    stopTimer.mockClear();
    vi.stubGlobal(
      "Audio",
      class {
        volume = 1;
        currentTime = 0;
        load() {}
        pause() {}
        play() {
          return Promise.resolve();
        }
      }
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("applies to step 1 only", () => {
    expect([-1, 0, 1, 2].map(isDesktopTimerStep)).toEqual([
      false,
      true,
      false,
      false,
    ]);
  });

  it("shows prompt on the left and timer, chips and Begin Silence on the right", () => {
    render(<DesktopTimerSplit />);
    expect(screen.getByText("STEP 1", { exact: false })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Center Your Heart" })
    ).toBeInTheDocument();
    expect(screen.getByRole("timer")).toHaveTextContent("03:00");
    expect(screen.getByRole("button", { name: "3m" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(
      screen.getByRole("button", { name: /Begin Silence/ })
    ).toBeInTheDocument();
  });

  it("changes duration via the chips", () => {
    render(<DesktopTimerSplit />);
    fireEvent.click(screen.getByRole("button", { name: "5m" }));
    expect(setSilenceTimer).toHaveBeenCalledWith(5);
  });

  it("starts, counts down, pauses and resets", () => {
    render(<DesktopTimerSplit />);
    fireEvent.click(screen.getByRole("button", { name: /Begin Silence/ }));
    expect(startTimer).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "1m" })).toBeNull();

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole("timer")).toHaveTextContent("02:58");

    fireEvent.click(screen.getByRole("button", { name: /Pause/ }));
    expect(stopTimer).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Reset/ }));
    expect(screen.getByRole("timer")).toHaveTextContent("03:00");
    expect(
      screen.getByRole("button", { name: /Begin Silence/ })
    ).toBeInTheDocument();
  });
});
