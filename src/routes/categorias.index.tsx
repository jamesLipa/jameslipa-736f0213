import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { Search } from "lucide-react";
import { useState } from "react";

import { CategoryCard } from "@/components/app/CategoryCard";
import { CATEGORIES, GROUPS, type CategoryGroup } from "@/lib/game/data";
import { game, useGame } from "@/lib/game/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/categorias/")({
  head: () => ({
    meta: [
      { title: "26 Categorías activas | James Lipa Global Community" },
      { name: "description", content: "Explora las 26 categorías activas y completa micro tareas para ganar XP y subir de nivel." },
      { property: "og:title", content: "26 Categorías activas | James Lipa" },
      { property: "og:description", content: "26 caminos para transformar tus ideas en proyectos reales." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CategoriesPage,
});

function CategoriesPage() {
  const [group, setGroup] = useState<CategoryGroup | "all">("all");
  const [q, setQ] = useState("");
  const s = useGame();
  const list = CATEGORIES.filter(
    (c) => (group === "all" || c.group === group) && c.name.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const started = CATEGORIES.filter((c) => c.tasks.some((t) => s.completed[t.id])).length;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <p className="hud-label text-primary">26 categorías · {started} en progreso</p>
      <h1 className="mt-2 text-5xl font-extrabold sm:text-6xl">Explora tu universo.</h1>
      <p className="mt-2 max-w-lg text-muted-foreground">26 caminos para transformar tus ideas en proyectos reales. Cada una tiene 4 micro tareas iniciales y un recorrido de 365 misiones.</p>

      <div className="glass mt-6 flex items-center gap-2 rounded-full px-4">
        <Search className="size-4 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar categoría…"
          className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>

      <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4">
        {GROUPS.map((g) => {
          const count = g.id === "all" ? CATEGORIES.length : CATEGORIES.filter((c) => c.group === g.id).length;
          const active = group === g.id;
          return (
            <button
              key={g.id}
              onClick={() => {
                game.tap();
                setGroup(g.id);
              }}
              className={cn(
                "relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                active ? "text-primary-foreground" : "border border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {active && <motion.span layoutId="group-pill" className="bg-cta absolute inset-0 rounded-full" transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
              <span className="relative">
                {g.label} ({count})
              </span>
            </button>
          );
        })}
      </div>

      <motion.div layout className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {list.map((c, i) => (
            <motion.div
              key={c.slug}
              layout
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: Math.min(i * 0.03, 0.3) }}
            >
              <CategoryCard category={c} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
      {list.length === 0 && <p className="mt-10 text-center text-muted-foreground">No encontramos esa categoría.</p>}
    </div>
  );
}
