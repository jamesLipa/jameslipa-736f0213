import { useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { CreditCard, ShoppingBag, Sparkles, X } from "lucide-react";

import { PlanBadge } from "@/components/app/PlanBadge";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { PAYMENT_FACILITIES, getPlan } from "@/lib/game/data";
import { cartTotal, formatMXN } from "@/lib/game/engine";
import { game, useGame } from "@/lib/game/store";
import { setCartOpen, useCartOpen } from "@/lib/game/ui";

export function CartSheet() {
  const open = useCartOpen();
  const s = useGame();
  const navigate = useNavigate();
  const { totalMXN, xp } = cartTotal(s.cart);

  return (
    <Sheet open={open} onOpenChange={setCartOpen}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 border-border bg-surface p-0 sm:max-w-md">
        <div className="border-b border-border p-6">
          <p className="hud-label text-primary">Tu inventario</p>
          <SheetTitle className="mt-1 font-display text-3xl font-extrabold">Carrito</SheetTitle>
          <SheetDescription className="text-muted-foreground">
            {s.cart.length === 0 ? "Aún no eliges tu concepto." : `${s.cart.length} concepto${s.cart.length > 1 ? "s" : ""} listo${s.cart.length > 1 ? "s" : ""} para desbloquear.`}
          </SheetDescription>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {s.cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 3 }}
                className="glass grid size-20 place-items-center rounded-3xl"
              >
                <ShoppingBag className="size-8 text-muted-foreground" />
              </motion.div>
              <p className="max-w-[16rem] text-sm text-muted-foreground">Elige un plan de registro y empieza a ganar XP desde el primer día.</p>
              <button
                onClick={() => {
                  setCartOpen(false);
                  game.tap();
                  void navigate({ to: "/planes" });
                }}
                className="rounded-full border border-border px-5 py-2 font-mono text-xs font-bold tracking-widest hover:bg-secondary"
              >
                VER PLANES →
              </button>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              <AnimatePresence initial={false}>
                {s.cart.map((id) => {
                  const p = getPlan(id);
                  if (!p) return null;
                  return (
                    <motion.li
                      key={id}
                      layout
                      initial={{ opacity: 0, x: 40, scale: 0.95 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: 80, height: 0, marginBottom: -12 }}
                      transition={{ type: "spring", stiffness: 300, damping: 26 }}
                      className="glass flex items-center gap-3 rounded-2xl p-3"
                    >
                      <PlanBadge tone={p.tone} number={p.number} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-base font-bold">{p.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{formatMXN(p.priceMXN)}</p>
                        <p className="hud-label mt-1 text-primary">+{p.xpReward} XP</p>
                      </div>
                      <button
                        onClick={() => game.removeFromCart(id)}
                        className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                        aria-label={`Quitar ${p.name}`}
                      >
                        <X className="size-4" />
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </div>

        {s.cart.length > 0 && (
          <div className="border-t border-border p-6">
            <div className="mb-1 flex items-center justify-between text-sm text-muted-foreground">
              <span>XP al completar</span>
              <span className="flex items-center gap-1 font-mono font-bold text-primary">
                <Sparkles className="size-3.5" />+{xp} XP
              </span>
            </div>
            <div className="mb-5 flex items-end justify-between">
              <span className="text-sm text-muted-foreground">Total</span>
              <motion.span key={totalMXN} initial={{ scale: 1.15, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} className="font-display text-3xl font-extrabold">
                {formatMXN(totalMXN)}
              </motion.span>
            </div>
            <p className="-mt-3 mb-4 flex items-center gap-1.5 text-xs font-semibold text-gold">
              <CreditCard className="size-3.5" /> {PAYMENT_FACILITIES.title}
            </p>
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                game.checkoutWhoosh();
                setCartOpen(false);
                void navigate({ to: "/checkout" });
              }}
              className="bg-cta shimmer-sweep w-full rounded-full py-4 font-mono text-sm font-bold tracking-widest text-primary-foreground shadow-glow"
            >
              IR AL CHECKOUT →
            </motion.button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
