import React from "react";
import { useCompass } from "@/hooks/use-compass";
import { motion } from "framer-motion";
import { Terminal } from "lucide-react";
import { Card } from "@/components/ui/Card";

export function Step3Summary() {
  const { hardware } = useCompass();

  if (!hardware) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }} 
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-2xl mx-auto w-full space-y-6"
    >
      <div className="space-y-2 text-center">
        <h2 className="text-2xl font-bold tracking-tight">Hardware Profile Confirmed</h2>
        <p className="text-muted-foreground">
          Here is the system we will target for LLM inference.
        </p>
      </div>

      <Card className="bg-[#0d1117] border-[#30363d] overflow-hidden shadow-2xl font-mono">
        <div className="bg-[#161b22] px-4 py-2 border-b border-[#30363d] flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
            <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
          </div>
          <div className="flex-1 text-center text-xs text-[#8b949e] flex items-center justify-center gap-2">
            <Terminal className="w-3 h-3" /> system_info.sh
          </div>
        </div>
        <div className="p-6 text-sm text-[#c9d1d9] space-y-4">
          <div className="flex">
            <span className="text-[#ff7b72] w-24">OS</span>
            <span className="text-[#79c0ff]">{'>'}{hardware.device_type === 'laptop' ? ' Portable Workstation' : ' Desktop Rig'}</span>
          </div>
          <div className="flex">
            <span className="text-[#ff7b72] w-24">CPU</span>
            <span className="text-[#a5d6ff]">"{hardware.cpu}"</span>
          </div>
          <div className="flex">
            <span className="text-[#ff7b72] w-24">GPU</span>
            <span className="text-[#a5d6ff]">"{hardware.gpu}"</span>
          </div>
          <div className="flex">
            <span className="text-[#ff7b72] w-24">Memory</span>
            <span className="text-[#79c0ff]">{hardware.ram_gb} GB</span>
          </div>
          <div className="flex">
            <span className="text-[#ff7b72] w-24">VRAM</span>
            <span className="text-[#79c0ff]">{hardware.vram_gb} GB</span>
          </div>
          
          <div className="pt-4 border-t border-[#30363d]/50 flex items-center text-[#8b949e]">
            <span className="text-[#7ee787] mr-2">✓</span> Specs captured successfully. Ready to proceed.
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
