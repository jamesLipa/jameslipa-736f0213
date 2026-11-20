import { createFileRoute, Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { CreditCard, KeyRound, MessageCircle, Phone, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";

import { PlanBadge } from "@/components/app/PlanBadge";
import { CATEGORIES, CONTACT, PAYMENT_FACILITIES, getPlan } from "@/lib/game/data";
import { cartTotal, formatMXN, type CheckoutCustomer, type Purchase } from "@/lib/game/engine";
import { game, useGame, useGameHydrated } from "@/lib/game/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout | James Lipa Global Community" },
      { name: "description", content: "Completa tu registro y desbloquea tu llave de acceso a la comunidad global." },
      { property: "og:title", content: "Checkout | James Lipa Global Community" },
      { property: "og:description", content: "Completa tu registro y desbloquea tu llave de acceso." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckoutPage,
});

const schema = z.object({
  name: z.string().trim().min(2, "Escribe tu nombre").max(80),
  artistName: z.string().trim().max(80).optional(),
  email: z.string().trim().email("Email no válido").max(120),
  whatsapp: z.string().trim().regex(/^[+\d\s()-]{8,20}$/, "WhatsApp no válido"),
  instagram: z.string().trim().max(40).optional(),
  category: z.string().min(1, "Elige una categoría"),
  goal: z.string().trim().min(3, "Cuéntanos qué quieres construir").max(400),
});

const STEPS = ["Verificando tus datos", "Forjando tu llave de acceso", "Desbloqueando el universo"];

