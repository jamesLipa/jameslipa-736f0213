import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Check, CreditCard, Crown, Plus, ShoppingBag, Sparkles } from "lucide-react";

import { PlanBadge } from "@/components/app/PlanBadge";
import { COMING_SOON, CONTACT, PAYMENT_FACILITIES, PLANS, type Plan } from "@/lib/game/data";
import { formatMXN } from "@/lib/game/engine";
import { game, useGame } from "@/lib/game/store";
import { setCartOpen } from "@/lib/game/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/planes")({
  head: () => ({
    meta: [
      { title: "Planes de registro | James Lipa Global Community" },
      { name: "description", content: "Elige tu concepto: Probadita, LUNA, GOLDESSENCE, GREENESSENCE o BLACKESSENCE y desbloquea la comunidad." },
      { property: "og:title", content: "Elige a qué concepto unirte | James Lipa" },
      { property: "og:description", content: "Planes de registro para la comunidad global de James Lipa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlansPage,
});

function PlansPage() {
  const s = useGame();

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <p className="hud-label text-gold">Choose your experience</p>
      <h1 className="mt-2 text-5xl font-extrabold sm:text-6xl">Elige a qué concepto unirte.</h1>
      <p className="mt-2 max-w-md text-muted-foreground">
        Cada registro te da tu llave de acceso, un impulso de XP y desbloquea misiones personalizadas en cada categoría.
      </p>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass mt-5 flex items-center gap-3 rounded-2xl p-3 ring-1 ring-gold/40 sm:w-fit sm:pr-6"
      >
        <span className="bg-gold-gradient grid size-10 shrink-0 place-items-center rounded-xl">
          <CreditCard className="size-5 text-gold-foreground" />
        </span>
        <span>
          <span className="block font-display font-bold">{PAYMENT_FACILITIES.title} en todos los planes</span>
          <a href={`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent("Hola, quiero conocer las facilidades de pago de los planes de registro.")}`} target="_blank" rel="noreferrer" className="text-xs text-primary underline-offset-4 hover:underline">
            {PAYMENT_FACILITIES.detail}
          </a>
        </span>
      </motion.div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PLANS.map((p, i) => (
          <PlanCard key={p.id} plan={p} index={i} inCart={s.cart.includes(p.id)} />
        ))}
      </div>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        ¿Quieres ver el catálogo completo?{" "}
        <a href={`https://wa.me/c/${CONTACT.whatsapp}`} target="_blank" rel="noreferrer" className="font-semibold text-primary underline-offset-4 hover:underline">
          Abrir catálogo en WhatsApp →
        </a>
      </p>

      <section className="mt-16">
        <p className="hud-label text-primary">Tienda</p>
        <h2 className="mt-2 text-4xl font-extrabold">Ya abrimos.</h2>
        <p className="mt-2 text-muted-foreground">Música digital, Arte y Viajes ya están abiertos: entra y gana XP. Lo demás llega pronto.</p>
        <div className="no-scrollbar -mx-4 mt-6 flex gap-3 overflow-x-auto px-4 pb-2 sm:grid sm:grid-cols-5 sm:overflow-visible">
          {COMING_SOON.map((c) => {
            const joined = s.waitlist.includes(c.id);
            return (
              <motion.a
                key={c.id}
                href={c.url}
                target={c.url ? "_blank" : undefined}
                rel={c.url ? "noreferrer" : undefined}
                role={c.url ? undefined : "button"}
                whileTap={{ scale: 0.94 }}
                whileHover={{ y: -4 }}
                onClick={() => game.joinWaitlist(c.id, c.name)}
                className={cn("glass flex cursor-pointer w-36 shrink-0 flex-col items-start gap-6 rounded-3xl p-4 text-left sm:w-auto", joined && "ring-1 ring-primary/50")}
              >
                <span className="text-3xl">{c.emoji}</span>
                <span>
                  <span className="block font-display text-base font-bold leading-tight">{c.name}</span>
                  <span className={cn("hud-label mt-2 block", joined ? "text-primary" : "text-muted-foreground")}>{c.url ? (joined ? "✓ Abierto · ver otra vez" : "Abrir +10 XP") : joined ? "✓ En la lista" : "Avísame +10 XP"}</span>
                </span>
              </motion.a>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function PlanCard({ plan, index, inCart }: { plan: Plan; index: number; inCart: boolean }) {
  const premium = plan.tone === "black";
  const gold = plan.tone === "gold";

  return (
    <motion.article
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, type: "spring", stiffness: 120, damping: 18 }}
      whileHover={{ y: -6 }}
      className={cn(
        "glass relative flex flex-col overflow-hidden rounded-[1.75rem] p-6",
        premium && "shadow-gold ring-1 ring-gold/40 sm:col-span-2 lg:col-span-1",
        gold && "ring-1 ring-gold/30",
      )}
    >
      {premium && <div className="grid-bg absolute inset-0 opacity-40" />}
      <div className="relative flex items-start justify-between">
        <PlanBadge tone={plan.tone} number={plan.number} />
        {premium && (
          <span className="bg-gold-gradient hud-label flex items-center gap-1 rounded-full px-2.5 py-1 text-gold-foreground">
            <Crown className="size-3" /> Máximo
          </span>
        )}
      </div>
      <h3 className={cn("relative mt-6 text-3xl font-extrabold", (premium || gold) && "text-gradient-gold")}>{plan.name}</h3>
      <p className="relative text-sm text-muted-foreground">{plan.tagline}</p>
      <p className="relative mt-5 font-display text-4xl font-extrabold">
        ${plan.priceMXN.toLocaleString("es-MX")}
        <span className="ml-1 font-mono text-xs font-bold text-muted-foreground">MXN</span>
      </p>
      <ul className="relative mt-5 flex flex-col gap-2 text-sm">
        {plan.perks.map((perk) => (
          <li key={perk} className="flex items-center gap-2">
            <Check className="size-4 shrink-0 text-primary" /> {perk}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <Sparkles className="size-4 shrink-0 text-gold" /> Misiones personalizadas en las 26 categorías
        </li>
      </ul>
      <p className="relative mt-4 flex w-fit items-center gap-1.5 rounded-full border border-gold/40 px-3 py-1 text-xs font-semibold text-gold">
        <CreditCard className="size-3.5" /> {PAYMENT_FACILITIES.title}
      </p>
      <div className="relative mt-auto pt-6">
        {inCart ? (
          <button
            onClick={() => {
              game.tap();
              setCartOpen(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-primary/50 py-3.5 font-mono text-xs font-bold tracking-widest text-primary"
          >
            <ShoppingBag className="size-4" /> EN TU CARRITO · VER
          </button>
        ) : (
          <motion.button
            whileTap={{ scale: 0.93 }}
            onClick={(e) => game.addToCart(plan.id, e.currentTarget.getBoundingClientRect())}
            className={cn(
              "shimmer-sweep flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-mono text-xs font-extrabold tracking-widest",
              premium || gold ? "bg-gold-gradient text-gold-foreground" : "bg-cta text-primary-foreground",
            )}
          >
            <Plus className="size-4" /> ELEGIR · {formatMXN(plan.priceMXN)}
          </motion.button>
        )}
      </div>
    </motion.article>
  );
}
