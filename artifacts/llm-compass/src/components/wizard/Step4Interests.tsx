import React from "react";
import { useCompass } from "@/hooks/use-compass";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { Code, MessageSquare, Languages, Globe, Type, GraduationCap, FileText, Zap, Target } from "lucide-react";

const INTERESTS: { id: string; label: string; icon: React.ElementType; desc: string }[] = [
  { id: "coding", label: "Coding", icon: Code, desc: "Code generation and review" },
  { id: "chat", label: "Chat", icon: MessageSquare, desc: "General purpose conversation" },
  { id: "translation", label: "Translation", icon: Languages, desc: "Multi-language translation" },
  { id: "arabic", label: "Arabic", icon: Globe, desc: "Strong Arabic language support" },
  { id: "english", label: "English", icon: Type, desc: "Native English fluency" },
  { id: "education", label: "Education", icon: GraduationCap, desc: "Learning and explaining concepts" },
  { id: "file_analysis", label: "File Analysis", icon: FileText, desc: "Processing PDFs and long documents" },
  { id: "speed", label: "Speed Priority", icon: Zap, desc: "Fast token generation is critical" },
  { id: "accuracy", label: "Accuracy Priority", icon: Target, desc: "Deep reasoning over speed" },
];

export function Step4Interests() {
  const { interests, setInterests } = useCompass();

  const toggleInterest = (id: string) => {
    if (interests.includes(id)) {
      setInterests(interests.filter((i) => i !== id));
    } else {
      setInterests([...interests, id]);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto w-full space-y-6"
    >
      <div className="space-y-2">
        <h2 className="text-2xl font-bold tracking-tight">What will you build?</h2>
        <p className="text-muted-foreground">
          Select the primary use cases and priorities for your local LLM.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {INTERESTS.map((item) => {
          const isSelected = interests.includes(item.id);
          const Icon = item.icon;
          
          return (
            <Card
              key={item.id}
              onClick={() => toggleInterest(item.id)}
              className={cn(
                "cursor-pointer transition-all duration-200 overflow-hidden group",
                isSelected 
                  ? "border-primary bg-primary/5 ring-1 ring-primary/50" 
                  : "hover:border-border hover:bg-muted/50"
              )}
            >
              <div className="p-5 flex items-start gap-4">
                <div className={cn(
                  "p-2 rounded-md transition-colors",
                  isSelected ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground group-hover:text-foreground"
                )}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h4 className={cn(
                    "font-medium mb-1 transition-colors",
                    isSelected ? "text-primary" : "text-foreground"
                  )}>
                    {item.label}
                  </h4>
                  <p className="text-xs text-muted-foreground leading-snug">
                    {item.desc}
                  </p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </motion.div>
  );
}