function CheckoutPage() {
  const s = useGame();
  const hydrated = useGameHydrated();
  const [phase, setPhase] = useState<"form" | "processing" | "done">("form");
  const [purchase, setPurchase] = useState<Purchase | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState<CheckoutCustomer>({ name: "", artistName: "", email: "", whatsapp: "", instagram: "", category: "", goal: "" });
  const [step, setStep] = useState(0);
  const { totalMXN, xp } = cartTotal(s.cart);

  useEffect(() => {
    if (phase !== "processing") return;
    setStep(0);
    const t1 = setTimeout(() => setStep(1), 750);
    const t2 = setTimeout(() => setStep(2), 1500);
    const t3 = setTimeout(() => {
      const p = game.checkout(form);
      if (p) {
        setPurchase(p);
        setPhase("done");
      } else setPhase("form");
    }, 2300);
    return () => [t1, t2, t3].forEach(clearTimeout);
  }, [phase, form]);

  const set = (k: keyof CheckoutCustomer) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(form);
    if (!r.success) {
      const errs: Record<string, string> = {};
      r.error.issues.forEach((i) => (errs[String(i.path[0])] = i.message));
      setErrors(errs);
      game.tap();
      return;
    }
    setErrors({});
    game.checkoutWhoosh();
    setPhase("processing");
  };

  if (phase === "done" && purchase) return <Success purchase={purchase} />;

  if (phase === "processing") {
    return (
      <div className="grid min-h-[75vh] place-items-center px-6">
        <div className="flex flex-col items-center text-center">
          <div className="relative grid size-48 place-items-center">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="absolute rounded-full border-2 border-transparent border-t-primary border-r-teal"
                style={{ inset: i * 18 }}
                animate={{ rotate: i % 2 ? -360 : 360 }}
                transition={{ repeat: Infinity, duration: 1.4 + i * 0.5, ease: "linear" }}
              />
            ))}
            <motion.div animate={{ scale: [1, 1.15, 1] }} transition={{ repeat: Infinity, duration: 1 }}>
              <KeyRound className="size-12 text-gold" />
            </motion.div>
          </div>
          <AnimatePresence mode="wait">
            <motion.p key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mt-8 font-display text-2xl font-bold">
              {STEPS[step]}…
            </motion.p>
          </AnimatePresence>
          <div className="mt-4 h-1.5 w-56 overflow-hidden rounded-full bg-muted">
            <motion.div className="bg-xp h-full" initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: 2.2, ease: "easeInOut" }} />
          </div>
        </div>
      </div>
    );
  }

  if (hydrated && s.cart.length === 0) {
    return (
      <div className="mx-auto grid min-h-[60vh] max-w-md place-items-center px-6 text-center">
        <div>
          <p className="text-5xl">🛸</p>
          <h1 className="mt-4 text-4xl font-extrabold">Tu carrito está vacío</h1>
          <p className="mt-2 text-muted-foreground">Elige tu concepto para continuar.</p>
          <Link to="/planes" onClick={() => game.tap()} className="bg-cta mt-6 inline-flex rounded-full px-7 py-3.5 font-mono text-xs font-bold tracking-widest text-primary-foreground">
            VER PLANES →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8">
      <p className="hud-label text-primary">Da el primer paso</p>
      <h1 className="mt-2 text-5xl font-extrabold">Checkout</h1>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_380px]">
        <motion.form initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit} noValidate className="glass order-2 flex flex-col gap-4 rounded-[1.75rem] p-5 md:order-1 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre" error={errors["name"]}>
              <input value={form.name} onChange={set("name")} autoComplete="name" className={inputCls} />
            </Field>
            <Field label="Nombre artístico (opcional)">
              <input value={form.artistName} onChange={set("artistName")} className={inputCls} />
            </Field>
            <Field label="Email" error={errors["email"]}>
              <input type="email" value={form.email} onChange={set("email")} autoComplete="email" className={inputCls} />
            </Field>
            <Field label="WhatsApp" error={errors["whatsapp"]}>
              <input type="tel" value={form.whatsapp} onChange={set("whatsapp")} autoComplete="tel" placeholder="+52 33…" className={inputCls} />
            </Field>
            <Field label="Instagram (opcional)">
              <input value={form.instagram} onChange={set("instagram")} placeholder="@" className={inputCls} />
            </Field>
            <Field label="Categoría" error={errors["category"]}>
              <select value={form.category} onChange={set("category")} className={inputCls}>
                <option value="">Selecciona…</option>
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="¿Qué quieres construir?" error={errors["goal"]}>
            <textarea value={form.goal} onChange={set("goal")} rows={3} className={cn(inputCls, "h-auto resize-none py-3")} />
          </Field>
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="submit"
            className="bg-cta shimmer-sweep mt-2 flex items-center justify-center gap-2 rounded-full py-4 font-mono text-sm font-extrabold tracking-widest text-primary-foreground shadow-glow"
          >
            <KeyRound className="size-4" /> CONFIRMAR REGISTRO · {formatMXN(totalMXN)}
          </motion.button>
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
            Tu llave de acceso se envía por WhatsApp o Instagram de James Lipa una vez completado el pago total de tu plan.
          </p>
        </motion.form>

        <motion.aside initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="order-1 md:order-2">
          <div className="glass rounded-[1.75rem] p-5 md:sticky md:top-24">
            <p className="hud-label text-muted-foreground">Tu pedido</p>
            <ul className="mt-4 flex flex-col gap-3">
              {s.cart.map((id) => {
                const p = getPlan(id);
                if (!p) return null;
                return (
                  <li key={id} className="flex items-center gap-3">
                    <PlanBadge tone={p.tone} number={p.number} className="size-10" />
                    <span className="flex-1 font-display font-bold">{p.name}</span>
                    <span className="font-mono text-sm">${p.priceMXN.toLocaleString("es-MX")}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-sm">
              <span className="text-muted-foreground">Recompensa</span>
              <span className="flex items-center gap-1 font-mono font-bold text-primary">
                <Sparkles className="size-3.5" /> +{xp} XP
              </span>
            </div>
            <div className="mt-2 flex items-end justify-between">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="font-display text-3xl font-extrabold">{formatMXN(totalMXN)}</span>
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-gold/40 p-3 text-xs">
              <CreditCard className="mt-0.5 size-4 shrink-0 text-gold" />
              <span>
                <span className="block font-semibold text-gold">{PAYMENT_FACILITIES.title}</span>
                <span className="text-muted-foreground">Al enviar tu registro por WhatsApp te compartimos las opciones de pago de tu plan.</span>
              </span>
            </div>
          </div>
        </motion.aside>
      </div>
    </div>
  );
}

const inputCls = "h-12 w-full rounded-xl border border-input bg-background/60 px-4 text-base outline-none transition-shadow focus:shadow-glow";

function Field({ label, error, children }: { label: string; error?: string | undefined; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="hud-label text-muted-foreground">{label}</span>
      {children}
      <AnimatePresence>
        {error && (
          <motion.span initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: [0, -4, 4, 0] }} exit={{ opacity: 0 }} className="text-xs text-destructive">
            {error}
          </motion.span>
        )}
      </AnimatePresence>
    </label>
  );
}

