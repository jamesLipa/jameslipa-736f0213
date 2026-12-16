import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check, Clock, Lock, Sparkles } from "lucide-react";
import { useRef, useState } from "react";

import { AiMissions } from "@/components/app/AiMissions";
import { AnnualMissions } from "@/components/app/AnnualMissions";
import { ShareButton } from "@/components/app/ShareProgress";
import { XpBar } from "@/components/app/XpBar";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { CATEGORIES, getCategory } from "@/lib/game/data";
import { categoryProgress, isTaskUnlocked, type AiTask } from "@/lib/game/engine";
import { game, useGame } from "@/lib/game/store";
import { cn } from "@/lib/utils";

type SheetTask = { id: string; title: string; prompt: string; minutes: number; xp: number; steps: string[]; ai: AiTask["kind"] | null; annual?: boolean };

export const Route = createFileRoute("/categorias/$slug")({
  loader: ({ params }) => {
    const category = getCategory(params.slug);
    if (!category) throw notFound();
    return { slug: category.slug, name: category.name, description: category.description };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.name} · Micro tareas | James Lipa Global Community` },
          { name: "description", content: `${loaderData.description} Completa micro tareas, misiones personalizadas y gana XP.` },
          { property: "og:title", content: `${loaderData.name} | James Lipa Global Community` },
          { property: "og:description", content: loaderData.description },
          { property: "og:type", content: "website" },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ title: "Categoría no disponible | James Lipa" }, { name: "robots", content: "noindex" }],
  }),
  component: CategoryPage,
});

function CategoryPage() {
  const { slug } = Route.useLoaderData();
  const category = getCategory(slug)!;
  const s = useGame();
  const { done, total } = categoryProgress(s, slug);
  const [active, setActive] = useState<SheetTask | null>(null);
  const idx = CATEGORIES.findIndex((c) => c.slug === slug);
  const next = CATEGORIES[(idx + 1) % CATEGORIES.length] ?? CATEGORIES[0]!;
  const earned = category.tasks.filter((t) => s.completed[t.id]).reduce((a, t) => a + t.xp, 0);
  const possible = category.tasks.reduce((a, t) => a + t.xp, 0);

  return (
    <div className="pb-6">
      <div className="relative h-72 overflow-hidden sm:h-96">
        <motion.img
          key={category.slug}
          src={category.image}
          alt={category.name}
          className="absolute inset-0 size-full object-cover"
          initial={{ scale: 1.2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-background/10" />
        <div className="relative mx-auto flex h-full max-w-3xl flex-col justify-between px-4 py-5">
          <div className="flex items-center justify-between">
            <Link to="/categorias" onClick={() => game.tap()} className="glass flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold">
              <ArrowLeft className="size-3.5" /> Categorías
            </Link>
            <ShareButton slug={slug} label="Compartir progreso" />
          </div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <p className="hud-label text-primary">Categoría {String(category.number).padStart(2, "0")} / 26</p>
            <h1 className="mt-1 text-5xl font-extrabold sm:text-6xl">{category.name}</h1>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">{category.description}</p>
          </motion.div>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4">
        <div className="glass -mt-2 rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <p className="hud-label text-muted-foreground">
              Progreso · {done}/{total} misiones
            </p>
            <p className="font-mono text-xs font-bold text-primary">
              {earned}/{possible} XP
            </p>
          </div>
          <XpBar progress={done / total} thick className="mt-3" />
        </div>

        <ol className="relative mt-6 flex flex-col gap-3">
          <div className="absolute bottom-6 left-[1.6rem] top-6 w-px bg-border" />
          {category.tasks.map((t, i) => {
            const isDone = Boolean(s.completed[t.id]);
            const unlocked = isTaskUnlocked(s, t.id);
            return (
              <motion.li
                key={t.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + i * 0.08 }}
              >
                <button
                  disabled={!unlocked && !isDone}
                  onClick={() => {
                    game.tap();
                    setActive({ ...t, steps: [], ai: null });
                  }}
                  className={cn(
                    "glass relative flex w-full items-center gap-4 rounded-3xl p-4 text-left transition-all",
                    unlocked && !isDone && "ring-1 ring-primary/50 shadow-glow",
                    !unlocked && !isDone && "opacity-50",
                  )}
                >
                  <span
                    className={cn(
                      "relative z-10 grid size-10 shrink-0 place-items-center rounded-full font-mono text-sm font-bold",
                      isDone ? "bg-gold-gradient text-gold-foreground" : unlocked ? "bg-cta text-primary-foreground" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {isDone ? <Check className="size-5" /> : unlocked ? String(i + 1).padStart(2, "0") : <Lock className="size-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="hud-label block text-muted-foreground">Misión {String(i + 1).padStart(2, "0")}</span>
                    <span className="mt-0.5 block font-display text-lg font-bold leading-tight">{t.title}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{isDone ? s.answers[t.id] : t.prompt}</span>
                    <span className="mt-2 flex items-center gap-3 font-mono text-xs">
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="size-3" />
                        {t.minutes} min
                      </span>
                      <span className={isDone ? "text-gold" : "text-primary"}>{isDone ? `✓ +${t.xp} XP` : `+${t.xp} XP`}</span>
                    </span>
                  </span>
                  {!unlocked && !isDone && <span className="hud-label hidden text-muted-foreground sm:block">Desbloquea la {i}</span>}
                </button>
              </motion.li>
            );
          })}
        </ol>

        <AnimatePresence>
          {done === total && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass mt-6 rounded-3xl p-6 text-center shadow-gold"
            >
              <p className="text-4xl">🏆</p>
              <p className="mt-2 font-display text-2xl font-extrabold text-gradient-gold">Categoría dominada</p>
              <p className="mt-1 text-sm text-muted-foreground">Completaste todas las misiones de {category.name}.</p>
            </motion.div>
          )}
        </AnimatePresence>

        <AnnualMissions slug={slug} onOpen={(t) => setActive({ ...t, steps: [], ai: null, annual: true })} />

        <AiMissions slug={slug} onOpen={(t) => setActive({ ...t, ai: t.kind })} />

        <Link
          to="/categorias/$slug"
          params={{ slug: next.slug }}
          onClick={() => game.tap()}
          className="glass mt-6 flex items-center gap-4 rounded-3xl p-3"
        >
          <img src={next.image} alt="" className="size-14 rounded-2xl object-cover" />
          <span className="flex-1">
            <span className="hud-label block text-muted-foreground">Siguiente categoría</span>
            <span className="font-display text-lg font-bold">{next.name}</span>
          </span>
          <span className="pr-2 font-mono text-primary">→</span>
        </Link>
      </div>

      <TaskSheet task={active} onClose={() => setActive(null)} />
    </div>
  );
}

function TaskSheet({ task, onClose }: { task: SheetTask | null; onClose: () => void }) {
  const s = useGame();
  const [answer, setAnswer] = useState("");
  const btnRef = useRef<HTMLButtonElement>(null);
  const isDone = task ? Boolean(s.completed[task.id]) : false;

  return (
    <Sheet
      open={Boolean(task)}
      onOpenChange={(o) => {
        if (!o) {
          onClose();
          setAnswer("");
        }
      }}
    >
      <SheetContent side="bottom" className="mx-auto max-w-2xl rounded-t-[2rem] border-border bg-surface p-6 pb-10">
        {task && (
          <div>
            <p className={cn("hud-label", task.ai ? "text-gold" : "text-primary")}>
              {task.ai === "mision" ? "Misión personalizada" : task.ai ? "Micro tarea extra" : task.annual ? "Misión del reto 365" : "Micro tarea"} · {task.minutes} min · +{task.xp} XP
            </p>
            <SheetTitle className="mt-2 font-display text-3xl font-extrabold">{task.title}</SheetTitle>
            <SheetDescription className="mt-1 text-base text-muted-foreground">{task.prompt}</SheetDescription>
            {task.steps.length > 0 && (
              <ol className="mt-4 flex flex-col gap-2">
                {task.steps.map((step, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm">
                    <span className="bg-gold-gradient grid size-6 shrink-0 place-items-center rounded-full font-mono text-xs font-bold text-gold-foreground">{i + 1}</span>
                    <span className="pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
            )}
            {isDone ? (
              <div className="glass mt-5 rounded-2xl p-4">
                <p className="hud-label text-gold">Tu respuesta</p>
                <p className="mt-1">{s.answers[task.id]}</p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const r = btnRef.current?.getBoundingClientRect();
                  const origin = r ? { x: r.left + r.width / 2, y: r.top } : undefined;
                  const ok = task.ai ? game.completeAiTask(task.id, answer, origin) : task.annual ? game.completeAnnualMission(task.id, answer, origin) : game.completeTask(task.id, answer, origin);
                  if (ok) {
                    setAnswer("");
                    setTimeout(onClose, 450);
                  }
                }}
              >
                <textarea
                  autoFocus
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  rows={4}
                  maxLength={500}
                  placeholder="Escribe aquí tu respuesta…"
                  className="mt-5 w-full resize-none rounded-2xl border border-input bg-background/60 p-4 text-base outline-none transition-shadow focus:shadow-glow"
                />
                <motion.button
                  ref={btnRef}
                  whileTap={{ scale: 0.95 }}
                  type="submit"
                  disabled={answer.trim().length < 3}
                  className={cn(
                    "shimmer-sweep mt-4 flex w-full items-center justify-center gap-2 rounded-full py-4 font-mono text-sm font-extrabold tracking-widest disabled:opacity-40",
                    task.ai ? "bg-gold-gradient text-gold-foreground shadow-gold" : "bg-cta text-primary-foreground shadow-glow",
                  )}
                >
                  <Sparkles className="size-4" /> COMPLETAR · +{task.xp} XP
                </motion.button>
              </form>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
