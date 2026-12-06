import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useHomeSessionSync } from "./useHomeSessionSync";

type AuthCallback = (event: string, session: unknown) => void;
let authCallback: AuthCallback | null = null;
const unsubscribe = vi.fn();

vi.mock("@/lib/supabaseClient", () => ({
  default: {
    auth: {
      onAuthStateChange: (cb: AuthCallback) => {
        authCallback = cb;
        return { data: { subscription: { unsubscribe } } };
      },
    },
  },
}));

const isNative = vi.fn();
vi.mock("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: () => isNative() },
}));

const hardNavigate = vi.fn();
vi.mock("@/lib/navigation", () => ({
  hardNavigate: (path: string) => hardNavigate(path),
}));

const session = { user: { id: "u1", user_metadata: { first_name: "A" } } };

describe("useHomeSessionSync — password recovery", () => {
  beforeEach(() => {
    authCallback = null;
    hardNavigate.mockReset();
    isNative.mockReturnValue(false);
    window.history.pushState({}, "", "/");
  });

  it("redirects to /reset-password on PASSWORD_RECOVERY (web)", () => {
    renderHook(() => useHomeSessionSync(null, vi.fn()));
    act(() => authCallback!("PASSWORD_RECOVERY", session));
    expect(hardNavigate).toHaveBeenCalledWith("/reset-password");
  });

  it("does not redirect on a normal SIGNED_IN", () => {
    renderHook(() => useHomeSessionSync(null, vi.fn()));
    act(() => authCallback!("SIGNED_IN", session));
    expect(hardNavigate).not.toHaveBeenCalled();
  });

  it("does not redirect inside the native app", () => {
    isNative.mockReturnValue(true);
    renderHook(() => useHomeSessionSync(null, vi.fn()));
    act(() => authCallback!("PASSWORD_RECOVERY", session));
    expect(hardNavigate).not.toHaveBeenCalled();
  });

  it("does not redirect when already on /reset-password", () => {
    window.history.pushState({}, "", "/reset-password");
    renderHook(() => useHomeSessionSync(null, vi.fn()));
    act(() => authCallback!("PASSWORD_RECOVERY", session));
    expect(hardNavigate).not.toHaveBeenCalled();
  });
});
