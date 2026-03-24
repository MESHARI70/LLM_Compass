import React, { createContext, useContext, useState, ReactNode } from "react";
import { HardwareSpecs, AnalyzeResponse } from "@workspace/api-client-react";

interface CompassState {
  step: number;
  deviceType: "laptop" | "desktop" | null;
  hardware: HardwareSpecs | null;
  interests: string[];
  results: AnalyzeResponse | null;
  
  setStep: (step: number) => void;
  setDeviceType: (type: "laptop" | "desktop" | null) => void;
  setHardware: (hw: HardwareSpecs | null) => void;
  setInterests: (interests: string[]) => void;
  setResults: (res: AnalyzeResponse | null) => void;
  reset: () => void;
  canProceed: () => boolean;
}

const CompassContext = createContext<CompassState | undefined>(undefined);

export function CompassProvider({ children }: { children: ReactNode }) {
  const [step, setStep] = useState(1);
  const [deviceType, setDeviceType] = useState<"laptop" | "desktop" | null>(null);
  const [hardware, setHardware] = useState<HardwareSpecs | null>(null);
  const [interests, setInterests] = useState<string[]>([]);
  const [results, setResults] = useState<AnalyzeResponse | null>(null);

  const reset = () => {
    setStep(1);
    setDeviceType(null);
    setHardware(null);
    setInterests([]);
    setResults(null);
  };

  const canProceed = () => {
    switch (step) {
      case 1: return deviceType !== null;
      case 2: return hardware !== null;
      case 3: return hardware !== null;
      case 4: return interests.length > 0;
      default: return false;
    }
  };

  return (
    <CompassContext.Provider
      value={{
        step,
        deviceType,
        hardware,
        interests,
        results,
        setStep,
        setDeviceType,
        setHardware,
        setInterests,
        setResults,
        reset,
        canProceed
      }}
    >
      {children}
    </CompassContext.Provider>
  );
}

export function useCompass() {
  const context = useContext(CompassContext);
  if (context === undefined) {
    throw new Error("useCompass must be used within a CompassProvider");
  }
  return context;
}
