import { motion } from "motion/react";

import { cn } from "@/lib/utils";

export function XpBar({ progress, className, thick }: { progress: number; className?: string; thick?: boolean }) {
  return (
    <div className={cn("relative w-full overflow-hidden rounded-full bg-muted", thick ? "h-3" : "h-1.5", className)}>
      <motion.div
        className="bg-xp shimmer-sweep absolute inset-y-0 left-0 rounded-full shadow-glow"
        initial={false}
        animate={{ width: `${Math.max(2, progress * 100)}%` }}
        transition={{ type: "spring", stiffness: 90, damping: 18 }}
      />
    </div>
  );
}
