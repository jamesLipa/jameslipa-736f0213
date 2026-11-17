import type { Plan } from "@/lib/game/data";
import { cn } from "@/lib/utils";

export const TONE_CLASS: Record<Plan["tone"], string> = {
  mint: "bg-xp text-primary-foreground",
  teal: "bg-teal text-primary-foreground",
  gold: "bg-gold-gradient text-gold-foreground",
  green: "bg-primary text-primary-foreground",
  black: "bg-background text-gold ring-1 ring-gold/60",
};

export function PlanBadge({ tone, number, className }: { tone: Plan["tone"]; number: number; className?: string }) {
  return (
    <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl font-mono text-sm font-extrabold", TONE_CLASS[tone], className)}>
      {String(number).padStart(2, "0")}
    </span>
  );
}
