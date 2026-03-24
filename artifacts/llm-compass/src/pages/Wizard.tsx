import React from "react";
import { useCompass } from "@/hooks/use-compass";
import { useAnalyzeHardware } from "@workspace/api-client-react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Step1Device } from "@/components/wizard/Step1Device";
import { Step2Laptop } from "@/components/wizard/Step2Laptop";
import { Step2Desktop } from "@/components/wizard/Step2Desktop";
import { Step3Summary } from "@/components/wizard/Step3Summary";
import { Step4Interests } from "@/components/wizard/Step4Interests";
import { Step5Results } from "@/components/wizard/Step5Results";
import { Button } from "@/components/ui/Button";
import { ChevronRight, ChevronLeft, Play } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Wizard() {
  const { step, setStep, deviceType, canProceed, hardware, interests, setResults } = useCompass();
  const analyze = useAnalyzeHardware();
  const { toast } = useToast();

  const handleNext = async () => {
    if (step === 4) {
      if (!hardware) return;
      try {
        const response = await analyze.mutateAsync({
          data: { hardware, interests }
        });
        setResults(response);
        setStep(5);
      } catch {
        toast({
          title: "Analysis failed",
          description: "There was an error communicating with the recommendation engine.",
          variant: "destructive"
        });
      }
    } else {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  return (
    <div className="flex h-dvh w-full bg-background text-foreground overflow-hidden">
      <Sidebar />

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Scrollable content area — pb accounts for the fixed nav bar + safe area */}
        <div className="flex-1 overflow-y-auto overscroll-contain pb-nav">
          <div className="min-h-full flex flex-col justify-start lg:justify-center p-4 md:p-8 lg:p-12">
            {step === 1 && <Step1Device />}
            {step === 2 && deviceType === "laptop" && <Step2Laptop />}
            {step === 2 && deviceType === "desktop" && <Step2Desktop />}
            {step === 3 && <Step3Summary />}
            {step === 4 && <Step4Interests />}
            {step === 5 && <Step5Results />}
          </div>
        </div>

        {/* Fixed bottom navigation — always visible, respects iPhone safe area */}
        {step < 5 && (
          <div className="fixed-nav flex justify-between items-center">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={step === 1 || analyze.isPending}
              className="h-10 px-4 text-sm lg:h-12 lg:px-7 lg:text-base"
            >
              <ChevronLeft className="mr-1.5 h-4 w-4 lg:h-5 lg:w-5" /> Back
            </Button>

            <Button
              onClick={handleNext}
              disabled={!canProceed() || analyze.isPending}
              isLoading={analyze.isPending}
              className="h-10 px-5 text-sm min-w-[116px] lg:h-12 lg:px-8 lg:text-base lg:min-w-[152px]"
            >
              {step === 4 ? (
                <>
                  <Play className="mr-2 h-4 w-4 lg:h-5 lg:w-5" /> Run Analysis
                </>
              ) : (
                <>
                  Continue <ChevronRight className="ml-1.5 h-4 w-4 lg:h-5 lg:w-5" />
                </>
              )}
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
