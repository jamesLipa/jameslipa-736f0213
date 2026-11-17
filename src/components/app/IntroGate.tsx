import { AnimatePresence, motion } from "motion/react";

import { CATEGORIES } from "@/lib/game/data";
import { WELCOME_XP } from "@/lib/game/engine";
import { game, useGame, useGameHydrated } from "@/lib/game/store";

const ORBIT = CATEGORIES.filter((_, i) => i % 3 === 0).slice(0, 8);

export function IntroGate() {
  const s = useGame();
  const hydrated = useGameHydrated();
  const show = hydrated && !s.introSeen;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="intro"
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-hidden bg-background px-6 text-center"
          exit={{ opacity: 0, scale: 1.15, filter: "blur(12px)" }}
          transition={{ duration: 0.8, ease: [0.7, 0, 0.3, 1] }}
        >
          <div className="grid-bg absolute inset-0 opacity-60" />
          <div className="absolute inset-0" style={{ backgroundImage: "var(--gradient-universe)" }} />

          <div className="absolute left-1/2 top-1/2 size-[560px] -translate-x-1/2 -translate-y-1/2 animate-spin-slow">
            {ORBIT.map((c, i) => {
              const a = (i / ORBIT.length) * Math.PI * 2;
              return (
                <motion.img
                  key={c.slug}
                  src={c.image}
                  alt=""
                  className="absolute size-14 rounded-full object-cover opacity-50 ring-1 ring-border sm:size-16"
                  style={{ left: `calc(50% + ${Math.cos(a) * 260}px - 28px)`, top: `calc(50% + ${Math.sin(a) * 260}px - 28px)` }}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 0.55, scale: 1 }}
                  transition={{ delay: 0.4 + i * 0.08, type: "spring" }}
                />
              );
            })}
          </div>

          <motion.p
            className="hud-label relative text-primary"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            Misión 00 · Acceso
          </motion.p>
          <motion.h1
            className="relative mt-4 font-display text-7xl font-extrabold leading-[0.85] sm:text-9xl"
            initial={{ opacity: 0, y: 40, letterSpacing: "0.2em" }}
            animate={{ opacity: 1, y: 0, letterSpacing: "-0.04em" }}
            transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1] }}
          >
            JAMES
            <br />
            <span className="text-stroke">LIPA</span>
          </motion.h1>
          <motion.p
            className="hud-label relative mt-6 tracking-[0.5em] text-foreground"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
          >
            Discover · Create · Evolve
          </motion.p>
          <motion.p
            className="relative mt-3 max-w-xs text-sm text-muted-foreground"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
          >
            26 categorías, misiones diarias y una comunidad global esperándote.
          </motion.p>
          <motion.button
            onClick={() => game.claimWelcome()}
            className="bg-cta shimmer-sweep relative mt-10 rounded-full px-9 py-4 font-mono text-sm font-extrabold tracking-widest text-primary-foreground shadow-glow"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            transition={{ delay: 1.2, type: "spring" }}
          >
            ENTRAR AL UNIVERSO →
          </motion.button>
          <motion.p
            className="hud-label relative mt-4 text-gold"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5 }}
          >
            +{WELCOME_XP} XP de bienvenida · activa tu sonido 🔊
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
