import { motion } from "motion/react";
import { Copy, Flame, MessageCircle, Share2 } from "lucide-react";
import { useState } from "react";

import { XpBar } from "@/components/app/XpBar";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CATEGORIES, getCategory } from "@/lib/game/data";
import { aiTasksFor, categoryProgress, dayKey, displayStreak, getLevelInfo, type GameState } from "@/lib/game/engine";
import { game, useGame } from "@/lib/game/store";
import { cn } from "@/lib/utils";

/** Category the player cares about most: the one chosen at registration, else the most advanced. */
export function focusCategorySlug(s: GameState): string | null {
  const registered = s.purchases.at(-1)?.customer.category;
  const bySignup = CATEGORIES.find((c) => c.name === registered);
  if (bySignup) return bySignup.slug;
  let best: { slug: string; done: number } | null = null;
  for (const c of CATEGORIES) {
    const done = categoryProgress(s, c.slug).done + aiTasksFor(s, c.slug).done.length;
    if (done > 0 && (!best || done > best.done)) best = { slug: c.slug, done };
  }
  return best?.slug ?? null;
}

export function ShareButton({ slug, className, label = "Compartir" }: { slug?: string | null; className?: string; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <motion.button
        whileTap={{ scale: 0.92 }}
        onClick={() => {
          game.tap();
          setOpen(true);
        }}
        className={cn("glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold", className)}
      >
        <Share2 className="size-3.5" /> {label}
      </motion.button>
      <ShareDialog key={slug ?? "general"} open={open} onOpenChange={setOpen} initialSlug={slug ?? null} />
    </>
  );
}

function ShareDialog({ open, onOpenChange, initialSlug }: { open: boolean; onOpenChange: (o: boolean) => void; initialSlug: string | null }) {
  const s = useGame();
  const [slug, setSlug] = useState<string | null>(initialSlug);
  const category = slug ? getCategory(slug) : undefined;
  const info = getLevelInfo(s.xp);
  const streak = displayStreak(s, dayKey(new Date()));
  const touched = CATEGORIES.filter((c) => categoryProgress(s, c.slug).done > 0 || aiTasksFor(s, c.slug).done.length > 0);
  const choices = initialSlug && !touched.some((c) => c.slug === initialSlug) ? [getCategory(initialSlug)!, ...touched] : touched;

  const base = category ? categoryProgress(s, category.slug) : null;
  const aiDone = category ? aiTasksFor(s, category.slug).done.length : s.aiTasks.filter((t) => s.completed[t.id]).length;
  const allBase = CATEGORIES.reduce((a, c) => a + categoryProgress(s, c.slug).done, 0);

  const url = typeof window === "undefined" ? "" : `${window.location.origin}${category ? `/categorias/${category.slug}` : "/"}`;
  const text = category
    ? `🔥 Voy avanzando en ${category.name}: ${base!.done}/${base!.total} micro tareas${aiDone ? ` + ${aiDone} ${aiDone === 1 ? "misión personalizada" : "misiones personalizadas"}` : ""}. Nivel ${info.current.name} con ${s.xp} XP en James Lipa | Global Community. ¡Únete y crea conmigo!`
    : `🚀 Soy nivel ${info.current.name} con ${s.xp} XP y ${allBase + aiDone} misiones completadas en James Lipa | Global Community. ¡Únete y crea conmigo!`;

  const nativeShare = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "James Lipa | Global Community", text, url });
        game.shared("¡Gracias por compartir tu avance!");
      } catch {
        /* user cancelled */
      }
    } else void copy();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      game.shared("Copiado. Pégalo donde quieras compartirlo");
    } catch {
      game.aiError("No se pudo copiar, intenta con WhatsApp");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-[2rem] border-border bg-surface p-5">
        <DialogTitle className="font-display text-2xl font-extrabold">Comparte tu avance</DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">Presume tu categoría y tu progreso.</DialogDescription>

        {choices.length > 0 && (
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
            <Chip on={!slug} onClick={() => setSlug(null)}>
              General
            </Chip>
            {choices.map((c) => (
              <Chip key={c.slug} on={slug === c.slug} onClick={() => setSlug(c.slug)}>
                {c.name}
              </Chip>
            ))}
          </div>
        )}

        <motion.div
          key={slug ?? "general"}
          initial={{ opacity: 0, scale: 0.94, rotate: -1.5 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 16 }}
          className="relative overflow-hidden rounded-3xl shadow-gold ring-1 ring-gold/40"
        >
          {category?.image ? <img src={category.image} alt="" className="absolute inset-0 size-full object-cover" /> : <div className="grid-bg absolute inset-0" />}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/75 to-background/20" />
          <div className="relative flex min-h-64 flex-col justify-end p-5">
            <p className="hud-label text-gold">James Lipa | Global Community</p>
            <p className="mt-1 font-display text-3xl font-extrabold leading-none">{category?.name ?? "Mi universo"}</p>
            <p className="mt-3 font-mono text-sm">
              <span className="text-gradient-mint font-bold">{info.current.name}</span> · {s.xp} XP
            </p>
            <XpBar progress={category && base ? base.done / base.total : info.progress} className="mt-2" />
            <div className="mt-3 flex flex-wrap gap-2 font-mono text-xs">
              <span className="rounded-full bg-background/60 px-2.5 py-1">
                {category && base ? `${base.done}/${base.total} micro tareas` : `${allBase} micro tareas`}
              </span>
              {aiDone > 0 && <span className="rounded-full bg-background/60 px-2.5 py-1 text-gold">✨ {aiDone} {aiDone === 1 ? "personalizada" : "personalizadas"}</span>}
              {streak > 0 && (
                <span className="flex items-center gap-1 rounded-full bg-background/60 px-2.5 py-1">
                  <Flame className="size-3 text-gold" /> {streak} {streak === 1 ? "día" : "días"}
                </span>
              )}
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-3 gap-2">
          <ShareAction onClick={nativeShare} icon={<Share2 className="size-4" />} label="Compartir" primary />
          <ShareAction
            href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}
            onClick={() => game.shared("Abriendo WhatsApp…")}
            icon={<MessageCircle className="size-4" />}
            label="WhatsApp"
          />
          <ShareAction onClick={copy} icon={<Copy className="size-4" />} label="Copiar" />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={() => {
        game.tap();
        onClick();
      }}
      className={cn("shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold", on ? "bg-cta text-primary-foreground" : "glass text-muted-foreground")}
    >
      {children}
    </button>
  );
}

function ShareAction({ onClick, href, icon, label, primary }: { onClick: () => void; href?: string; icon: React.ReactNode; label: string; primary?: boolean }) {
  const cls = cn(
    "flex flex-col items-center gap-1 rounded-2xl py-3 font-mono text-[0.65rem] font-bold tracking-widest",
    primary ? "bg-cta text-primary-foreground shadow-glow" : "border border-border",
  );
  if (href)
    return (
      <a href={href} target="_blank" rel="noreferrer" onClick={onClick} className={cls}>
        {icon}
        {label.toUpperCase()}
      </a>
    );
  return (
    <motion.button whileTap={{ scale: 0.92 }} onClick={onClick} className={cls}>
      {icon}
      {label.toUpperCase()}
    </motion.button>
  );
}
