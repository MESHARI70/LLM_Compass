import React, { useState, useEffect } from "react";
import { useCompass } from "@/hooks/use-compass";
import { useGetDesktopCpus, useGetDesktopGpus } from "@workspace/api-client-react";
import type { CpuEntry, GpuEntry } from "@workspace/api-client-react";
import { Input } from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";
import { motion } from "framer-motion";
import { Cpu, MonitorDot, CircuitBoard } from "lucide-react";
import { cn } from "@/lib/utils";

function getIntelTier(name: string): string {
  if (/Core\s*Ultra/i.test(name)) return "Core Ultra";
  if (/\bi9[-\s]/i.test(name)) return "i9";
  if (/\bi7[-\s]/i.test(name)) return "i7";
  if (/\bi5[-\s]/i.test(name)) return "i5";
  if (/\bi3[-\s]/i.test(name)) return "i3";
  if (/Xeon/i.test(name)) return "Xeon";
  if (/Pentium/i.test(name)) return "Pentium";
  if (/Celeron/i.test(name)) return "Celeron";
  return "Other";
}

function getAmdTier(name: string): string {
  if (/Threadripper/i.test(name)) return "Threadripper";
  if (/Ryzen\s*9/i.test(name)) return "Ryzen 9";
  if (/Ryzen\s*7/i.test(name)) return "Ryzen 7";
  if (/Ryzen\s*5/i.test(name)) return "Ryzen 5";
  if (/Ryzen\s*3/i.test(name)) return "Ryzen 3";
  if (/\bFX[-\s]/i.test(name)) return "FX";
  if (/EPYC/i.test(name)) return "EPYC";
  if (/Athlon/i.test(name)) return "Athlon";
  return "Other";
}

const INTEL_TIER_ORDER = ["Core Ultra", "i9", "i7", "i5", "i3", "Xeon", "Pentium", "Celeron", "Other"];
const AMD_TIER_ORDER = ["Threadripper", "EPYC", "Ryzen 9", "Ryzen 7", "Ryzen 5", "Ryzen 3", "FX", "Athlon", "Other"];

function groupCpus(cpus: CpuEntry[], brand: "intel" | "amd") {
  const getTier = brand === "intel" ? getIntelTier : getAmdTier;
  const tierOrder = brand === "intel" ? INTEL_TIER_ORDER : AMD_TIER_ORDER;

  const groups: Record<string, CpuEntry[]> = {};
  for (const cpu of cpus) {
    const tier = getTier(cpu.name);
    if (!groups[tier]) groups[tier] = [];
    groups[tier].push(cpu);
  }

  return tierOrder.filter((t) => groups[t]?.length).map((t) => ({ tier: t, cpus: groups[t] }));
}

