import React, { useState } from "react";
import { useCompass } from "@/hooks/use-compass";
import { useSearchLaptops, getSearchLaptopsQueryKey } from "@workspace/api-client-react";
import { useGetLaptopCpus, useGetLaptopGpus } from "@workspace/api-client-react";
import type { Laptop, CpuEntry, GpuEntry } from "@workspace/api-client-react";
import { useDebounce } from "use-debounce";
import { Search, Loader2, Check, Laptop as LaptopIcon, PenLine, X, CircuitBoard } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const RAM_OPTIONS = [4, 8, 16, 32, 64];

export function Step2Laptop() {
  const { hardware, setHardware } = useCompass();
  const [query, setQuery] = useState("");
  const [debouncedQuery] = useDebounce(query, 300);
  const [showManual, setShowManual] = useState(false);

  const [manualCpuBrand, setManualCpuBrand] = useState<"intel" | "amd" | "">("");
  const [manualCpu, setManualCpu] = useState<CpuEntry | null>(null);
  const [manualGpuBrand, setManualGpuBrand] = useState<"nvidia" | "amd" | "none" | "">("");
  const [manualGpu, setManualGpu] = useState<GpuEntry | null>(null);
  const [manualRam, setManualRam] = useState<number>(16);

  const enabled = debouncedQuery.length > 1 && !showManual;
  const { data: laptops, isLoading } = useSearchLaptops(
    { q: debouncedQuery },
    { query: { queryKey: getSearchLaptopsQueryKey({ q: debouncedQuery }), enabled } }
  );

  const { data: laptopCpus } = useGetLaptopCpus();
  const { data: laptopGpus } = useGetLaptopGpus();

  const handleSelect = (laptop: Laptop) => {
    setHardware({
      device_type: "laptop",
      cpu: laptop.cpu,
      cpu_brand: laptop.cpu_brand,
      gpu: laptop.gpu,
      gpu_brand: laptop.gpu_brand,
      ram_gb: laptop.ram_gb,
      vram_gb: laptop.vram_gb,
    });
  };

  const handleManualApply = () => {
    if (!manualCpu) return;
    const isNoneGpu = manualGpuBrand === "none";
    setHardware({
      device_type: "laptop",
      cpu: manualCpu.name,
      cpu_brand: manualCpuBrand as string,
      gpu: isNoneGpu ? "Integrated Graphics" : (manualGpu?.name ?? ""),
      gpu_brand: isNoneGpu ? manualCpuBrand as string : (manualGpuBrand as string),
      ram_gb: manualRam,
      vram_gb: isNoneGpu ? 0 : (manualGpu?.vram_gb ?? 0),
    });
  };

  const manualReady =
    manualCpu !== null &&
    manualGpuBrand !== "" &&
    (manualGpuBrand === "none" || manualGpu !== null);

  const laptopCpuList =
    manualCpuBrand && laptopCpus ? laptopCpus[manualCpuBrand as "intel" | "amd"] : [];
  const laptopGpuList =
    manualGpuBrand && manualGpuBrand !== "none" && laptopGpus
      ? laptopGpus[manualGpuBrand as "nvidia" | "amd"]
      : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto w-full space-y-6"
    >
      <div className="space-y-2">
        <h2 className="text-2xl font-bold tracking-tight">Find your laptop</h2>
        <p className="text-muted-foreground">
          Search for your laptop model to automatically populate hardware specifications.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {!showManual ? (
          <motion.div key="search" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                {isLoading ? (
                  <Loader2 className="h-5 w-5 text-muted-foreground animate-spin" />
                ) : (
                  <Search className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
              <Input
                type="text"
                placeholder="e.g. MacBook Pro M3, XPS 15..."
                className="pl-10 h-12 text-lg font-mono bg-card"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
              />
            </div>

            {debouncedQuery.length > 1 && (
              <Card className="overflow-hidden border-border bg-card shadow-lg">
                {laptops && laptops.length > 0 ? (
                  <div className="divide-y divide-border max-h-[400px] overflow-y-auto">
                    {laptops.map((laptop) => {
                      const isSelected =
                        hardware?.cpu === laptop.cpu && hardware?.ram_gb === laptop.ram_gb;
                      return (
                        <div
                          key={laptop.id}
                          onClick={() => handleSelect(laptop)}
                          className="p-4 flex items-center justify-between cursor-pointer hover:bg-muted transition-colors group"
                        >
                          <div className="flex items-center gap-4">
                            <div className="h-10 w-10 rounded bg-background border flex items-center justify-center group-hover:border-primary/50 transition-colors">
                              <LaptopIcon className="h-5 w-5 text-muted-foreground group-hover:text-primary" />
                            </div>
                            <div>
                              <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                                {laptop.name}
                              </h4>
                              <div className="text-xs text-muted-foreground mt-1 font-mono flex items-center gap-2">
                                <span>{laptop.cpu}</span>
                                <span>•</span>
                                <span>{laptop.ram_gb}GB RAM</span>
                                {laptop.vram_gb > 0 && (
                                  <>
                                    <span>•</span>
                                    <span>{laptop.vram_gb}GB VRAM</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                          {isSelected && (
                            <div className="text-primary bg-primary/10 p-1.5 rounded-full">
                              <Check className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : !isLoading ? (
                  <div className="p-8 text-center text-muted-foreground">
                    <p>No laptops found matching &ldquo;{debouncedQuery}&rdquo;</p>
                    <p className="text-sm mt-2">Try being less specific (e.g. &ldquo;MacBook&rdquo;, &ldquo;ThinkPad&rdquo;)</p>
                  </div>
                ) : null}
              </Card>
            )}

            <div className="text-center pt-2">
              <button
                onClick={() => {
                  setShowManual(true);
                  setHardware(null);
                }}
                className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors border border-dashed border-border hover:border-primary/50 px-4 py-2 rounded-lg"
              >
                <PenLine className="h-4 w-4" />
                My laptop isn&apos;t listed — enter specs manually
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="manual" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground font-medium">Enter your laptop specs manually</p>
              <button
                onClick={() => {
                  setShowManual(false);
                  setManualCpu(null);
                  setManualCpuBrand("");
                  setManualGpu(null);
                  setManualGpuBrand("");
                  setHardware(null);
                }}
                className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1 transition-colors"
              >
                <X className="h-3 w-3" /> Back to search
              </button>
            </div>

            <Card className="border-border bg-card shadow-sm">
              <CardContent className="p-5 space-y-5">
                <div className="space-y-3">
                  <label className="text-sm font-semibold font-mono flex items-center gap-2 text-foreground">
                    Processor (CPU)
                  </label>
                  <div className="flex gap-2">
                    {(["intel", "amd"] as const).map((brand) => (
                      <button
                        key={brand}
                        className={cn(
                          "flex-1 py-2 rounded border font-mono text-sm transition-colors capitalize",
                          manualCpuBrand === brand
                            ? "bg-primary/10 border-primary text-primary"
                            : "border-border hover:bg-muted"
                        )}
                        onClick={() => {
                          setManualCpuBrand(brand);
                          setManualCpu(null);
                        }}
                      >
                        {brand === "intel" ? "Intel" : "AMD"}
                      </button>
                    ))}
                  </div>
                  {manualCpuBrand && laptopCpus && (
                    <select
                      className="w-full h-10 rounded-md border border-border bg-input px-3 text-sm font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                      value={manualCpu?.id ?? ""}
                      onChange={(e) =>
                        setManualCpu(laptopCpuList.find((c) => c.id === e.target.value) ?? null)
                      }
                    >
                      <option value="" disabled>
                        Select CPU...
                      </option>
                      {laptopCpuList.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-semibold font-mono text-foreground">
                    Graphics (GPU)
                  </label>
                  <div className="flex gap-2 flex-wrap">
                    {(["nvidia", "amd", "none"] as const).map((brand) => (
                      <button
                        key={brand}
                        className={cn(
                          "flex-1 py-2 rounded border font-mono text-sm transition-colors min-w-[80px]",
                          manualGpuBrand === brand
                            ? "bg-primary/10 border-primary text-primary"
                            : "border-border hover:bg-muted"
                        )}
                        onClick={() => {
                          setManualGpuBrand(brand);
                          setManualGpu(null);
                        }}
                      >
                        {brand === "none" ? "No GPU" : brand === "nvidia" ? "NVIDIA" : "AMD"}
                      </button>
                    ))}
                  </div>
                  {manualGpuBrand && manualGpuBrand !== "none" && laptopGpus && (
                    <select
                      className="w-full h-10 rounded-md border border-border bg-input px-3 text-sm font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                      value={manualGpu?.id ?? ""}
                      onChange={(e) =>
                        setManualGpu(laptopGpuList.find((g) => g.id === e.target.value) ?? null)
                      }
                    >
                      <option value="" disabled>
                        Select GPU...
                      </option>
                      {laptopGpuList.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({g.vram_gb}GB VRAM)
                        </option>
                      ))}
                    </select>
                  )}
                  {manualGpuBrand === "none" && (
                    <p className="text-xs text-amber-500 font-mono bg-amber-500/10 px-3 py-2 rounded border border-amber-500/20">
                      CPU-only inference — models will run slower without a discrete GPU.
                    </p>
                  )}
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-semibold font-mono flex items-center gap-2 text-foreground">
                    <CircuitBoard className="h-4 w-4 text-primary" />
                    System RAM
                  </label>
                  <div className="flex gap-2 flex-wrap">
                    {RAM_OPTIONS.map((gb) => (
                      <button
                        key={gb}
                        className={cn(
                          "px-4 py-2 rounded border font-mono text-sm transition-colors",
                          manualRam === gb
                            ? "bg-primary/10 border-primary text-primary"
                            : "border-border hover:bg-muted"
                        )}
                        onClick={() => setManualRam(gb)}
                      >
                        {gb}GB
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  disabled={!manualReady}
                  onClick={handleManualApply}
                  className={cn(
                    "w-full py-2.5 rounded-md font-semibold font-mono text-sm transition-colors",
                    manualReady
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "bg-muted text-muted-foreground cursor-not-allowed"
                  )}
                >
                  {manualReady ? "Use These Specs" : "Complete all fields above"}
                </button>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
