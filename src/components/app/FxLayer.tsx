import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

import type { Achievement, Level } from "@/lib/game/data";
import { onFx } from "@/lib/game/fx";
import { game } from "@/lib/game/store";

type Float = { id: number; amount: number; label: string | undefined; x: number; y: number };
type Fly = { id: number; from: { x: number; y: number }; to: { x: number; y: number }; label: string };
type Toast = { id: number; achievement: Achievement };

let seq = 0;

export function FxLayer() {
  const [floats, setFloats] = useState<Float[]>([]);
  const [flies, setFlies] = useState<Fly[]>([]);
  const [badges, setBadges] = useState<Toast[]>([]);
  const [level, setLevel] = useState<Level | null>(null);

  useEffect(
    () =>
      onFx((e) => {
        const id = ++seq;
        if (e.type === "xp") {
          const x = e.x ?? window.innerWidth / 2;
          const y = e.y ?? window.innerHeight * 0.42;
          setFloats((f) => [...f, { id, amount: e.amount, label: e.label, x, y }]);
          setTimeout(() => setFloats((f) => f.filter((i) => i.id !== id)), 1700);
        }
        if (e.type === "fly") {
          const target = document.querySelector("[data-cart-target]")?.getBoundingClientRect();
          if (!target) return;
          setFlies((f) => [
            ...f,
            {
              id,
              label: e.label,
              from: { x: e.from.left + e.from.width / 2, y: e.from.top + e.from.height / 2 },
              to: { x: target.left + target.width / 2, y: target.top + target.height / 2 },
            },
          ]);
          setTimeout(() => setFlies((f) => f.filter((i) => i.id !== id)), 800);
        }
        if (e.type === "achievement") {
          setBadges((b) => [...b, { id, achievement: e.achievement }]);
          setTimeout(() => setBadges((b) => b.filter((i) => i.id !== id)), 3200);
        }
        if (e.type === "levelUp") setLevel(e.level);
      }),
    [],
  );

  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-[60]">
        <AnimatePresence>
          {floats.map((f) => (
            <motion.div
              key={f.id}
              className="absolute flex -translate-x-1/2 flex-col items-center"
              style={{ left: f.x, top: f.y }}
              initial={{ opacity: 0, y: 10, scale: 0.6 }}
              animate={{ opacity: [0, 1, 1, 0], y: -90, scale: [0.6, 1.25, 1, 1] }}
              transition={{ duration: 1.6, times: [0, 0.15, 0.7, 1], ease: "easeOut" }}
            >
              <span className="font-display text-4xl font-extrabold text-gradient-mint drop-shadow-lg">+{f.amount} XP</span>
              {f.label && <span className="hud-label mt-1 text-gold">{f.label}</span>}
            </motion.div>
          ))}

          {flies.map((f) => (
            <motion.div
              key={f.id}
              className="bg-cta absolute grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full shadow-glow"
              initial={{ left: f.from.x, top: f.from.y, scale: 0.4, opacity: 0 }}
              animate={{
                left: [f.from.x, (f.from.x + f.to.x) / 2, f.to.x],
                top: [f.from.y, Math.min(f.from.y, f.to.y) - 120, f.to.y],
                scale: [0.4, 1.3, 0.35],
                opacity: [0, 1, 0.9],
                rotate: [0, 180, 360],
              }}
              transition={{ duration: 0.7, ease: [0.5, 0, 0.3, 1] }}
            >
              <span className="font-mono text-xs font-bold text-primary-foreground">+1</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="pointer-events-none fixed inset-x-0 top-20 z-[61] flex flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {badges.map((b) => (
            <motion.div
              key={b.id}
              layout
              initial={{ opacity: 0, y: -30, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
              className="glass flex w-full max-w-sm items-center gap-3 rounded-2xl bg-background/90 p-3 shadow-gold"
            >
              <motion.span
                className="bg-gold-gradient grid size-12 shrink-0 place-items-center rounded-xl text-2xl"
                initial={{ rotate: -30, scale: 0.5 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: "spring", delay: 0.15 }}
              >
                {b.achievement.icon}
              </motion.span>
              <div className="min-w-0">
                <p className="hud-label text-gold">Logro desbloqueado</p>
                <p className="font-display text-lg font-bold leading-tight">{b.achievement.name}</p>
                <p className="truncate text-xs text-muted-foreground">{b.achievement.description}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {level && (
          <motion.div
            className="fixed inset-0 z-[70] grid place-items-center bg-background/85 px-6 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLevel(null)}
          >
            <div className="relative grid place-items-center">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="absolute rounded-full border border-primary/40"
                  style={{ width: 220 + i * 90, height: 220 + i * 90 }}
                  initial={{ scale: 0.2, opacity: 0 }}
                  animate={{ scale: 1, opacity: [0, 0.9, 0.35], rotate: i % 2 ? -180 : 180 }}
                  transition={{ duration: 1.4, delay: i * 0.12, ease: "easeOut" }}
                />
              ))}
              <motion.div
                className="relative flex flex-col items-center text-center"
                initial={{ scale: 0.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.1 }}
              >
                <span className="text-5xl">⚡</span>
                <p className="hud-label mt-3 text-primary">Subiste de nivel</p>
                <h2 className="mt-1 font-display text-6xl font-extrabold text-gradient-gold">LEVEL UP!</h2>
                <p className="mt-3 font-mono text-lg font-bold tracking-widest">
                  {String(level.level).padStart(2, "0")} · {level.name}
                </p>
                <button
                  onClick={() => {
                    game.tap();
                    setLevel(null);
                  }}
                  className="bg-cta mt-8 rounded-full px-8 py-3 font-mono text-sm font-bold tracking-widest text-primary-foreground shadow-glow"
                >
                  SEGUIR CREANDO →
                </button>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
