import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useDesktopSplitLayout } from "./useDesktopSplitLayout";

const mockIsNative = vi.fn();
vi.mock("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: () => mockIsNative() },
}));

type Listener = () => void;

function stubMatchMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<Listener>();
  const mql = {
    get matches() {
      return matches;
    },
    addEventListener: (_: string, cb: Listener) => listeners.add(cb),
    removeEventListener: (_: string, cb: Listener) => listeners.delete(cb),
  };
  window.matchMedia = vi.fn(() => mql) as never;
  return (next: boolean) => {
    matches = next;
    listeners.forEach((cb) => cb());
  };
}

describe("useDesktopSplitLayout", () => {
  beforeEach(() => mockIsNative.mockReturnValue(false));
  afterEach(() => {
    // @ts-expect-error restore jsdom default (no matchMedia)
    delete window.matchMedia;
  });

  it("is true on web at >= 1024px and follows viewport changes", () => {
    const setMatches = stubMatchMedia(true);
    const { result } = renderHook(() => useDesktopSplitLayout());
    expect(result.current).toBe(true);
    act(() => setMatches(false));
    expect(result.current).toBe(false);
  });

  it("is false below 1024px", () => {
    stubMatchMedia(false);
    const { result } = renderHook(() => useDesktopSplitLayout());
    expect(result.current).toBe(false);
  });

  it("is false on native platforms (iPad / Android tablets) even when wide", () => {
    mockIsNative.mockReturnValue(true);
    stubMatchMedia(true);
    const { result } = renderHook(() => useDesktopSplitLayout());
    expect(result.current).toBe(false);
  });

  it("is false when matchMedia is unavailable", () => {
    const { result } = renderHook(() => useDesktopSplitLayout());
    expect(result.current).toBe(false);
  });
});
