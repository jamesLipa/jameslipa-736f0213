import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Check, Heart } from "lucide-react";

import type { Category } from "@/lib/game/data";
import { categoryProgress } from "@/lib/game/engine";
import { game, useGame } from "@/lib/game/store";
import { cn } from "@/lib/utils";

export function CategoryCard({ category, className }: { category: Category; className?: string }) {
  const s = useGame();
  const { done, total } = categoryProgress(s, category.slug);
  const complete = done === total;
  const wishlisted = (s.wishlist ?? []).includes(category.slug);

  return (
    <motion.div whileHover={{ y: -6 }} whileTap={{ scale: 0.97 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} className={cn("relative", className)}>
      <Link
        to="/categorias/$slug"
        params={{ slug: category.slug }}
        onClick={() => game.tap()}
        className={cn(
          "group relative block aspect-[3/4] overflow-hidden rounded-2xl border border-border bg-surface",
          complete && "shadow-gold",
        )}
      >
        <img
          src={category.image}
          alt={category.name}
          loading="lazy"
          className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span className="glass rounded-full px-2 py-0.5 font-mono text-[0.65rem] font-bold">{String(category.number).padStart(2, "0")}</span>
        </div>
        {complete && (
          <span className="bg-gold-gradient absolute left-3 top-11 grid size-7 place-items-center rounded-full text-gold-foreground">
            <Check className="size-4" />
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-3">
          <h3 className="font-display text-lg font-bold leading-tight">{category.name}</h3>
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{category.description}</p>
          <div className="mt-3 flex items-center gap-1">
            {category.tasks.map((t) => (
              <span key={t.id} className={cn("h-1 flex-1 rounded-full", s.completed[t.id] ? "bg-xp" : "bg-foreground/15")} />
            ))}
          </div>
        </div>
      </Link>
      <motion.button
        whileTap={{ scale: 0.8 }}
        onClick={() => game.toggleWishlist(category.slug)}
        aria-label={wishlisted ? `Quitar ${category.name} de mi wishlist` : `Guardar ${category.name} en mi wishlist`}
        className={cn("glass absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full", wishlisted && "bg-gold-gradient text-gold-foreground shadow-gold")}
      >
        <Heart className={cn("size-4", wishlisted && "fill-current")} />
      </motion.button>
    </motion.div>
  );
}
