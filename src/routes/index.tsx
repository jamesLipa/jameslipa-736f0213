import { createFileRoute, Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Flame, Lock, Trophy } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { CategoryCard } from "@/components/app/CategoryCard";
import { XpBar } from "@/components/app/XpBar";
import { JoinByDM } from "@/components/app/JoinByDM";
import { CATEGORIES } from "@/lib/game/data";
import { dayKey, displayStreak, getLevelInfo, isTaskUnlocked } from "@/lib/game/engine";
import { game, useGame, useGameHydrated } from "@/lib/game/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "James Lipa | Global Community — Tu idea merece convertirse en proyecto" },
      { name: "description", content: "Únete a la comunidad global de James Lipa: sube de nivel con XP, rachas y micro tareas en 26 categorías." },
      { property: "og:title", content: "James Lipa | Global Community" },
      { property: "og:description", content: "Sube de nivel con XP, rachas y micro tareas en 26 categorías creativas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const STEPS = [
  { n: "01", tag: "Discover", title: "Idea", text: "Define qué quieres crear." },
  { n: "02", tag: "Build", title: "Proyecto", text: "Aprende mientras construyes." },
  { n: "03", tag: "Launch", title: "Publica", text: "Presenta tu proyecto." },
  { n: "04", tag: "Level up", title: "Crece", text: "Gana XP y conecta con tu gente." },
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] as const } }),
};

