import React from "react";
import { useCompass } from "@/hooks/use-compass";
import { cn } from "@/lib/utils";
import { Compass, Monitor, Cpu, CheckSquare, Sparkles, Server } from "lucide-react";
import { motion } from "framer-motion";

const STEPS = [
  { id: 1, title: "Device Type", icon: Monitor },
  { id: 2, title: "Hardware Specs", icon: Cpu },
  { id: 3, title: "Summary", icon: Server },
  { id: 4, title: "Use Cases", icon: CheckSquare },
  { id: 5, title: "Recommendations", icon: Sparkles },
];

export function Sidebar() {
  const { step } = useCompass();

  return (
    <div className="w-64 border-r border-border bg-sidebar h-full flex flex-col hidden md:flex shrink-0">
      <div className="p-6 flex items-center gap-3 border-b border-border">
        <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center text-primary">
          <Compass className="h-5 w-5" />
        </div>
        <span className="font-mono font-bold tracking-tight text-foreground text-lg">
          LLM_Compass
        </span>
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        <div className="space-y-2">
          {STEPS.map((s, idx) => {
            const isActive = s.id === step;
            const isPast = s.id < step;
            const isFuture = s.id > step;
            
            const Icon = s.icon;

            return (
              <div
                key={s.id}
                className={cn(
                  "relative flex items-center gap-3 px-3 py-3 rounded-md transition-colors",
                  isActive ? "bg-muted text-foreground" : "text-muted-foreground",
                  isPast && "text-foreground",
                  isFuture && "opacity-50"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="active-step"
                    className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r-full"
                    initial={false}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                
                <div className={cn(
                  "flex items-center justify-center w-6 h-6 rounded-full border text-xs font-mono",
                  isActive ? "border-primary text-primary" : "border-border",
                  isPast ? "bg-primary/10 border-primary/30 text-primary" : ""
                )}>
                  {isPast ? "✓" : s.id}
                </div>
                
                <div className="flex items-center gap-2 font-medium text-sm">
                  <Icon className="h-4 w-4" />
                  {s.title}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      <div className="p-4 border-t border-border text-xs text-muted-foreground font-mono">
        v0.1.0-alpha
      </div>
    </div>
  );
}
