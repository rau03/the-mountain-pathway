import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Download,
  Copy,
  RotateCcw,
  CheckCircle,
  UploadCloud,
} from "lucide-react";
import { Session } from "@supabase/supabase-js";
import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { useStore } from "@/lib/store/useStore";
import { pathwayData, pathwayContent } from "@/lib/pathway-data";
import { Button } from "@/components/ui/button";
import SaveJourneyModal from "@/components/SaveJourneyModal";
import AuthModal from "@/components/AuthModal";
import { saveJourney, updateJourney } from "@/lib/journeyApi";
import { triggerSuccessHaptic } from "@/lib/capacitorUtils";
import BuyMeCoffeeLink from "@/components/BuyMeCoffeeLink";
import ContactFormModal from "@/components/ContactFormModal";
import { DesktopStepSplit } from "@/components/desktop/DesktopStepSplit";

interface SummaryScreenProps {
  session: Session | null;
  /**
   * "stacked" (default): the original single-column layout, used by mobile
   * and by desktop below 1024px. "split": desktop web >= 1024px — actions on
   * the left (always visible), summary scrolling in its own panel on the right.
   */
  layout?: "stacked" | "split";
}

export const SummaryScreen: React.FC<SummaryScreenProps> = ({
  session,
  layout = "stacked",
}) => {
  const {
    currentEntry,
    startNewJourney,
    currentStep,
    isSaved,
    savedJourneyId,
    savedJourneyTitle,
    markSaved,
  } = useStore();
  const [copied, setCopied] = React.useState(false);
  const [downloading, setDownloading] = React.useState(false);
  const [saveModalOpen, setSaveModalOpen] = React.useState(false);
  const [saveLoading, setSaveLoading] = React.useState(false);
  const [showAuthModal, setShowAuthModal] = React.useState(false);
  const [isMobile, setIsMobile] = React.useState(false);
  const [contactOpen, setContactOpen] = React.useState(false);

  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640); // sm breakpoint
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const handleStartNew = () => {
    startNewJourney();
  };

  const handleSaveJourney = async (title: string) => {
    if (!session?.user) {
      throw new Error("You must be logged in to save a journey.");
    }

    if (!currentEntry) {
      throw new Error("No journey data to save.");
    }

    // Check if journey has any responses
    const hasResponses = Object.values(currentEntry.responses).some(
      (response) => response && response.trim()
    );
    if (!hasResponses) {
      throw new Error("Please add some content to your journey before saving.");
    }

    setSaveLoading(true);

    try {
      const journeyData = {
        title,
        currentEntry,
        currentStep,
        isCompleted: true, // Summary screen means journey is complete
      };

      let savedJourney;
      if (isSaved && savedJourneyId) {
        // Update existing journey
        savedJourney = await updateJourney(savedJourneyId, journeyData);
      } else {
        // Save new journey
        savedJourney = await saveJourney(journeyData);
      }

      // Update store with save status and title
      markSaved(savedJourney.id, title);
    } catch (error) {
      throw error; // Let SaveJourneyModal handle the error display
    } finally {
      setSaveLoading(false);
    }
  };

  const handleSaveClick = async () => {
    await triggerSuccessHaptic();
    if (!session) {
      setShowAuthModal(true);
      return;
    }
    setSaveModalOpen(true);
  };

  const handleCopyToClipboard = async () => {
    const summaryText = generateSummaryText();
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy to clipboard:", err);
    }
  };

  const generateSummaryText = () => {
    const date = new Date().toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    let summary = `${pathwayContent.summaryPage.completionMessage}\n`;
    summary += `Date: ${date}\n\n`;

    pathwayData.forEach((step) => {
      if (
        step.isInput &&
        currentEntry.responses[step.key as keyof typeof currentEntry.responses]
      ) {
        summary += `${step.title.toUpperCase()}\n`;
        summary += `${
          currentEntry.responses[
            step.key as keyof typeof currentEntry.responses
          ]
        }\n\n`;
      }
    });

    return summary;
  };

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      const jsPDF = (await import("jspdf")).jsPDF;
      const pdf = new jsPDF("p", "mm", "a4");

      // Set text color to black for better readability
      pdf.setTextColor(0, 0, 0);

      // Set up the PDF with text content
      pdf.setFontSize(20);
      pdf.text(pathwayContent.appTitle, 20, 30);

      const date = new Date().toLocaleDateString(
        "en-US",
        {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        }
      );

      pdf.setFontSize(12);
      pdf.text(`Date: ${date}`, 20, 45);

      let yPosition = 60;

      pathwayData.forEach((step) => {
        const response =
          currentEntry.responses[
            step.key as keyof typeof currentEntry.responses
          ];
        if (!step.isInput || !response) return;

        // Add response text (split into lines if too long)
        pdf.setFontSize(10);
        pdf.setFont("helvetica", "normal");
        const lines = pdf.splitTextToSize(response, 170);

        // Calculate total height needed for this section
        const titleHeight = 12; // Space for title + gap
        const contentHeight = lines.length * 5; // 5mm per line (improved from 4mm)
        const sectionHeight = titleHeight + contentHeight + 15; // Plus spacing

        // Check if we need a new page (reduced from 250 to 230 for better bottom margin)
        if (yPosition + sectionHeight > 270) {
          pdf.addPage();
          yPosition = 20;
        }

        // Add step title
        pdf.setFontSize(14);
        pdf.setFont("helvetica", "bold");
        pdf.text(step.title.toUpperCase(), 20, yPosition);
        yPosition += 10;

        // Add response text
        pdf.setFontSize(10);
        pdf.setFont("helvetica", "normal");
        pdf.text(lines, 20, yPosition);
        yPosition += lines.length * 5 + 15; // 5mm per line + 15mm spacing
      });

      const dateStr = new Date()
        .toISOString()
        .split("T")[0];
      const filename = `mountain-pathway-${dateStr}.pdf`;

      // Check if running in native app (Capacitor)
      if (Capacitor.isNativePlatform()) {
        const pdfBase64 = pdf.output("datauristring").split(",")[1];

        await Filesystem.writeFile({
          path: filename,
          data: pdfBase64,
          directory: Directory.Cache,
        });

        const { uri } = await Filesystem.getUri({
          path: filename,
          directory: Directory.Cache,
        });

        await Share.share({
          title: "Mountain Pathway Journey",
          text: "My Mountain Pathway journey summary",
          files: [uri],
          dialogTitle: "Save or Share your Journey PDF",
        });
      } else {
        // For web, use standard download
        pdf.save(filename);
      }
    } catch (err) {
      // Don't show error if user just cancelled the share dialog
      if (err instanceof Error && err.message.includes("cancelled")) {
        return;
      }
      alert(
        `Failed to generate PDF: ${
          err instanceof Error ? err.message : "Unknown error"
        }`
      );
    } finally {
      setDownloading(false);
    }
  };

  if (layout === "split") {
    const linkClass = "hover:text-white transition-colors";
    return (
      <DesktopStepSplit
        eyebrow="Complete"
        title={pathwayContent.summaryPage.title}
        subtitle={pathwayContent.summaryPage.subtitle}
        leftExtra={
          <div className="space-y-5 pt-3">
            <div className="flex flex-col items-start gap-3">
              <Button
                onClick={handleSaveClick}
                disabled={saveLoading}
                size="lg"
                className="w-56 font-bold bg-brand-gold text-slate-900 hover:bg-brand-gold/90"
              >
                {isSaved ? (
                  <CheckCircle className="w-5 h-5" />
                ) : (
                  <UploadCloud className="w-5 h-5" />
                )}
                <span>Save Journey</span>
              </Button>

              <Button
                onClick={handleStartNew}
                variant="outline"
                size="lg"
                className="w-56 font-medium"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{pathwayContent.summaryPage.newJourneyButtonText}</span>
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  onClick={handleDownloadPDF}
                  disabled={downloading}
                  variant="ghost"
                  size="sm"
                  className="font-medium text-sm text-white bg-black/30 border border-white/20 backdrop-blur-sm hover:bg-black/40"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {downloading
                      ? pathwayContent.summaryPage.generatingText
                      : pathwayContent.summaryPage.downloadButtonText}
                  </span>
                </Button>
                <Button
                  onClick={handleCopyToClipboard}
                  variant="ghost"
                  size="sm"
                  className="font-medium text-sm text-white bg-black/30 border border-white/20 backdrop-blur-sm hover:bg-black/40"
                >
                  {copied ? (
                    <CheckCircle className="w-4 h-4 text-brand-gold" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>
                    {copied
                      ? pathwayContent.summaryPage.copiedText
                      : pathwayContent.summaryPage.copyButtonText}
                  </span>
                </Button>
              </div>
            </div>

            <div className="space-y-2 text-xs text-white/80 [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Link href="/terms" className={linkClass}>
                  Terms
                </Link>
                <span>·</span>
                <Link href="/privacy" className={linkClass}>
                  Privacy
                </Link>
                <span>·</span>
                <Link href="/data-deletion" className={linkClass}>
                  Data Deletion
                </Link>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setContactOpen(true)}
                  className={linkClass}
                >
                  Contact
                </button>
              </div>
              <p>
                The Mountain Pathway created by{" "}
                <a
                  href="https://www.webdevbyrau.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors underline"
                >
                  webdevbyrau
                </a>
              </p>
            </div>
          </div>
        }
      >
        <div
          id="summary-content"
          role="region"
          aria-label="Journey summary"
          tabIndex={0}
          className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-white/50 bg-white/70 p-8 shadow-lg backdrop-blur-md scrollbar-thin focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
        >
          <div className="space-y-4">
            <div className="text-center border-b border-slate-300 pb-4">
              <h3 className="text-xl font-semibold text-slate-800">
                {pathwayContent.appTitle}
              </h3>
              <p className="text-sm text-brand-slate/70">
                {new Date().toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>

            {pathwayData.map((step) => {
              const response =
                currentEntry.responses[
                  step.key as keyof typeof currentEntry.responses
                ];
              if (!step.isInput || !response) return null;

              return (
                <div key={step.stepIndex} className="space-y-2">
                  <h4 className="font-semibold text-slate-800 uppercase tracking-wide text-sm">
                    {step.title}
                  </h4>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {response}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <SaveJourneyModal
          open={saveModalOpen}
          onOpenChange={setSaveModalOpen}
          onSave={handleSaveJourney}
          isLoading={saveLoading}
          isUpdate={isSaved}
          initialTitle={
            isSaved && savedJourneyTitle
              ? savedJourneyTitle
              : currentEntry.responses.respond || ""
          }
        />
        <AuthModal
          open={showAuthModal}
          onOpenChange={setShowAuthModal}
          session={session}
        />
        <ContactFormModal open={contactOpen} onOpenChange={setContactOpen} />
      </DesktopStepSplit>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex flex-col w-full relative ${isMobile ? "gap-6" : "gap-4"}`}
    >
      {/* Header */}
      <div className="text-center">
        <div className="flex justify-center mb-4">
          <div className="p-4 bg-black/25 backdrop-blur-md rounded-full border border-white/10">
            <CheckCircle className="w-8 h-8 text-brand-gold" />
          </div>
        </div>
        <h2 className="text-3xl font-bold mb-2 text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.65)]">
          {pathwayContent.summaryPage.title}
        </h2>
        <p className="text-lg text-white/90 [text-shadow:0_2px_7px_rgba(0,0,0,0.6)]">
          {pathwayContent.summaryPage.subtitle}
        </p>
      </div>

      {/* Summary Content */}
      <div
        id="summary-content"
        className="bg-white/50 rounded-lg p-8 shadow-md border border-slate-300"
      >
        <div className="space-y-4">
          <div className="text-center border-b border-slate-300 pb-4">
            <h3 className="text-xl font-semibold text-slate-800">
              {pathwayContent.appTitle}
            </h3>
            <p className="text-sm text-brand-slate/70">
              {new Date().toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>

          {pathwayData.map((step) => {
            const response =
              currentEntry.responses[
                step.key as keyof typeof currentEntry.responses
              ];
            if (!step.isInput || !response) return null;

            return (
              <div key={step.stepIndex} className="space-y-2">
                <h4 className="font-semibold text-slate-800 uppercase tracking-wide text-sm">
                  {step.title}
                </h4>
                <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {response}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Action Buttons */}
      <div
        className={`flex flex-col gap-3 justify-center items-center ${isMobile ? "mt-8" : "mt-6"}`}
      >
        <Button
          onClick={handleSaveClick}
          disabled={saveLoading}
          size="lg"
          className="w-56 font-bold bg-brand-gold text-slate-900 hover:bg-brand-gold/90"
        >
          {isSaved ? (
            <CheckCircle className="w-5 h-5" />
          ) : (
            <UploadCloud className="w-5 h-5" />
          )}
          <span>Save Journey</span>
        </Button>

        <Button
          onClick={handleStartNew}
          variant="outline"
          size="lg"
          className="w-56 font-medium"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{pathwayContent.summaryPage.newJourneyButtonText}</span>
        </Button>

        <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
          <Button
            onClick={handleDownloadPDF}
            disabled={downloading}
            variant="ghost"
            size="sm"
            className="font-medium text-sm text-white bg-black/30 border border-white/20 backdrop-blur-sm hover:bg-black/40"
          >
            <Download className="w-4 h-4" />
            <span>
              {downloading
                ? pathwayContent.summaryPage.generatingText
                : pathwayContent.summaryPage.downloadButtonText}
            </span>
          </Button>

          <Button
            onClick={handleCopyToClipboard}
            variant="ghost"
            size="sm"
            className="font-medium text-sm text-white bg-black/30 border border-white/20 backdrop-blur-sm hover:bg-black/40"
          >
            {copied ? (
              <CheckCircle className="w-4 h-4 text-brand-gold" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>
              {copied
                ? pathwayContent.summaryPage.copiedText
                : pathwayContent.summaryPage.copyButtonText}
            </span>
          </Button>
        </div>
      </div>

      {/* Support & Legal — mobile-only soft scrim behind footer text so
          text-white/80 stays readable on the mottled summit photo bottom
          band. md:hidden matches MobileJourneyLayout (<768px); desktop
          HomeClient also renders SummaryScreen and must not get this. */}
      <div
        className={`relative w-full flex flex-col items-center space-y-3 ${isMobile ? "pt-10" : "pt-8"}`}
      >
        <div
          aria-hidden="true"
          data-testid="summary-footer-scrim"
          className="pointer-events-none absolute -inset-x-6 -bottom-6 top-0 z-0 bg-gradient-to-t from-black/55 via-black/25 to-transparent md:hidden"
        />
        <div className="relative z-10 flex w-full flex-col items-center space-y-3">
          <BuyMeCoffeeLink className="inline-flex items-center gap-2 text-sm text-white/80 hover:text-white transition-colors [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]" />

          {/* Legal Links */}
          <div className="flex items-center justify-center gap-3 text-xs text-white/80 [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]">
            <Link
              href="/terms"
              className="hover:text-white transition-colors"
            >
              Terms
            </Link>
            <span>·</span>
            <Link
              href="/privacy"
              className="hover:text-white transition-colors"
            >
              Privacy
            </Link>
            <span>·</span>
            <Link
              href="/data-deletion"
              className="hover:text-white transition-colors"
            >
              Data Deletion
            </Link>
            <span>·</span>
            <button
              onClick={() => setContactOpen(true)}
              className="hover:text-white transition-colors [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]"
            >
              Contact
            </button>
          </div>

          {/* Creator Attribution */}
          <p className="text-xs text-white/80 [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]">
            The Mountain Pathway created by{" "}
            <a
              href="https://www.webdevbyrau.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors underline"
            >
              webdevbyrau
            </a>
          </p>
        </div>
      </div>

      {/* Save Journey Modal */}
      <SaveJourneyModal
        open={saveModalOpen}
        onOpenChange={setSaveModalOpen}
        onSave={handleSaveJourney}
        isLoading={saveLoading}
        isUpdate={isSaved}
        initialTitle={
          isSaved && savedJourneyTitle
            ? savedJourneyTitle
            : currentEntry.responses.respond || ""
        }
      />

      {/* Auth Modal for mobile save */}
      <AuthModal
        open={showAuthModal}
        onOpenChange={setShowAuthModal}
        session={session}
      />

      {/* Contact Form Modal */}
      <ContactFormModal open={contactOpen} onOpenChange={setContactOpen} />
    </motion.div>
  );
};