function Index() {
  const s = useGame();
  const hydrated = useGameHydrated();
  const info = getLevelInfo(s.xp);
  const streak = hydrated ? displayStreak(s, dayKey(new Date())) : 0;

  const nextTask = useMemo(() => {
    for (const c of CATEGORIES) for (const t of c.tasks) if (!s.completed[t.id] && isTaskUnlocked(s, t.id)) {
      const started = c.tasks.some((x) => s.completed[x.id]);
      if (started) return { c, t };
    }
    const first = CATEGORIES[0]!;
    return { c: first, t: first.tasks.find((t) => !s.completed[t.id]) ?? first.tasks[0]! };
  }, [s]);

  return (
    <div className="mx-auto max-w-6xl px-4">
      {/* Hero */}
      <section className="grid gap-6 pt-8 md:grid-cols-[1.15fr_1fr] md:gap-10 md:pt-14">
        <motion.div initial="hidden" animate="show" className="flex flex-col justify-center">
          <motion.span custom={0} variants={fadeUp} className="glass hud-label inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-muted-foreground">
            <span className="size-1.5 animate-pulse-glow rounded-full bg-primary" /> Pre-launch · Convocatoria abierta
          </motion.span>
          <motion.h1 custom={1} variants={fadeUp} className="mt-5 text-[3.2rem] font-extrabold leading-[0.9] sm:text-7xl">
            Tu idea merece <span className="text-gradient-gold">convertirse</span> en <span className="text-gradient-mint">proyecto.</span>
          </motion.h1>
          <motion.p custom={2} variants={fadeUp} className="mt-5 max-w-md text-base text-muted-foreground">
            Aprende tecnología, branding y negocio creativo mientras construyes algo tuyo. <strong className="text-foreground">Trae la idea. Construye el proyecto. Encuentra a tu gente.</strong>
          </motion.p>
          <motion.div custom={3} variants={fadeUp} className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/planes"
              onClick={() => game.tap()}
              className="bg-gold-gradient rounded-full px-6 py-3.5 font-mono text-xs font-extrabold tracking-widest text-gold-foreground shadow-gold transition-transform active:scale-95"
            >
              ELEGIR CONCEPTO
            </Link>
            <Link
              to="/categorias"
              onClick={() => game.tap()}
              className="rounded-full border border-border bg-secondary px-6 py-3.5 font-mono text-xs font-bold tracking-widest transition-transform active:scale-95"
            >
              EXPLORAR 26 CATEGORÍAS
            </Link>
          </motion.div>
          <motion.dl custom={4} variants={fadeUp} className="mt-8 grid grid-cols-4 gap-3 border-t border-border pt-5">
            {[
              ["26", "categorías"],
              ["104", "micro tareas"],
              ["XP", "progreso real"],
              ["∞", "comunidad"],
            ].map(([a, b]) => (
              <div key={b}>
                <dt className="font-display text-2xl font-extrabold">{a}</dt>
                <dd className="text-[0.7rem] text-muted-foreground">{b}</dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>

        <CategoryCore />
      </section>

      {/* Progress HUD */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        className="mt-14"
      >
        <p className="hud-label text-primary">Your progress</p>
        <h2 className="mt-2 text-4xl font-extrabold sm:text-5xl">Tu progreso tiene status.</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="glass rounded-3xl p-5 sm:col-span-2">
            <div className="flex items-end justify-between">
              <div>
                <p className="hud-label text-muted-foreground">Nivel actual</p>
                <p className="mt-1 font-display text-4xl font-extrabold">
                  {String(info.current.level).padStart(2, "0")} <span className="text-gradient-mint">{info.current.name}</span>
                </p>
              </div>
              <p className="font-mono text-sm font-bold">{s.xp} XP</p>
            </div>
            <XpBar progress={info.progress} thick className="mt-4" />
            <p className="mt-2 font-mono text-xs text-muted-foreground">
              {info.next ? `Siguiente nivel: ${info.next.name} · ${info.next.minXp} XP` : "Nivel máximo alcanzado"}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-1">
            <div className="glass flex items-center gap-3 rounded-3xl p-5">
              <Flame className="size-8 text-gold" />
              <div>
                <p className="hud-label text-muted-foreground">Racha</p>
                <p className="font-display text-2xl font-extrabold">{String(streak).padStart(2, "0")} días</p>
              </div>
            </div>
            <div className="glass flex items-center gap-3 rounded-3xl p-5">
              <Trophy className="size-8 text-primary" />
              <div>
                <p className="hud-label text-muted-foreground">Logros</p>
                <p className="font-display text-2xl font-extrabold">{String(s.achievements.length).padStart(2, "0")}</p>
              </div>
            </div>
          </div>
        </div>

        <Link
          to="/categorias/$slug"
          params={{ slug: nextTask.c.slug }}
          onClick={() => game.tap()}
          className="group glass mt-3 flex items-center gap-4 rounded-3xl p-4 transition-colors hover:border-primary/40"
        >
          <img src={nextTask.c.image} alt="" className="size-16 rounded-2xl object-cover" />
          <div className="min-w-0 flex-1">
            <p className="hud-label text-gold">Tu siguiente misión · {nextTask.c.name}</p>
            <p className="mt-1 truncate font-display text-lg font-bold">{nextTask.t.title}</p>
            <p className="font-mono text-xs text-muted-foreground">
              {nextTask.t.minutes} min · <span className="text-primary">+{nextTask.t.xp} XP</span>
            </p>
          </div>
          <span className="bg-cta grid size-11 shrink-0 place-items-center rounded-full text-primary-foreground transition-transform group-hover:translate-x-1">
            <ArrowRight className="size-5" />
          </span>
        </Link>
      </motion.section>

      <JoinByDM />

      {/* Gold method */}
      <section className="mt-16">
        <p className="hud-label text-gold">Gold Method™</p>
        <h2 className="mt-2 text-4xl font-extrabold sm:text-5xl">Tu ruta.</h2>
        <p className="mt-2 text-muted-foreground">El sistema convierte conocimiento en movimiento.</p>
        <div className="no-scrollbar -mx-4 mt-6 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:grid sm:grid-cols-4 sm:overflow-visible">
          {STEPS.map((st, i) => (
            <motion.div
              key={st.n}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass relative w-56 shrink-0 snap-start rounded-3xl p-5 sm:w-auto"
            >
              <p className="hud-label text-muted-foreground">
                {st.n} / {st.tag}
              </p>
              <h3 className="mt-6 text-3xl font-extrabold">{st.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{st.text}</p>
              {i === 3 && <span className="absolute right-4 top-4 text-xl">⚡</span>}
            </motion.div>
          ))}
        </div>
      </section>

      {/* Categories preview */}
      <section className="mt-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="hud-label text-primary">Global community / Discover your field</p>
            <h2 className="mt-2 text-4xl font-extrabold sm:text-5xl">Explora tu universo.</h2>
          </div>
          <Link to="/categorias" onClick={() => game.tap()} className="hidden shrink-0 font-mono text-xs font-bold tracking-widest text-primary sm:block">
            VER LAS 26 →
          </Link>
        </div>
        <div className="no-scrollbar -mx-4 mt-6 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
          {CATEGORIES.slice(0, 10).map((c) => (
            <CategoryCard key={c.slug} category={c} className="w-44 shrink-0 snap-start sm:w-52" />
          ))}
          <Link
            to="/categorias"
            onClick={() => game.tap()}
            className="glass grid w-44 shrink-0 snap-start place-items-center rounded-2xl text-center sm:w-52"
          >
            <span>
              <span className="font-display text-4xl font-extrabold text-gradient-mint">+16</span>
              <span className="hud-label mt-2 block text-muted-foreground">Ver todas</span>
            </span>
          </Link>
        </div>
      </section>

      {/* CTA */}
      <motion.section
        initial={{ opacity: 0, scale: 0.96 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        className="glass relative mt-16 overflow-hidden rounded-[2rem] p-8 text-center"
      >
        <div className="grid-bg absolute inset-0 opacity-50" />
        <div className="relative">
          <Lock className="mx-auto size-8 text-gold" />
          <h2 className="mt-4 text-4xl font-extrabold">La primera puerta está abierta.</h2>
          <p className="mx-auto mt-3 max-w-md text-muted-foreground">No necesitas tenerlo todo resuelto. Solo una idea que quieras llevar más lejos.</p>
          <Link
            to="/planes"
            onClick={() => game.tap()}
            className="bg-cta shimmer-sweep mt-6 inline-flex rounded-full px-8 py-4 font-mono text-sm font-extrabold tracking-widest text-primary-foreground shadow-glow"
          >
            QUIERO SER PARTE →
          </Link>
        </div>
      </motion.section>
    </div>
  );
}

function CategoryCore() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % CATEGORIES.length), 2600);
    return () => clearInterval(t);
  }, []);
  const c = CATEGORIES[i] ?? CATEGORIES[0]!;
  const ring = [1, 2, 3, 4, 5].map((k) => CATEGORIES[(i + k) % CATEGORIES.length] ?? c);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.3, duration: 0.8 }}
      className="glass relative overflow-hidden rounded-[2rem] p-5"
    >
      <div className="flex items-center justify-between">
        <p className="hud-label text-gold">Category core</p>
        <p className="hud-label flex items-center gap-1.5 text-muted-foreground">
          <span className="size-1.5 animate-pulse-glow rounded-full bg-primary" /> System online
        </p>
      </div>

      <div className="relative mx-auto mt-4 grid aspect-square w-full max-w-[300px] place-items-center">
        <div className="absolute inset-[12%] rounded-full border border-primary/20" />
        <div className="absolute inset-[2%] animate-spin-slow rounded-full border border-dashed border-gold/20" />
        {ring.map((r, k) => {
          const a = (k / ring.length) * Math.PI * 2 - Math.PI / 2;
          return (
            <motion.img
              key={r.slug}
              layout
              src={r.image}
              alt=""
              className="absolute size-12 rounded-full object-cover ring-1 ring-border"
              style={{ left: `calc(50% + ${Math.cos(a) * 44}% - 24px)`, top: `calc(50% + ${Math.sin(a) * 44}% - 24px)` }}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 0.85, scale: 1 }}
              transition={{ type: "spring", stiffness: 120 }}
            />
          );
        })}
        <div className="relative grid size-40 place-items-center overflow-hidden rounded-full ring-2 ring-primary/50 shadow-glow">
          <AnimatePresence mode="popLayout">
            <motion.img
              key={c.slug}
              src={c.image}
              alt={c.name}
              className="absolute inset-0 size-full object-cover"
              initial={{ opacity: 0, scale: 1.3 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.6 }}
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-background/45" />
          <div className="relative text-center">
            <p className="hud-label text-muted-foreground">Showing</p>
            <p className="font-mono text-2xl font-extrabold">{String(c.number).padStart(2, "0")} / 26</p>
          </div>
        </div>
      </div>

      <div className="mt-4 text-center">
        <p className="hud-label text-primary">Category scan</p>
        <AnimatePresence mode="wait">
          <motion.div key={c.slug} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
            <h3 className="mt-1 text-3xl font-extrabold uppercase">{c.name}</h3>
            <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">{c.description}</p>
          </motion.div>
        </AnimatePresence>
        <Link
          to="/categorias/$slug"
          params={{ slug: c.slug }}
          onClick={() => game.tap()}
          className="mt-5 flex items-center justify-center gap-2 rounded-full border border-border py-3 font-mono text-xs font-bold tracking-widest text-gold transition-colors hover:bg-secondary"
        >
          ENCUENTRA LA TUYA <ArrowRight className="size-4" />
        </Link>
      </div>
    </motion.div>
  );
}