export function Step2Desktop() {
  const { setHardware } = useCompass();

  const [cpuBrand, setCpuBrand] = useState<"amd" | "intel" | "">("");
  const [selectedCpu, setSelectedCpu] = useState<CpuEntry | null>(null);

  const [gpuBrand, setGpuBrand] = useState<"nvidia" | "amd" | "">("");
  const [selectedGpu, setSelectedGpu] = useState<GpuEntry | null>(null);

  const [ram, setRam] = useState<string>("32");

  const { data: cpus } = useGetDesktopCpus();
  const { data: gpus } = useGetDesktopGpus();

  useEffect(() => {
    if (selectedCpu && selectedGpu && ram && !isNaN(Number(ram))) {
      setHardware({
        device_type: "desktop",
        cpu: selectedCpu.name,
        cpu_brand: cpuBrand,
        gpu: selectedGpu.name,
        gpu_brand: gpuBrand,
        ram_gb: Number(ram),
        vram_gb: selectedGpu.vram_gb,
      });
    } else {
      setHardware(null);
    }
  }, [selectedCpu, selectedGpu, ram, cpuBrand, gpuBrand, setHardware]);

  const cpuGroups =
    cpuBrand && cpus ? groupCpus(cpus[cpuBrand as "amd" | "intel"], cpuBrand as "amd" | "intel") : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-3xl mx-auto w-full space-y-8"
    >
      <div className="space-y-2">
        <h2 className="text-2xl font-bold tracking-tight">Configure your rig</h2>
        <p className="text-muted-foreground">
          Enter your desktop components to evaluate local LLM compatibility.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-border shadow-sm">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-lg font-semibold mb-2">
              <Cpu className="h-5 w-5 text-primary" />
              Processor (CPU)
            </div>

            <div className="flex gap-2">
              <button
                className={cn(
                  "flex-1 py-2 rounded border font-mono text-sm transition-colors",
                  cpuBrand === "intel"
                    ? "bg-primary/10 border-primary text-primary"
                    : "border-border hover:bg-muted"
                )}
                onClick={() => {
                  setCpuBrand("intel");
                  setSelectedCpu(null);
                }}
              >
                Intel
              </button>
              <button
                className={cn(
                  "flex-1 py-2 rounded border font-mono text-sm transition-colors",
                  cpuBrand === "amd"
                    ? "bg-primary/10 border-primary text-primary"
                    : "border-border hover:bg-muted"
                )}
                onClick={() => {
                  setCpuBrand("amd");
                  setSelectedCpu(null);
                }}
              >
                AMD
              </button>
            </div>

            {cpuBrand && cpus && cpuGroups.length > 0 && (
              <select
                className="w-full h-10 rounded-md border border-border bg-input px-3 text-sm font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                value={selectedCpu?.id ?? ""}
                onChange={(e) => {
                  const list = cpus[cpuBrand as "amd" | "intel"];
                  setSelectedCpu(list.find((c) => c.id === e.target.value) ?? null);
                }}
              >
                <option value="" disabled>
                  Select Model...
                </option>
                {cpuGroups.map(({ tier, cpus: groupCpuList }) => (
                  <optgroup key={tier} label={`── ${tier} ──`}>
                    {groupCpuList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.cores} cores)
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            )}
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-lg font-semibold mb-2">
              <MonitorDot className="h-5 w-5 text-primary" />
              Graphics (GPU)
            </div>

            <div className="flex gap-2">
              <button
                className={cn(
                  "flex-1 py-2 rounded border font-mono text-sm transition-colors",
                  gpuBrand === "nvidia"
                    ? "bg-primary/10 border-primary text-primary"
                    : "border-border hover:bg-muted"
                )}
                onClick={() => {
                  setGpuBrand("nvidia");
                  setSelectedGpu(null);
                }}
              >
                NVIDIA
              </button>
              <button
                className={cn(
                  "flex-1 py-2 rounded border font-mono text-sm transition-colors",
                  gpuBrand === "amd"
                    ? "bg-primary/10 border-primary text-primary"
                    : "border-border hover:bg-muted"
                )}
                onClick={() => {
                  setGpuBrand("amd");
                  setSelectedGpu(null);
                }}
              >
                AMD
              </button>
            </div>

            {gpuBrand && gpus && (
              <select
                className="w-full h-10 rounded-md border border-border bg-input px-3 text-sm font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                value={selectedGpu?.id ?? ""}
                onChange={(e) => {
                  const list = gpus[gpuBrand as "nvidia" | "amd"];
                  setSelectedGpu(list.find((g) => g.id === e.target.value) ?? null);
                }}
              >
                <option value="" disabled>
                  Select Model...
                </option>
                {gpus[gpuBrand as "nvidia" | "amd"].map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.vram_gb}GB VRAM)
                  </option>
                ))}
              </select>
            )}
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm md:col-span-2">
          <CardContent className="p-6 flex items-center justify-between gap-6">
            <div className="flex items-center gap-2 text-lg font-semibold">
              <CircuitBoard className="h-5 w-5 text-primary" />
              System RAM
            </div>

            <div className="flex items-center gap-3">
              <Input
                type="number"
                min="8"
                max="256"
                value={ram}
                onChange={(e) => setRam(e.target.value)}
                className="w-24 font-mono text-right"
              />
              <span className="font-mono text-muted-foreground">GB</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
