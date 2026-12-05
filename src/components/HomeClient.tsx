"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import { Session } from "@supabase/supabase-js";
import { useStore } from "@/lib/store/useStore";
import { LandingPage } from "@/components/LandingPage";
import { HeaderDesktop } from "@/components/HeaderDesktop";
import { DesktopSaveFooter } from "@/components/DesktopSaveFooter";
import { DesktopJourneyShell } from "@/components/desktop/DesktopJourneyShell";
import {
  DesktopInputSplit,
  isDesktopInputSplitStep,
} from "@/components/desktop/DesktopInputSplit";
import {
  DesktopPrayerSplit,
  isDesktopPrayerStep,
} from "@/components/desktop/DesktopPrayerSplit";
import {
  DesktopScriptureSplit,
  isDesktopScriptureStep,
} from "@/components/desktop/DesktopScriptureSplit";
import {
  DesktopTimerSplit,
  isDesktopTimerStep,
} from "@/components/desktop/DesktopTimerSplit";
import { SimpleAudioPlayer } from "@/components/SimpleAudioPlayer";
import { Button } from "@/components/ui/button";
import { useHomeSessionSync } from "@/hooks/useHomeSessionSync";
import { useNativeAuthDeepLink } from "@/hooks/useNativeAuthDeepLink";
import { useJourneyBackground } from "@/hooks/useJourneyBackground";
import { useViewportFlags } from "@/hooks/useViewportFlags";
import { useDesktopSplitLayout } from "@/hooks/useDesktopSplitLayout";
import { useDesktopStepScrollReset } from "@/hooks/useDesktopStepScrollReset";
import { useUnsavedJourneyUnloadGuard } from "@/hooks/useUnsavedJourneyUnloadGuard";
import { useJourneyAutoSave } from "@/hooks/useJourneyAutoSave";

type AuthModalIntent = "save" | "account" | null;

const JourneyScreen = dynamic(
  () => import("@/components/JourneyScreen").then((mod) => mod.JourneyScreen)
);
const SummaryScreen = dynamic(
  () => import("@/components/SummaryScreen").then((mod) => mod.SummaryScreen)
);
const DesktopAuthSection = dynamic(
  () =>
    import("@/components/DesktopAuthSection").then(
      (mod) => mod.DesktopAuthSection
    )
);
const MobileJourneyLayout = dynamic(
  () =>
    import("@/components/MobileJourneyLayout").then(
      (mod) => mod.MobileJourneyLayout
    )
);
const AuthModal = dynamic(() => import("@/components/AuthModal"), {
  ssr: false,
});
const SoftGateModal = dynamic(() => import("@/components/SoftGateModal"), {
  ssr: false,
});
const WelcomeInfoModal = dynamic(() => import("@/components/WelcomeInfoModal"), {
  ssr: false,
});
const ProfileSetupModal = dynamic(
  () => import("@/components/ProfileSetupModal"),
  {
    ssr: false,
  }
);
const NativeResetPassword = dynamic(
  () => import("@/components/NativeResetPassword"),
  {
    ssr: false,
  }
);

