import React from "react";
import { useCompass } from "@/hooks/use-compass";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Progress } from "@/components/ui/Progress";
import { Terminal, Copy, ExternalLink, AlertTriangle, Zap, Flame } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { ModelRecommendation } from "@workspace/api-client-react";

export function Step5Results() {
  const { results, hardware } = useCompass();
  const { toast } = useToast();

  if (!results) return null;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Command copied!",
      description: "Paste it in your terminal to download and run the model.",
    });
  };

  const getPerfColor = (estimate: string) => {
    switch (estimate) {
      case "Fast":
        return "text-emerald-400 bg-emerald-400/10 border-emerald-400/20";
      case "Medium":
        return "text-amber-400 bg-amber-400/10 border-amber-400/20";
      case "Slow":
        return "text-rose-400 bg-rose-400/10 border-rose-400/20";
      default:
        return "text-muted-foreground";
    }
  };

  const fastModels = results.recommendations.filter((r) => r.tier === "fast" || r.tier === undefined);
  const powerfulModels = results.recommendations.filter((r) => r.tier === "powerful");

  const hasBothTiers = fastModels.length > 0 && powerfulModels.length > 0;
  const allModels = results.recommendations;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto w-full space-y-8"
    >
      <div className="space-y-2">
        <h2 className="text-2xl font-bold tracking-tight text-primary flex items-center gap-2">
          <SparklesIcon /> Analysis Complete
        </h2>
        <p className="text-muted-foreground font-mono text-sm p-3 rounded bg-muted/50 border">
          {results.hardware_summary}
        </p>
      </div>

      {hasBothTiers ? (
        <div className="space-y-10">
          <TierSection
            title="Fast Models"
            subtitle="Smaller, snappier models — ideal for everyday use"
            icon={<Zap className="h-5 w-5 text-emerald-400" />}
            accentClass="text-emerald-400"
            models={fastModels}
            hardware={hardware}
            getPerfColor={getPerfColor}
            copyToClipboard={copyToClipboard}
          />
          <TierSection
            title="Powerful Models"
            subtitle="Larger models for higher quality outputs — may run slower"
            icon={<Flame className="h-5 w-5 text-violet-400" />}
            accentClass="text-violet-400"
            models={powerfulModels}
            hardware={hardware}
            getPerfColor={getPerfColor}
            copyToClipboard={copyToClipboard}
          />
        </div>
      ) : (
        <div className="space-y-6">
          {allModels.map((model, idx) => (
            <ModelCard
              key={idx}
              model={model}
              isTopPick={idx === 0}
              hardware={hardware}
              getPerfColor={getPerfColor}
              copyToClipboard={copyToClipboard}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}

function TierSection({
  title,
  subtitle,
  icon,
  accentClass,
  models,
  hardware,
  getPerfColor,
  copyToClipboard,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  accentClass: string;
  models: ModelRecommendation[];
  hardware: ReturnType<typeof useCompass>["hardware"];
  getPerfColor: (e: string) => string;
  copyToClipboard: (text: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 pb-1 border-b border-border">
        {icon}
        <div>
          <h3 className={`text-lg font-bold ${accentClass}`}>{title}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </div>
      <div className="space-y-5">
        {models.map((model, idx) => (
          <ModelCard
            key={idx}
            model={model}
            isTopPick={idx === 0}
            hardware={hardware}
            getPerfColor={getPerfColor}
            copyToClipboard={copyToClipboard}
          />
        ))}
      </div>
    </div>
  );
}

function ModelCard({
  model,
  isTopPick,
  hardware,
  getPerfColor,
  copyToClipboard,
}: {
  model: ModelRecommendation;
  isTopPick: boolean;
  hardware: ReturnType<typeof useCompass>["hardware"];
  getPerfColor: (e: string) => string;
  copyToClipboard: (text: string) => void;
}) {
  return (
    <Card className="overflow-hidden border-border bg-card shadow-lg relative">
      {isTopPick && (
        <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-bl-lg">
          TOP PICK
        </div>
      )}

      <div className="p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex-1 space-y-4">
            <div>
              <h3 className="text-2xl font-bold text-foreground font-mono">{model.name}</h3>
              <div className="flex flex-wrap gap-2 mt-3">
                {model.key_strengths.map((strength) => (
                  <Badge key={strength} variant="secondary" className="font-mono text-xs">
                    {strength}
                  </Badge>
                ))}
              </div>
            </div>

            <p className="text-muted-foreground text-sm leading-relaxed">{model.explanation}</p>

            {model.hardware_warning && (
              <div className="flex items-start gap-2 text-amber-500 bg-amber-500/10 p-3 rounded-md border border-amber-500/20 text-sm">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <p>{model.hardware_warning}</p>
              </div>
            )}
          </div>

          <div className="w-full md:w-64 shrink-0 bg-muted/30 p-4 rounded-lg border border-border space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1 font-mono">
                <span className="text-muted-foreground">Match Score</span>
                <span className="text-primary font-bold">{model.score}%</span>
              </div>
              <Progress value={model.score} className="h-2" indicatorClassName="bg-primary" />
            </div>

            <div className="space-y-2 text-sm font-mono">
              <div className="flex justify-between">
                <span className="text-muted-foreground">RAM Req:</span>
                <span
                  className={
                    hardware && hardware.ram_gb >= model.requirements.ram_gb
                      ? "text-emerald-400"
                      : "text-rose-400"
                  }
                >
                  {model.requirements.ram_gb}GB
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">VRAM Req:</span>
                <span
                  className={
                    hardware && hardware.vram_gb >= model.requirements.vram_gb
                      ? "text-emerald-400"
                      : "text-rose-400"
                  }
                >
                  {model.requirements.vram_gb}GB
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-border">
                <span className="text-muted-foreground">Est. Speed:</span>
                <span
                  className={`px-2 py-0.5 rounded text-xs border ${getPerfColor(model.performance_estimate)}`}
                >
                  {model.performance_estimate}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div
            className="lg:col-span-2 relative group cursor-pointer"
            onClick={() => copyToClipboard(model.ollama_command)}
          >
            <div className="absolute inset-y-0 left-0 bg-primary/20 w-10 flex items-center justify-center rounded-l-md border-r border-border/50">
              <Terminal className="h-4 w-4 text-primary" />
            </div>
            <div className="bg-[#0d1117] border border-[#30363d] rounded-md py-3 pl-14 pr-12 font-mono text-sm text-[#79c0ff] overflow-x-auto whitespace-nowrap group-hover:border-primary/50 transition-colors">
              {model.ollama_command}
            </div>
            <div className="absolute inset-y-0 right-0 w-12 flex items-center justify-center text-muted-foreground group-hover:text-primary transition-colors">
              <Copy className="h-4 w-4" />
            </div>
          </div>

          <a
            href={model.huggingface_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-md px-4 py-3 font-medium transition-colors text-sm"
          >
            <ExternalLink className="h-4 w-4" />
            View on HuggingFace
          </a>
        </div>
      </div>
    </Card>
  );
}

function SparklesIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      <path d="M5 3v4" />
      <path d="M19 17v4" />
      <path d="M3 5h4" />
      <path d="M17 19h4" />
    </svg>
  );
}
