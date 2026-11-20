import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AnimatePresence, motion } from "motion/react";
import { Check, Clock, CreditCard, Lock, RefreshCw, Sparkles, Wand2 } from "lucide-react";
import { useState } from "react";

import { recommendMissions } from "@/lib/ai/recommend.functions";
import { PAYMENT_FACILITIES, getCategory, getPlan } from "@/lib/game/data";
import { AI_MICRO_XP, AI_MISSION_XP, aiTasksFor, dayKey, displayStreak, getLevelInfo, hasRegistration, type AiTask } from "@/lib/game/engine";
import { game, useGame, useGameHydrated } from "@/lib/game/store";
import { cn } from "@/lib/utils";

const THINKING = ["Leyendo tu avance…", "Conectando tus respuestas…", "Diseñando tu siguiente paso…"];

export function AiMissions({ slug, onOpen }: { slug: string; onOpen: (task: AiTask) => void }) {
  const s = useGame();
  const hydrated = useGameHydrated();
  const recommend = useServerFn(recommendMissions);
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState(0);
  const category = getCategory(slug)!;
  const { pending, done } = aiTasksFor(s, slug);
  const unlocked = hydrated && hasRegistration(s);

  const generate = async () => {
    if (loading) return;
    game.tap();
    setLoading(true);
    setPhase(0);
    const timer = setInterval(() => setPhase((p) => Math.min(p + 1, THINKING.length - 1)), 1600);
    try {
      const last = s.purchases.at(-1);
      const history = [...category.tasks, ...done]
        .filter((t) => s.completed[t.id])
        .map((t) => ({ title: t.title.slice(0, 80), answer: (s.answers[t.id] ?? "").slice(0, 500) }))
        .slice(-20);
      const res = await recommend({
        data: {
          slug,
          level: getLevelInfo(s.xp).current.name,
          xp: s.xp,
          streak: displayStreak(s, dayKey(new Date())),
          plans: [...new Set(s.purchases.flatMap((p) => p.items.map((id) => getPlan(id)?.name ?? id)))].slice(0, 10),
          goal: last?.customer.goal.slice(0, 400) ?? null,
          registeredCategory: last?.customer.category.slice(0, 60) ?? null,
          history,
          previous: s.aiTasks.filter((t) => t.slug === slug).map((t) => t.title).slice(-12),
        },
      });
      if (res.ok) game.saveRecommendation(slug, res.recommendation);
      else game.aiError(res.error);
    } catch {
      game.aiError("No pudimos generar tus misiones. Intenta de nuevo.");
    } finally {
      clearInterval(timer);
      setLoading(false);
    }
  };

  return (
    <section className="mt-8">
      <div className="flex items-center gap-2">
        <Sparkles className="size-5 text-gold" />
        <h2 className="text-2xl font-extrabold">Misiones a tu medida</h2>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Micro tareas y misiones extra creadas para ti en {category.name}, según tu avance. Dan más XP: +{AI_MICRO_XP} y +{AI_MISSION_XP}.
      </p>

      {!unlocked ? (
        <div className="glass relative mt-4 overflow-hidden rounded-3xl p-5">
          <div className="grid-bg absolute inset-0 opacity-30" />
          <div className="relative flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-muted">
              <Lock className="size-5 text-muted-foreground" />
            </span>
            <div>
              <p className="font-display text-lg font-bold">Se desbloquean con tu registro</p>
              <p className="mt-1 text-sm text-muted-foreground">Al elegir tu plan, cada categoría tendrá misiones distintas, hechas para tu proyecto.</p>
              <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-gold">
                <CreditCard className="size-3.5" /> {PAYMENT_FACILITIES.title}
              </p>
              <Link
                to="/planes"
                onClick={() => game.tap()}
                className="bg-gold-gradient mt-4 inline-flex rounded-full px-5 py-2.5 font-mono text-xs font-extrabold tracking-widest text-gold-foreground"
              >
                VER PLANES →
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          <AnimatePresence mode="popLayout">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="glass flex items-center gap-4 rounded-3xl p-5 ring-1 ring-gold/40"
              >
                <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2.4, ease: "linear" }} className="bg-gold-gradient grid size-12 shrink-0 place-items-center rounded-2xl">
                  <Wand2 className="size-5 text-gold-foreground" />
                </motion.span>
                <AnimatePresence mode="wait">
                  <motion.p key={phase} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="font-display text-lg font-bold">
                    {THINKING[phase]}
                  </motion.p>
                </AnimatePresence>
              </motion.div>
            ) : (
              pending.map((t, i) => (
                <motion.button
                  key={t.id}
                  layout
                  initial={{ opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: i * 0.12, type: "spring", stiffness: 160, damping: 18 }}
                  onClick={() => {
                    game.tap();
                    onOpen(t);
                  }}
                  className={cn("glass flex w-full items-start gap-4 rounded-3xl p-4 text-left", t.kind === "mision" ? "shadow-gold ring-1 ring-gold/40" : "ring-1 ring-primary/50 shadow-glow")}
                >
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", t.kind === "mision" ? "bg-gold-gradient text-gold-foreground" : "bg-cta text-primary-foreground")}>
                    <Sparkles className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="hud-label block text-muted-foreground">{t.kind === "mision" ? "Misión personalizada" : "Micro tarea extra"}</span>
                    <span className="mt-0.5 block font-display text-lg font-bold leading-tight">{t.title}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{t.prompt}</span>
                    <span className="mt-2 flex items-center gap-3 font-mono text-xs">
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="size-3" /> {t.minutes} min
                      </span>
                      <span className={t.kind === "mision" ? "text-gold" : "text-primary"}>+{t.xp} XP</span>
                    </span>
                  </span>
                </motion.button>
              ))
            )}
          </AnimatePresence>

          {!loading && pending[0]?.reason && <p className="px-1 text-xs italic text-muted-foreground">“{pending[0].reason}”</p>}

          {!loading && (
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={generate}
              className={cn(
                "shimmer-sweep flex w-full items-center justify-center gap-2 rounded-full py-4 font-mono text-xs font-extrabold tracking-widest",
                pending.length ? "border border-gold/50 text-gold" : "bg-gold-gradient text-gold-foreground shadow-gold",
              )}
            >
              {pending.length ? <RefreshCw className="size-4" /> : <Wand2 className="size-4" />}
              {pending.length ? "RECOMENDAR OTRAS" : done.length ? "MI SIGUIENTE MISIÓN" : "CREAR MIS MISIONES"}
            </motion.button>
          )}

          {done.length > 0 && (
            <div className="mt-2">
              <p className="hud-label text-muted-foreground">Completadas · {done.length}</p>
              <ul className="mt-2 flex flex-col gap-2">
                {[...done].reverse().map((t) => (
                  <li key={t.id}>
                    <button onClick={() => onOpen(t)} className="glass flex w-full items-center gap-3 rounded-2xl p-3 text-left">
                      <span className="bg-gold-gradient grid size-8 shrink-0 place-items-center rounded-full text-gold-foreground">
                        <Check className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1 truncate font-semibold">{t.title}</span>
                      <span className="font-mono text-xs text-gold">✓ +{t.xp} XP</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