export default function HomeClient({ session }: { session: Session | null }) {
  const { currentStep, setCurrentStep, setAnonymous, startJourney } =
    useStore();
  const { liveSession, showProfileSetupModal, setShowProfileSetupModal } =
    useHomeSessionSync(session, setAnonymous);
  const { showNativeResetPassword, setShowNativeResetPassword } =
    useNativeAuthDeepLink(liveSession);
  const { currentBackground, desktopAlignment } =
    useJourneyBackground(currentStep);
  const { isMobile } = useViewportFlags();
  // Redesigned desktop journey layout: web only, >= 1024px. Native shells
  // (iPad / Android tablets) and narrower widths keep the stacked layout.
  const useSplitLayout = useDesktopSplitLayout();
  // Shared auth modal state — used both by the mobile-landing "Account"
  // button and the desktop journey footer's Save button (DesktopSaveFooter).
  // `authModalIntent` records which entry point opened it so that a
  // successful sign in/sign up only triggers an auto-save when the modal
  // was opened via Save specifically.
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalIntent, setAuthModalIntent] = useState<AuthModalIntent>(null);
  const { autoSaveLoading, autoSaveError, triggerAutoSave, handleRetryAutoSave } =
    useJourneyAutoSave(liveSession);
  const [showSoftGateModal, setShowSoftGateModal] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const desktopScrollRef = useRef<HTMLDivElement>(null);

  // Desktop crossfade state — mirrors MobileJourneyLayout pattern
  const desktopShownBgRef = useRef(currentBackground);
  const [desktopPrevBg, setDesktopPrevBg] = useState<string | null>(null);
  const [desktopFadeOut, setDesktopFadeOut] = useState(false);

  useEffect(() => {
    if (currentBackground === desktopShownBgRef.current) return;

    setDesktopPrevBg(desktopShownBgRef.current);
    desktopShownBgRef.current = currentBackground;
    setDesktopFadeOut(false);

    const fadeTimer = setTimeout(() => setDesktopFadeOut(true), 50);
    const cleanupTimer = setTimeout(() => {
      setDesktopPrevBg(null);
      setDesktopFadeOut(false);
    }, 850);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(cleanupTimer);
    };
  }, [currentBackground]);

  // Reset invalid step to landing page
  useEffect(() => {
    if (currentStep > 9) {
      setCurrentStep(-1);
    }
  }, [currentStep, setCurrentStep]);

  // Toggle body class based on current step
  useEffect(() => {
    if (currentStep === -1) {
      document.body.classList.remove("journey-mode");
    } else {
      document.body.classList.add("journey-mode");
    }
  }, [currentStep]);

  useDesktopStepScrollReset(currentStep, desktopScrollRef);

  const handleAuthModalOpenChange = useCallback((next: boolean) => {
    setShowAuthModal(next);
    if (!next) {
      setAuthModalIntent(null);
    }
  }, []);

  // Desktop journey footer "Save" button (signed out)
  const handleDesktopSaveClick = useCallback(() => {
    setAuthModalIntent("save");
    setShowAuthModal(true);
  }, []);

  // Mobile landing page "Account" button (signed in)
  const handleMobileAccountClick = useCallback(() => {
    setAuthModalIntent("account");
    setShowAuthModal(true);
  }, []);

  // Only auto-save immediately after a successful sign in/sign up when the
  // modal was opened via the Save button specifically — not when opened via
  // the Account button (or any other entry point).
  const handleAuthSuccess = useCallback(
    (authedSession: Session) => {
      triggerAutoSave(currentStep, authedSession);
    },
    [triggerAutoSave, currentStep]
  );

  // Handle "Begin your pathway" button click - opens soft gate modal
  const handleBeginClick = useCallback(() => {
    // If user is already logged in, skip the soft gate and start journey
    if (liveSession) {
      startJourney();
    } else {
      // Show the soft gate modal for non-authenticated users
      setShowSoftGateModal(true);
    }
  }, [liveSession, startJourney]);

  // Handle continuing as guest (from soft gate modal)
  const handleContinueAsGuest = useCallback(() => {
    setAnonymous(true);
    startJourney();
  }, [setAnonymous, startJourney]);

  // Handle successful authentication (from soft gate modal)
  const handleAuthComplete = useCallback(() => {
    setAnonymous(false);
    startJourney();
  }, [setAnonymous, startJourney]);

  const renderCurrentScreen = useCallback(() => {
    if (currentStep === -1) {
      return (
        <LandingPage
          onBeginClick={handleBeginClick}
          onLearnMoreClick={() => setShowWelcomeModal(true)}
        />
      );
    }

    if (currentStep === 9) {
      return <SummaryScreen session={liveSession} />;
    }

    return <JourneyScreen />;
  }, [currentStep, handleBeginClick, liveSession]);

  // This is the stable, desktop-first layout
  // Include summary page (step 9) so it gets the header and footer
  const isJourneyScreen = currentStep > -1 && currentStep <= 9;

  const desktopFooter = (
    <DesktopSaveFooter
      session={liveSession}
      onSaveClick={handleDesktopSaveClick}
      autoSaveLoading={autoSaveLoading}
      autoSaveError={autoSaveError}
      onRetryAutoSave={handleRetryAutoSave}
      onNextStepSave={triggerAutoSave}
    />
  );

  useUnsavedJourneyUnloadGuard();

  if (showNativeResetPassword) {
    return (
      <NativeResetPassword onDone={() => setShowNativeResetPassword(false)} />
    );
  }

  return (
    <div className="relative min-h-screen">
      {/* Desktop Auth Section - Save Button + Audio Controls - Top Right */}
      {!isMobile && !(useSplitLayout && currentStep !== -1) && (
        <DesktopAuthSection session={liveSession} currentStep={currentStep} />
      )}

      {currentStep === -1 ? (
        // Landing Page - Full screen image
        <div
          className="relative min-h-screen bg-cover"
          style={{
            backgroundImage: `url('/homepage-background.v3.jpg')`,
            backgroundPosition: "center 70%",
          }}
        >
          {/* Mobile Controls - Top Right with iOS safe area */}
          {isMobile && (
            <div
              className="absolute right-4 z-50 flex items-center gap-2"
              style={{
                top: "max(calc(env(safe-area-inset-top, 0px) + 1rem), 3.25rem)",
              }}
            >
              {/* Account Button - Only show for authenticated users on landing page */}
              {/* Non-authenticated users will use the soft gate modal */}
              {liveSession && (
                <Button
                  onClick={handleMobileAccountClick}
                  variant="ghost"
                  size="sm"
                  className="bg-black/10 backdrop-blur-sm text-white hover:bg-black/20 px-3 py-2 rounded-full border border-brand-slate/20 text-sm font-medium"
                  aria-label="Account"
                  title="Account settings"
                >
                  Account
                </Button>
              )}

              {/* Audio Controls */}
              <SimpleAudioPlayer context="landing" />
            </div>
          )}

          {/* Content Layer */}
          <div className="relative z-10">
            <LandingPage
              onBeginClick={handleBeginClick}
              onLearnMoreClick={() => setShowWelcomeModal(true)}
            />
          </div>
        </div>
      ) : (
        // Journey Screen - Clean Layout Swap
        <>
          {/* DESKTOP LAYOUT: Full-bleed background with crossfade (visible ≥ 768px) */}
          <div className="hidden md:flex md:flex-col relative h-screen w-full overflow-hidden bg-brand-stone">
            {/* Background Image Crossfade Container */}
            <div className="absolute inset-0 z-0 overflow-hidden bg-brand-stone">
              <div
                className={`absolute inset-0 bg-cover ${desktopAlignment}`}
                style={{ backgroundImage: `url('${currentBackground}')` }}
              />
              {desktopPrevBg && (
                <div
                  className={`absolute inset-0 bg-cover ${desktopAlignment} transition-opacity duration-[800ms] ease-in-out ${
                    desktopFadeOut ? "opacity-0" : "opacity-100"
                  }`}
                  style={{ backgroundImage: `url('${desktopPrevBg}')` }}
                />
              )}
            </div>

            {/* Content Layer */}
            {useSplitLayout ? (
              <div className="relative z-10 h-screen overflow-hidden">
                <DesktopJourneyShell
                  layout={
                    isDesktopInputSplitStep(currentStep) ||
                    isDesktopScriptureStep(currentStep) ||
                    isDesktopPrayerStep(currentStep) ||
                    currentStep === 9 ||
                    isDesktopTimerStep(currentStep)
                      ? "split"
                      : "stacked"
                  }
                  scrollRef={desktopScrollRef}
                  headerControls={
                    <DesktopAuthSection
                      inline
                      session={liveSession}
                      currentStep={currentStep}
                    />
                  }
                  footer={desktopFooter}
                >
                  {isDesktopTimerStep(currentStep) ? (
                    <DesktopTimerSplit />
                  ) : currentStep === 9 ? (
                    <SummaryScreen session={liveSession} layout="split" />
                  ) : isDesktopPrayerStep(currentStep) ? (
                    <DesktopPrayerSplit />
                  ) : isDesktopScriptureStep(currentStep) ? (
                    <DesktopScriptureSplit />
                  ) : isDesktopInputSplitStep(currentStep) ? (
                    <DesktopInputSplit />
                  ) : (
                    renderCurrentScreen()
                  )}
                </DesktopJourneyShell>
              </div>
            ) : (
            <div className="relative z-10 flex flex-col h-screen p-8 overflow-hidden">
              {/* Header */}
              {isJourneyScreen && (
                <div className="flex-shrink-0">
                  <HeaderDesktop />
                </div>
              )}

              {/* Main Content - Scrollable */}
              <div
                ref={desktopScrollRef}
                className="flex-grow flex flex-col py-6 overflow-y-auto scrollbar-thin items-center"
              >
                <div className="w-full max-w-[672px]">
                  {renderCurrentScreen()}
                </div>
              </div>

              {/* Footer */}
              {isJourneyScreen && (
                <div className="flex-shrink-0 pt-5 pb-1">{desktopFooter}</div>
              )}
            </div>
            )}
          </div>

          {/* MOBILE LAYOUT: Fading bottom sheet (visible < 768px) */}
          <div className="md:hidden">
            <MobileJourneyLayout session={liveSession} />
          </div>
        </>
      )}

      {/* Auth Modal — shared by the mobile homepage "Account" button and the
          desktop journey footer's "Save" button (DesktopSaveFooter). */}
      <AuthModal
        open={showAuthModal}
        onOpenChange={handleAuthModalOpenChange}
        session={liveSession}
        onAuthSuccess={authModalIntent === "save" ? handleAuthSuccess : undefined}
      />

      {/* Soft Gate Modal for journey start */}
      <SoftGateModal
        open={showSoftGateModal}
        onOpenChange={setShowSoftGateModal}
        onContinueAsGuest={handleContinueAsGuest}
        onAuthComplete={handleAuthComplete}
      />

      {/* Welcome Info Modal for "Who is this for?" */}
      <WelcomeInfoModal
        open={showWelcomeModal}
        onOpenChange={setShowWelcomeModal}
      />

      {/* Profile Setup Modal for new users */}
      <ProfileSetupModal
        open={showProfileSetupModal}
        onOpenChange={setShowProfileSetupModal}
        onComplete={() => {
          // Profile setup complete, user can continue
        }}
      />
    </div>
  );
}