function Success({ purchase }: { purchase: Purchase }) {
  const names = purchase.items.map((id) => getPlan(id)?.name).filter(Boolean).join(", ");
  const c = purchase.customer;
  const message = [
    "Hola, yo quiero solicitar la llave de acceso para James Lipa | Global Community.",
    `Registro: ${purchase.id}`,
    `Concepto: ${names} — ${formatMXN(purchase.totalMXN)}`,
    `Nombre: ${c.name}${c.artistName ? ` (${c.artistName})` : ""}`,
    `Email: ${c.email}`,
    `WhatsApp: ${c.whatsapp}`,
    c.instagram ? `Instagram: ${c.instagram}` : "",
    `Categoría: ${c.category}`,
    `Quiero construir: ${c.goal}`,
    "Me interesa conocer las facilidades de pago disponibles.",
  ]
    .filter(Boolean)
    .join("\n");
  const wa = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(message)}`;

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col items-center justify-center px-6 py-10 text-center">
      <motion.div
        initial={{ scale: 0, rotate: -90 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 160, damping: 12 }}
        className="bg-gold-gradient relative grid size-28 place-items-center rounded-[2rem] shadow-gold"
      >
        <motion.div animate={{ rotate: [0, -20, 0] }} transition={{ delay: 0.6, duration: 0.6 }}>
          <KeyRound className="size-12 text-gold-foreground" />
        </motion.div>
        <motion.span
          className="absolute inset-0 rounded-[2rem] ring-2 ring-gold"
          initial={{ scale: 1, opacity: 1 }}
          animate={{ scale: 1.8, opacity: 0 }}
          transition={{ repeat: Infinity, duration: 1.8 }}
        />
      </motion.div>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="hud-label mt-8 text-primary">
        Pre-launch consolidado
      </motion.p>
      <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-2 text-6xl font-extrabold text-gradient-gold">
        ¡Ya estás dentro!
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="mt-3 text-muted-foreground">
        Tu registro <span className="font-mono text-foreground">{purchase.id}</span> quedó preparado. Envíalo por WhatsApp para completar tu pago y recibir tu llave.
      </motion.p>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="glass mt-6 w-full rounded-3xl p-4 text-left">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Concepto</span>
          <span className="font-semibold">{names}</span>
        </div>
        <div className="mt-2 flex justify-between text-sm">
          <span className="text-muted-foreground">Total</span>
          <span className="font-mono font-bold">{formatMXN(purchase.totalMXN)}</span>
        </div>
        <div className="mt-2 flex justify-between text-sm">
          <span className="text-muted-foreground">XP ganado</span>
          <span className="font-mono font-bold text-primary">+{purchase.xp} XP</span>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }} className="mt-6 flex w-full flex-col gap-3">
        <a href={wa} target="_blank" rel="noreferrer" onClick={() => game.tap()} className="bg-cta shimmer-sweep flex items-center justify-center gap-2 rounded-full py-4 font-mono text-sm font-extrabold tracking-widest text-primary-foreground shadow-glow">
          <MessageCircle className="size-4" /> ENVIAR POR WHATSAPP
        </a>
        <a href={`tel:${CONTACT.phone}`} className="flex items-center justify-center gap-2 rounded-full border border-border py-3.5 font-mono text-xs font-bold tracking-widest">
          <Phone className="size-4" /> LLAMAR A JAMES LIPA
        </a>
        <Link to="/categorias" onClick={() => game.tap()} className="mt-1 font-mono text-xs font-bold tracking-widest text-muted-foreground hover:text-foreground">
          SEGUIR EXPLORANDO →
        </Link>
      </motion.div>
    </div>
  );
}
