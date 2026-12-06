import { useEffect, useRef, useState } from "react";
import { Session } from "@supabase/supabase-js";
import { Capacitor } from "@capacitor/core";
import supabase from "@/lib/supabaseClient";
import { hardNavigate } from "@/lib/navigation";

const RESET_PASSWORD_PATH = "/reset-password";

type SetAnonymous = (isAnonymous: boolean) => void;

export function useHomeSessionSync(
  initialSession: Session | null,
  setAnonymous: SetAnonymous
) {
  const [liveSession, setLiveSession] = useState<Session | null>(initialSession);
  const [showProfileSetupModal, setShowProfileSetupModal] = useState(false);
  const previousSessionRef = useRef<Session | null>(null);

  useEffect(() => {
    setAnonymous(!liveSession);
  }, [liveSession, setAnonymous]);

  useEffect(() => {
    if (!supabase) return;

    setLiveSession(initialSession);
    previousSessionRef.current = initialSession;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event: string, newSession: Session | null) => {
        const isNewSignup =
          !previousSessionRef.current && newSession && event === "SIGNED_IN";

        setLiveSession(newSession);
        previousSessionRef.current = newSession;

        // Supabase signs the user in from a recovery link and fires
        // PASSWORD_RECOVERY. If the link lands here (e.g. the redirect URL
        // isn't on Supabase's allowlist so it falls back to the Site URL),
        // send the user to the set-password form instead of leaving them
        // signed in with no way to change their password. The native app
        // handles recovery through its own deep-link flow.
        if (
          event === "PASSWORD_RECOVERY" &&
          !Capacitor.isNativePlatform() &&
          window.location.pathname !== RESET_PASSWORD_PATH
        ) {
          hardNavigate(RESET_PASSWORD_PATH);
          return;
        }

        if (isNewSignup && newSession?.user) {
          const userData = newSession.user.user_metadata;
          const hasName = userData?.first_name || userData?.full_name;
          if (!hasName) {
            setTimeout(() => {
              setShowProfileSetupModal(true);
            }, 500);
          }
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [initialSession]);

  return {
    liveSession,
    showProfileSetupModal,
    setShowProfileSetupModal,
  };
}
