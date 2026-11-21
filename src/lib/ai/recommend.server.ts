import { createOpenAI } from "@ai-sdk/openai";
import { APICallError, Output, jsonSchema, streamText } from "ai";

import type { AiRecommendation } from "@/lib/game/engine";

import { createLovableAiGatewayRunIdFetch } from "./run-id.server";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1";
const MODEL = "openai/gpt-6.1-sol";

export type RecommendContext = {
  categoryName: string;
  categoryDescription: string;
  level: {
    number: number;
    name: string;
    next: string | null;
    xpToNext: number;
    focus: string;
    brief: string;
    microMinutes: [number, number];
    missionMinutes: [number, number];
    steps: number;
  };
  xp: number;
  streak: number;
  plans: string[];
  goal: string | null;
  registeredCategory: string | null;
  history: { title: string; answer: string }[];
  previous: string[];
};

export type RecommendResult = { ok: true; recommendation: AiRecommendation } | { ok: false; error: string };

const schema = jsonSchema<AiRecommendation>({
  type: "object",
  additionalProperties: false,
  required: ["reason", "microTask", "mission"],
  properties: {
    reason: { type: "string" },
    microTask: {
      type: "object",
      additionalProperties: false,
      required: ["title", "prompt", "minutes"],
      properties: { title: { type: "string" }, prompt: { type: "string" }, minutes: { type: "number" } },
    },
    mission: {
      type: "object",
      additionalProperties: false,
      required: ["title", "prompt", "steps", "minutes"],
      properties: {
        title: { type: "string" },
        prompt: { type: "string" },
        steps: { type: "array", items: { type: "string" } },
        minutes: { type: "number" },
      },
    },
  },
});

const INSTRUCTIONS = `Eres el coach creativo de "James Lipa | Global Community", una comunidad para crear proyectos reales en 26 categorías.
Tu trabajo: recomendar la SIGUIENTE micro tarea y la SIGUIENTE misión que esta persona puede completar ahora en la categoría indicada, diseñadas para su NIVEL actual.
Cada nivel debe sentirse único y distinto al anterior:
- Nivel 1 EXPLORER (Descubrir): explorar, referentes, primera idea. Fácil y cálido.
- Nivel 2 CREATOR (Crear): producir la primera pieza o prototipo.
- Nivel 3 BUILDER (Construir): estructura, proceso, oferta, presupuesto.
- Nivel 4 LAUNCHER (Lanzar): salir al mundo, primeros clientes o público, feedback real.
- Nivel 5 VISIONARY (Escalar): crecimiento, alianzas, métricas, marca.
- Nivel 6 LEGEND (Trascender): liderazgo, mentoría, alto impacto, legado.
La dificultad, la ambición y el vocabulario deben subir con el nivel. Nunca propongas algo de un nivel inferior al actual.
Reglas:
- Escribe en español de México, cercano, motivador y concreto. Tutea.
- Todo debe ser específico de la categoría y construir sobre las respuestas previas de la persona (cítalas o amplíalas). Nada genérico.
- microTask: algo corto que se responde por escrito en pocas líneas, dentro del rango de minutos indicado para su nivel. Título de máximo 6 palabras. prompt: una instrucción clara de máximo 220 caracteres.
- mission: un paso más ambicioso con un resultado tangible, dentro del rango de minutos de su nivel. Título de máximo 6 palabras. prompt de máximo 220 caracteres. steps: exactamente el número de pasos indicado para su nivel (máximo 90 caracteres cada uno).
- minutes: número entero de minutos estimados.
- reason: una sola frase (máximo 160 caracteres) que explique por qué esto es lo siguiente para la persona, mencionando su nivel y su avance.
- No repitas títulos ni ideas de la lista de recomendaciones previas.
- No menciones XP, puntos, precios, pagos ni a la IA.`;

function describe(ctx: RecommendContext): string {
  const lines = [
    `Categoría: ${ctx.categoryName} — ${ctx.categoryDescription}`,
    `Nivel actual: ${String(ctx.level.number).padStart(2, "0")} ${ctx.level.name} — enfoque "${ctx.level.focus}" (${ctx.xp} XP)`,
    `Qué significa este nivel: ${ctx.level.brief}`,
    ctx.level.next ? `Le faltan ${ctx.level.xpToNext} XP para llegar a ${ctx.level.next}.` : "Ya está en el nivel máximo.",
    `Micro tarea: ${ctx.level.microMinutes[0]} a ${ctx.level.microMinutes[1]} minutos. Misión: ${ctx.level.missionMinutes[0]} a ${ctx.level.missionMinutes[1]} minutos con exactamente ${ctx.level.steps} pasos.`,
    `Racha actual: ${ctx.streak} días`,
    `Plan(es) de registro: ${ctx.plans.join(", ") || "ninguno"}`,
    ctx.registeredCategory ? `Categoría que eligió al registrarse: ${ctx.registeredCategory}` : "",
    ctx.goal ? `Lo que quiere construir: ${ctx.goal}` : "",
    "",
    "Tareas que ya completó en esta categoría (título → su respuesta):",
    ...(ctx.history.length ? ctx.history.map((h) => `- ${h.title} → ${h.answer}`) : ["- Aún ninguna"]),
    "",
    "Recomendaciones previas (no repetir):",
    ...(ctx.previous.length ? ctx.previous.map((p) => `- ${p}`) : ["- Ninguna"]),
  ];
  return lines.filter((l, i, arr) => l !== "" || arr[i - 1] !== "").join("\n");
}

function friendlyError(error: unknown): string {
  let e: unknown = error;
  for (let i = 0; i < 4 && e; i++) {
    if (APICallError.isInstance(e)) {
      const status = e.statusCode;
      if (status === 402) return "Las misiones personalizadas están en pausa por ahora. Intenta más tarde.";
      if (status === 429) return "Hay muchas solicitudes en este momento. Intenta de nuevo en un minuto.";
      if (status === 403) return "No pudimos generar esta recomendación. Intenta más tarde.";
      break;
    }
    e = (e as { cause?: unknown }).cause;
  }
  return "No pudimos generar tus misiones. Intenta de nuevo.";
}

export async function generateRecommendation(ctx: RecommendContext, apiKey: string): Promise<RecommendResult> {
  const runIdFetch = createLovableAiGatewayRunIdFetch();
  const provider = createOpenAI({
    baseURL: GATEWAY_URL,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });
  let streamError: unknown = null;
  try {
    const result = streamText({
      model: provider.responses(MODEL),
      instructions: INSTRUCTIONS,
      messages: [{ role: "user", content: describe(ctx) }],
      output: Output.object({ schema }),
      maxRetries: 0,
      onError: ({ error }) => {
        streamError = error;
      },
      providerOptions: {
        openai: {
          forceReasoning: true,
          reasoningEffort: "low",
          reasoningSummary: "auto",
          store: false,
          include: ["reasoning.encrypted_content"],
        },
      },
    });
    const recommendation = await result.output;
    if (!recommendation?.microTask || !recommendation?.mission) {
      return { ok: false, error: "No pudimos generar tus misiones. Intenta de nuevo." };
    }
    return { ok: true, recommendation };
  } catch (error) {
    console.error("[recommend] AI gateway error", streamError ?? error);
    return { ok: false, error: friendlyError(streamError ?? error) };
  }
}
