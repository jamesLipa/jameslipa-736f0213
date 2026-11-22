import { Link } from "@tanstack/react-router";
import { motion, useAnimationControls } from "motion/react";
import { Flame, ShoppingBag, UserRound, Volume2, VolumeX } from "lucide-react";
import { useEffect } from "react";

import { XpBar } from "@/components/app/XpBar";
import { AccountAvatar } from "@/components/app/AccountAvatar";
import { accountName, useAccount } from "@/lib/account/sync";
import { dayKey, displayStreak, getLevelInfo } from "@/lib/game/engine";
import { onFx } from "@/lib/game/fx";
import { game, useGame, useGameHydrated } from "@/lib/game/store";
import { setCartOpen } from "@/lib/game/ui";

const NAV = [
  { to: "/", label: "Inicio" },
  { to: "/categorias", label: "Categorías" },
  { to: "/planes", label: "Planes" },
  { to: "/progreso", label: "Mi progreso" },
] as const;

export function Header() {
  const s = useGame();
  const hydrated = useGameHydrated();
  const info = getLevelInfo(s.xp);
  const streak = hydrated ? displayStreak(s, dayKey(new Date())) : 0;
  const controls = useAnimationControls();
  const { session, profile } = useAccount();

  useEffect(
    () =>
      onFx((e) => {
        if (e.type === "cartBump") {
          void controls.start({ scale: [1, 1.35, 0.9, 1.1, 1], rotate: [0, -12, 10, -4, 0], transition: { duration: 0.6 } });
        }
      }),
    [controls],
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Link to="/" className="flex shrink-0 items-baseline gap-1.5" onClick={() => game.tap()}>
          <span className="font-display text-lg font-extrabold tracking-tight">
            JAMES <span className="text-gradient-gold">LIPA</span>
          </span>
          <span className="hud-label hidden text-muted-foreground sm:inline">· Global Community</span>
        </Link>

        <nav className="ml-6 hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => game.tap()}
              activeOptions={{ exact: n.to === "/" }}
              className="rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground data-[status=active]:bg-secondary data-[status=active]:text-foreground"
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            to="/progreso"
            onClick={() => game.tap()}
            className="glass flex items-center gap-2.5 rounded-full py-1.5 pl-2 pr-3"
            aria-label={`Nivel ${info.current.level}, ${s.xp} XP`}
          >
            <span className="bg-xp grid size-7 place-items-center rounded-full font-mono text-[0.7rem] font-bold text-primary-foreground">
              {String(info.current.level).padStart(2, "0")}
            </span>
            <span className="hidden w-20 flex-col gap-1 sm:flex">
              <span className="hud-label leading-none text-foreground">{s.xp} XP</span>
              <XpBar progress={info.progress} />
            </span>
            <span className="flex items-center gap-0.5 font-mono text-xs font-bold text-gold">
              <Flame className="size-3.5" />
              {streak}
            </span>
          </Link>

          <button
            onClick={() => game.toggleSound()}
            className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            aria-label={s.soundOn ? "Silenciar sonidos" : "Activar sonidos"}
          >
            {s.soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
          </button>

          <Link
            to="/cuenta"
            onClick={() => game.tap()}
            aria-label={session ? `Tu cuenta: ${accountName(session, profile)}` : "Entrar o crear cuenta"}
            className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            {session ? <AccountAvatar className="size-9 rounded-full text-sm" /> : <UserRound className="size-[18px]" />}
          </Link>

          <motion.button
            animate={controls}
            data-cart-target
            onClick={() => {
              game.tap();
              setCartOpen(true);
            }}
            className="relative grid size-10 place-items-center rounded-full bg-secondary text-foreground transition-colors hover:bg-accent"
            aria-label={`Abrir carrito (${s.cart.length})`}
          >
            <ShoppingBag className="size-[18px]" />
            {s.cart.length > 0 && (
              <motion.span
                key={s.cart.length}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="bg-cta absolute -right-1 -top-1 grid size-5 place-items-center rounded-full font-mono text-[0.65rem] font-bold text-primary-foreground"
              >
                {s.cart.length}
              </motion.span>
            )}
          </motion.button>
        </div>
      </div>
    </header>
  );
}

export function BottomNav() {
  return (
    <nav className="fixed inset-x-3 bottom-3 z-40 md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="flex items-center justify-around rounded-2xl border border-border bg-surface/95 p-1.5 shadow-card backdrop-blur-xl">
        {NAV.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            onClick={() => game.tap()}
            activeOptions={{ exact: n.to === "/" }}
            className="group flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-muted-foreground transition-colors data-[status=active]:bg-secondary data-[status=active]:text-foreground"
          >
            <span className="size-1.5 rounded-full bg-transparent transition-colors group-data-[status=active]:bg-primary" />
            <span className="text-[0.7rem] font-semibold">{n.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
