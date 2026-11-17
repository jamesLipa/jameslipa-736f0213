import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getCategory } from "@/lib/game/data";

const short = (max: number) => z.string().trim().max(max);

const inputSchema = z.object({
  slug: short(40),
  level: short(30),
  xp: z.number().int().min(0).max(10_000_000),
  streak: z.number().int().min(0).max(10_000),
  plans: z.array(short(60)).max(10),
  goal: short(400).nullable(),
  registeredCategory: short(60).nullable(),
  history: z.array(z.object({ title: short(80), answer: short(500) })).max(20),
  previous: z.array(short(80)).max(12),
});

export type RecommendInput = z.infer<typeof inputSchema>;

/** Recommends the next personalized micro task + mission for a category. */
export const recommendMissions = createServerFn({ method: "POST" })
  .inputValidator((input: RecommendInput) => inputSchema.parse(input))
  .handler(async ({ data }) => {
    const category = getCategory(data.slug);
    if (!category) return { ok: false as const, error: "Categoría no encontrada" };
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { ok: false as const, error: "Las misiones personalizadas no están disponibles por ahora." };
    const { generateRecommendation } = await import("./recommend.server");
    return generateRecommendation(
      {
        categoryName: category.name,
        categoryDescription: category.description,
        level: data.level,
        xp: data.xp,
        streak: data.streak,
        plans: data.plans,
        goal: data.goal,
        registeredCategory: data.registeredCategory,
        history: data.history,
        previous: data.previous,
      },
      apiKey,
    );
  });
