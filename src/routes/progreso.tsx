import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Cloud, Flame, Lock, RotateCcw } from "lucide-react";

import { ShareButton, focusCategorySlug } from "@/components/app/ShareProgress";
import { XpBar } from "@/components/app/XpBar";
import { accountName, useAccount } from "@/lib/account/sync";
import { ACHIEVEMENTS, CATEGORIES, LEVELS, getPlan } from "@/lib/game/data";
import { dayKey, displayStreak, formatMXN, getLevelInfo } from "@/lib/game/engine";
import { game, useGame, useGameHydrated } from "@/lib/game/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/progreso")({
  head: () => ({
    meta: [
      { title: "Mi progreso: nivel, XP y logros | James Lipa Global Community" },
      { name: "description", content: "Revisa tu nivel, XP, racha diaria y logros desbloqueados en la comunidad." },
      { property: "og:title", content: "Mi progreso | James Lipa Global Community" },
      { property: "og:description", content: "Nivel, XP, rachas y logros." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProgressPage,
});

const WEEK = ["D", "L", "M", "M", "J", "V", "S"];

function ProgressPage() {
  const s = useGame();
  const hydrated = useGameHydrated();
  const info = getLevelInfo(s.xp);
  const now = new Date();
  const streak = hydrated ? displayStreak(s, dayKey(now)) : 0;
  const activeDays = new Set(Object.values(s.completed));
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (6 - i));
    return { key: dayKey(d), label: WEEK[d.getDay()], today: i === 6 };
  });
  const tasksDone = CATEGORIES.flatMap((c) => c.tasks).filter((t) => s.completed[t.id]).length;
  const aiDone = s.aiTasks.filter((t) => s.completed[t.id]).length;
  const totalTasks = CATEGORIES.length * 4;
  const { session, ready, profile } = useAccount();

  return (
    <div className="mx-auto max-w-4xl px-4 pt-8">
      <div className="flex items-center justify-between gap-3">
        <p className="hud-label text-primary">Your progress</p>
        <ShareButton slug={hydrated ? focusCategorySlug(s) : null} label="Compartir" />
      </div>
      <h1 className="mt-2 text-5xl font-extrabold">Mi progreso.</h1>

      {ready && (
        <Link
          to="/cuenta"
          onClick={() => game.tap()}
          className={cn("mt-4 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm", session ? "bg-primary/10 text-primary" : "border border-gold/40 bg-surface-2/60")}
        >
          <Cloud className={cn("size-5 shrink-0", session ? "text-primary" : "text-gold")} />
          {session ? (
            <span className="font-semibold">Guardado en la cuenta de {accountName(session, profile)}</span>
          ) : (
            <span>
              <span className="block font-semibold text-foreground">Tu progreso solo vive en este equipo</span>
              <span className="text-muted-foreground">Crea tu cuenta con correo, Google o Apple para no perderlo →</span>
            </span>
          )}
        </Link>
      )}

      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass relative mt-6 overflow-hidden rounded-[2rem] p-6">
        <div className="grid-bg absolute inset-0 opacity-40" />
        <div className="relative flex items-center gap-5">
          <div className="relative grid size-24 shrink-0 place-items-center">
            <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
              <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="6" className="text-muted" />
              <motion.circle
                cx="50"
                cy="50"
                r="44"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
                className="text-primary"
                strokeDasharray={276.5}
                initial={{ strokeDashoffset: 276.5 }}
                animate={{ strokeDashoffset: 276.5 * (1 - info.progress) }}
                transition={{ duration: 1.2, ease: "easeOut" }}
              />
            </svg>
            <span className="font-display text-3xl font-extrabold">{String(info.current.level).padStart(2, "0")}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="hud-label text-muted-foreground">Nivel actual</p>
            <p className="font-display text-3xl font-extrabold text-gradient-mint">{info.current.name}</p>
            <p className="mt-1 font-mono text-sm">
              {s.xp} XP {info.next && <span className="text-muted-foreground">/ {info.next.minXp}</span>}
            </p>
          </div>
        </div>
        <XpBar progress={info.progress} thick className="relative mt-5" />
        <div className="relative mt-5 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
          {[
            [String(streak).padStart(2, "0"), "Racha"],
            [String(s.bestStreak).padStart(2, "0"), "Mejor racha"],
            [`${tasksDone}/${totalTasks}`, "Micro tareas"],
            [String(aiDone).padStart(2, "0"), "Personalizadas"],
          ].map(([v, l]) => (
            <div key={l} className="rounded-2xl bg-background/50 p-3">
              <p className="font-display text-2xl font-extrabold">{v}</p>
              <p className="hud-label text-muted-foreground">{l}</p>
            </div>
          ))}
        </div>
      </motion.section>

      <section className="glass mt-4 rounded-[2rem] p-6">
        <div className="flex items-center gap-2">
          <Flame className="size-5 text-gold" />
          <h2 className="text-2xl font-extrabold">Tu semana</h2>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Completa al menos una micro tarea al día para mantener tu racha y ganar XP extra.</p>
        <div className="mt-5 grid grid-cols-7 gap-2">
          {days.map((d, i) => {
            const on = activeDays.has(d.key);
            return (
              <motion.div key={d.key} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.05, type: "spring" }} className="flex flex-col items-center gap-2">
                <span
                  className={cn(
                    "grid aspect-square w-full place-items-center rounded-2xl text-lg",
                    on ? "bg-gold-gradient shadow-gold" : "bg-muted",
                    d.today && !on && "ring-1 ring-primary/60",
                  )}
                >
                  {on ? "🔥" : ""}
                </span>
                <span className={cn("hud-label", d.today ? "text-primary" : "text-muted-foreground")}>{d.label}</span>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-3xl font-extrabold">Niveles</h2>
        <div className="no-scrollbar -mx-4 mt-4 flex gap-3 overflow-x-auto px-4 pb-2">
          {LEVELS.map((l) => {
            const reached = s.xp >= l.minXp;
            const current = l.level === info.current.level;
            return (
              <div key={l.level} className={cn("glass w-36 shrink-0 rounded-3xl p-4", current && "ring-1 ring-primary shadow-glow", !reached && "opacity-50")}>
                <p className="font-mono text-2xl font-extrabold">{String(l.level).padStart(2, "0")}</p>
                <p className="mt-4 font-display font-bold">{l.name}</p>
                <p className="font-mono text-xs text-muted-foreground">{l.minXp} XP</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-3xl font-extrabold">Logros</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ACHIEVEMENTS.map((a, i) => {
            const got = s.achievements.includes(a.id);
            return (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={cn("glass flex flex-col items-start gap-3 rounded-3xl p-4", got && "shadow-gold ring-1 ring-gold/40")}
              >
                <span className={cn("grid size-12 place-items-center rounded-2xl text-2xl", got ? "bg-gold-gradient" : "bg-muted grayscale")}>
                  {got ? a.icon : <Lock className="size-5 text-muted-foreground" />}
                </span>
                <span>
                  <span className="block font-display font-bold leading-tight">{a.name}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{a.description}</span>
                </span>
              </motion.div>
            );
          })}
        </div>
      </section>

      {s.purchases.length > 0 && (
        <section className="mt-10">
          <h2 className="text-3xl font-extrabold">Mis registros</h2>
          <ul className="mt-4 flex flex-col gap-3">
            {[...s.purchases].reverse().map((p) => (
              <li key={p.id} className="glass flex items-center justify-between gap-3 rounded-3xl p-4">
                <span>
                  <span className="block font-display font-bold">{p.items.map((id) => getPlan(id)?.name).join(", ")}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {p.id} · {new Date(p.date).toLocaleDateString("es-MX")}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block font-mono text-sm font-bold">{formatMXN(p.totalMXN)}</span>
                  <span className="font-mono text-xs text-primary">+{p.xp} XP</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-12 flex flex-col items-center gap-3 text-center">
        <Link to="/categorias" onClick={() => game.tap()} className="bg-cta rounded-full px-8 py-4 font-mono text-sm font-extrabold tracking-widest text-primary-foreground shadow-glow">
          SEGUIR GANANDO XP →
        </Link>
        <button
          onClick={() => {
            if (window.confirm("¿Reiniciar todo tu progreso? Esta acción no se puede deshacer.")) game.resetProgress();
          }}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="size-3" /> Reiniciar progreso
        </button>
      </div>
    </div>
  );
}
