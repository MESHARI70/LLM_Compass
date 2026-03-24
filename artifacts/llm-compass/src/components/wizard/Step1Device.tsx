import React from "react";
import { useCompass } from "@/hooks/use-compass";
import { Laptop, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

const cards = [
  {
    key: "laptop" as const,
    label: "Laptop",
    Icon: Laptop,
    desc: "MacBooks, Windows laptops, or mobile workstations.",
  },
  {
    key: "desktop" as const,
    label: "Desktop PC",
    Icon: Monitor,
    desc: "Custom builds, towers, or dedicated AI workstations.",
  },
];

export function Step1Device() {
  const { deviceType, setDeviceType } = useCompass();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="w-full max-w-3xl mx-auto lg:max-w-4xl space-y-5 md:space-y-8 lg:space-y-12"
    >
      <div className="space-y-1.5 lg:space-y-3 lg:text-center">
        <h2 className="text-xl md:text-2xl lg:text-3xl font-bold tracking-tight">
          Select your device type
        </h2>
        <p className="text-sm md:text-base text-muted-foreground">
          LLM capabilities depend heavily on your hardware architecture. Let&apos;s start with your form factor.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:gap-6 lg:gap-8">
        {cards.map(({ key, label, Icon, desc }) => {
          const isActive = deviceType === key;
          return (
            <motion.div
              key={key}
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
              onClick={() => setDeviceType(key)}
              className={cn(
                "relative cursor-pointer rounded-xl border transition-all duration-200 overflow-hidden group",
                "bg-card",
                isActive
                  ? "border-primary ring-1 ring-primary shadow-[0_0_24px_2px_rgba(var(--primary-raw,99_102_241)/0.12)]"
                  : "border-border hover:border-primary/40"
              )}
            >
              {isActive && (
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/3 pointer-events-none" />
              )}

              <div className="absolute top-3 right-3 h-2 w-2 rounded-full transition-all duration-300 hidden lg:block"
                style={{
                  background: isActive ? "rgb(var(--primary-raw, 99 102 241))" : "transparent",
                  boxShadow: isActive ? "0 0 8px 2px rgba(99,102,241,0.5)" : "none",
                }}
              />

              <div className="p-5 md:p-8 lg:p-12 flex flex-col items-center justify-center text-center space-y-3 md:space-y-4 lg:space-y-6 lg:min-h-[240px]">
                <div
                  className={cn(
                    "p-3 md:p-4 lg:p-5 rounded-2xl transition-all duration-200",
                    isActive
                      ? "bg-primary/20 text-primary"
                      : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary/80"
                  )}
                >
                  <Icon className="h-7 w-7 md:h-10 md:w-10 lg:h-12 lg:w-12 transition-transform duration-200 group-hover:scale-105" />
                </div>

                <div className="space-y-1 lg:space-y-2">
                  <h3 className={cn(
                    "text-base md:text-xl lg:text-2xl font-semibold transition-colors",
                    isActive ? "text-primary" : "text-foreground"
                  )}>
                    {label}
                  </h3>
                  <p className="text-xs md:text-sm text-muted-foreground leading-relaxed hidden sm:block">
                    {desc}
                  </p>
                </div>
              </div>

              <div className={cn(
                "absolute bottom-0 left-0 right-0 h-0.5 transition-all duration-300",
                isActive ? "bg-primary opacity-100" : "opacity-0"
              )} />
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
