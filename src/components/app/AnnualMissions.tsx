import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Check, ChevronRight, Lock, Map, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { XpBar } from "@/components/app/XpBar";
import { ANNUAL_MISSION_COUNT, ANNUAL_MISSION_XP, annualMission, getCategory, type MicroTask } from "@/lib/game/data";
import { annualCategoryProgress, hasRegistration, isAnnualMissionUnlocked } from "@/lib/game/engine";
import { game, useGame } from "@/lib/game/store";
import { cn } from "@/lib/utils";

export function AnnualMissions({ slug, onOpen }: { slug: string; onOpen: (task: MicroTask) => void }) {
  const s = useGame();
  const category = getCategory(slug)!;
  const { done } = annualCategoryProgress(s, slug);
  const current = Math.min(done + 1, ANNUAL_MISSION_COUNT);
  const [selected, setSelected] = useState(current);
  const registered = hasRegistration(s);
  const mission = annualMission(slug, selected)!;
  const isDone = Boolean(s.completed[mission.id]);
  const unlocked = isAnnualMissionUnlocked(s, mission.id);

  useEffect(() => setSelected(current), [current]);

  return (
    <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="glass relative mt-8 overflow-hidden rounded-[2rem] p-5 sm:p-6">
      <div className="grid-bg absolute inset-0 opacity-20" />
      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="hud-label flex items-center gap-2 text-gold"><Map className="size-4" /> Reto 365 · {category.name}</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold">Un año creando.</h2>
          </div>
          <span className="rounded-full bg-gold/10 px-3 py-1 font-mono text-xs font-bold text-gold">{done}/365</span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Una misión nueva a la vez. Completa las 365 de cada categoría y suma {ANNUAL_MISSION_XP} XP en cada paso.</p>
        <XpBar progress={done / ANNUAL_MISSION_COUNT} thick className="mt-4" />

        {!registered ? (
          <div className="mt-5 rounded-3xl border border-gold/30 bg-background/50 p-5 text-center">
            <Lock className="mx-auto size-6 text-gold" />
            <p className="mt-2 font-display text-xl font-bold">Tu recorrido 365 te espera</p>
            <p className="mt-1 text-sm text-muted-foreground">Completa el registro de tu plan para desbloquear las misiones de este recorrido.</p>
            <Link to="/planes" onClick={() => game.tap()} className="bg-gold-gradient mt-4 inline-flex rounded-full px-6 py-3 font-mono text-xs font-bold tracking-widest text-gold-foreground">VER PLANES →</Link>
          </div>
        ) : (
          <div className="mt-5">
            <label className="hud-label text-muted-foreground" htmlFor={`annual-day-${slug}`}>Explora el recorrido</label>
            <select
              id={`annual-day-${slug}`}
              value={selected}
              onChange={(e) => setSelected(Number(e.target.value))}
              className="mt-2 h-12 w-full rounded-2xl border border-input bg-surface-2/70 px-4 text-sm font-semibold outline-none focus:border-primary"
            >
              {Array.from({ length: ANNUAL_MISSION_COUNT }, (_, i) => i + 1).map((day) => (
                <option key={day} value={day}>Misión {String(day).padStart(3, "0")}{s.completed[`${slug}:365:${day}`] ? " · Completada" : day > current ? " · Bloqueada" : ""}</option>
              ))}
            </select>
            <button
              onClick={() => {
                game.tap();
                if (isDone || unlocked) onOpen(mission);
              }}
              disabled={!isDone && !unlocked}
              className={cn("mt-3 flex w-full items-center gap-4 rounded-3xl border p-4 text-left transition-all", isDone ? "border-gold/30 bg-gold/5" : unlocked ? "border-primary/40 bg-primary/5 shadow-glow" : "border-border opacity-50")}
            >
              <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", isDone ? "bg-gold-gradient text-gold-foreground" : unlocked ? "bg-cta text-primary-foreground" : "bg-muted")}>
                {isDone ? <Check className="size-5" /> : unlocked ? <Sparkles className="size-5" /> : <Lock className="size-5" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display font-bold">{mission.title}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{mission.minutes} min · +{mission.xp} XP</span>
              </span>
              <ChevronRight className="size-5 text-muted-foreground" />
            </button>
          </div>
        )}
      </div>
    </motion.section>
  );
}
