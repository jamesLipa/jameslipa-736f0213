import { describe, expect, it } from "vitest";

import { CATEGORIES, PLANS } from "./data";
import {
  AI_MICRO_XP,
  INITIAL_STATE,
  addAiRecommendation,
  mergeProgress,
  hasProgress,
  aiTasksOutdated,
  levelMissionStyle,
  addToCart,
  aiTasksFor,
  completeAiTask,
  hasRegistration,
  cartTotal,
  checkout,
  completeTask,
  displayStreak,
  getLevelInfo,
  isTaskUnlocked,
  type CheckoutCustomer,
} from "./engine";

const customer: CheckoutCustomer = { name: "Ana", email: "ana@mail.com", whatsapp: "+52 33 1234 5678", category: "Música", goal: "Mi primer EP" };
const day = (d: number) => new Date(2026, 10, d, 12);

describe("catálogo", () => {
  it("tiene 26 categorías activas con 4 micro tareas cada una", () => {
    expect(CATEGORIES).toHaveLength(26);
    CATEGORIES.forEach((c) => expect(c.tasks).toHaveLength(4));
  });

  it("tiene los precios de los planes conocidos", () => {
    expect(PLANS.map((p) => [p.name, p.priceMXN])).toEqual([
      ["Probadita", 2999],
      ["LUNA by James Lipa", 3999],
      ["GOLDESSENCE", 4200],
      ["GREENESSENCE", 5999],
      ["BLACKESSENCE", 15999],
    ]);
  });
});

describe("niveles", () => {
  it("nivel 01 Explorer empieza en 0 y el nivel 02 llega a los 680 XP", () => {
    expect(getLevelInfo(0).current.level).toBe(1);
    expect(getLevelInfo(679).current.level).toBe(1);
    expect(getLevelInfo(680).current.level).toBe(2);
    expect(getLevelInfo(380).next?.minXp).toBe(680);
  });
});

describe("micro tareas", () => {
  it("la tarea 2 está bloqueada hasta completar la 1", () => {
    expect(isTaskUnlocked(INITIAL_STATE, "musica:1")).toBe(true);
    expect(isTaskUnlocked(INITIAL_STATE, "musica:2")).toBe(false);
    const { state } = completeTask(INITIAL_STATE, "musica:1", "Soy productor", day(1));
    expect(isTaskUnlocked(state, "musica:2")).toBe(true);
  });

  it("completar una tarea da su XP y no se puede repetir", () => {
    const { state, gained } = completeTask(INITIAL_STATE, "musica:1", "Soy productor", day(1));
    expect(gained).toBe(20);
    expect(state.xp).toBe(20);
    expect(() => completeTask(state, "musica:1", "otra vez", day(1))).toThrow();
  });
});

describe("rachas", () => {
  it("sube con días consecutivos y da XP extra desde el día 2", () => {
    let s = completeTask(INITIAL_STATE, "arte:1", "uno", day(1)).state;
    const second = completeTask(s, "arte:2", "dos", day(2));
    expect(second.state.streak).toBe(2);
    expect(second.streakBonus).toBe(20);
    expect(second.gained).toBe(30 + 20);
    s = second.state;
    const sameDay = completeTask(s, "arte:3", "tres", day(2));
    expect(sameDay.streakBonus).toBe(0);
  });

  it("se reinicia si pasa un día sin actividad", () => {
    const s = completeTask(INITIAL_STATE, "arte:1", "uno", day(1)).state;
    expect(displayStreak(s, "2026-11-02")).toBe(1);
    expect(displayStreak(s, "2026-11-03")).toBe(0);
    expect(completeTask(s, "arte:2", "dos", day(3)).state.streak).toBe(1);
  });
});

describe("carrito y checkout", () => {
  it("cada plan entra una sola vez al carrito", () => {
    const a = addToCart(INITIAL_STATE, "probadita").state;
    const b = addToCart(a, "probadita");
    expect(b.added).toBe(false);
    expect(b.state.cart).toEqual(["probadita"]);
  });

  it("el total suma precios en MXN y el checkout da el XP del plan y vacía el carrito", () => {
    let s = addToCart(INITIAL_STATE, "probadita").state;
    s = addToCart(s, "goldessence").state;
    expect(cartTotal(s.cart)).toEqual({ totalMXN: 7199, xp: 750 });
    const out = checkout(s, customer, day(5));
    expect(out.state.cart).toEqual([]);
    expect(out.state.xp).toBe(750);
    expect(out.leveledUp?.level).toBe(2);
    expect(out.state.achievements).toContain("first-purchase");
  });

  it("no se puede hacer checkout con el carrito vacío", () => {
    expect(() => checkout(INITIAL_STATE, customer, day(5))).toThrow();
  });
});

describe("misiones personalizadas", () => {
  const rec = {
    reason: "Ya definiste tu sonido",
    microTask: { title: "Tu primer beat", prompt: "Describe el beat", minutes: 10 },
    mission: { title: "Demo de 30 segundos", prompt: "Graba una demo", steps: ["Uno", "Dos", "Tres"], minutes: 30 },
  };
  const registered = () => {
    const s = addToCart(INITIAL_STATE, "probadita").state;
    return checkout(s, customer, day(5)).state;
  };

  it("solo se desbloquean después de completar un registro", () => {
    expect(hasRegistration(INITIAL_STATE)).toBe(false);
    expect(() => addAiRecommendation(INITIAL_STATE, "musica", rec, day(6))).toThrow();
    expect(hasRegistration(registered())).toBe(true);
  });

  it("dan más XP que las micro tareas base: 80 la micro tarea extra y 150 la misión", () => {
    const s = addAiRecommendation(registered(), "musica", rec, day(6));
    const { pending } = aiTasksFor(s, "musica");
    expect(pending.map((t) => [t.kind, t.xp])).toEqual([["micro", 80], ["mision", 150]]);
    const maxBase = Math.max(...CATEGORIES.flatMap((c) => c.tasks.map((t) => t.xp)));
    expect(AI_MICRO_XP).toBeGreaterThan(maxBase);
    const before = s.xp;
    const out = completeAiTask(s, pending[1]!.id, "Grabé mi demo", day(6));
    expect(out.state.xp - before).toBe(150 + out.streakBonus);
    expect(out.state.achievements).toContain("ai-first");
  });

  it("cada categoría guarda sus propias misiones y el progreso completado se conserva", () => {
    let s = addAiRecommendation(registered(), "musica", rec, day(6));
    s = addAiRecommendation(s, "arte", rec, day(6));
    const done = completeAiTask(s, aiTasksFor(s, "musica").pending[0]!.id, "Listo", day(6)).state;
    const refreshed = addAiRecommendation(done, "musica", rec, day(7));
    expect(aiTasksFor(refreshed, "musica").done).toHaveLength(1);
    expect(aiTasksFor(refreshed, "musica").pending).toHaveLength(2);
    expect(aiTasksFor(refreshed, "arte").pending).toHaveLength(2);
  });
});

describe("misiones según el nivel", () => {
  const rec = {
    reason: "Siguiente paso",
    microTask: { title: "Micro", prompt: "Haz algo", minutes: 1 },
    mission: { title: "Misión", prompt: "Haz algo grande", steps: ["1", "2", "3", "4", "5", "6"], minutes: 500 },
  };
  const registeredWithXp = (xp: number) => {
    const s = checkout(addToCart(INITIAL_STATE, "probadita").state, customer, day(5)).state;
    return { ...s, xp };
  };

  it("cada nivel tiene su propio enfoque", () => {
    const focuses = [1, 2, 3, 4, 5, 6].map((l) => levelMissionStyle(l).focus);
    expect(new Set(focuses).size).toBe(6);
  });

  it("las misiones guardan el nivel y respetan el tiempo y pasos de ese nivel", () => {
    const explorer = aiTasksFor(addAiRecommendation(registeredWithXp(0), "musica", rec, day(6)), "musica").pending;
    expect(explorer.map((t) => t.level)).toEqual([1, 1]);
    expect(explorer[0]!.minutes).toBe(5);
    expect(explorer[1]!.minutes).toBe(25);
    expect(explorer[1]!.steps).toHaveLength(3);

    const legend = aiTasksFor(addAiRecommendation(registeredWithXp(9000), "musica", rec, day(6)), "musica").pending;
    expect(legend.map((t) => t.level)).toEqual([6, 6]);
    expect(legend[1]!.minutes).toBe(90);
    expect(legend[1]!.steps).toHaveLength(5);
  });

  it("al subir de nivel, las misiones pendientes se marcan para renovarse", () => {
    const s = addAiRecommendation(registeredWithXp(0), "musica", rec, day(6));
    expect(aiTasksOutdated(s, "musica")).toBe(false);
    expect(aiTasksOutdated({ ...s, xp: 680 }, "musica")).toBe(true);
  });
});

describe("cuenta: unir progreso del equipo con la cuenta", () => {
  const withTask = (id: string, xp: number, day: string) => ({ ...INITIAL_STATE, xp, completed: { [id]: day }, answers: { [id]: "resp" }, lastActiveDay: day, streak: 1, bestStreak: 1 });

  it("no se pierde ninguna tarea, respuesta ni registro de ninguno de los dos lados", () => {
    const device = { ...withTask("musica:1", 40, "2026-11-20"), purchases: [] };
    const account = checkout(addToCart(withTask("arte:1", 300, "2026-11-19"), "probadita").state, customer, day(5)).state;
    const merged = mergeProgress(device, account);
    expect(Object.keys(merged.completed).sort()).toEqual(["arte:1", "musica:1"]);
    expect(merged.answers["musica:1"]).toBe("resp");
    expect(merged.purchases).toHaveLength(1);
  });

  it("el XP toma el valor más alto, sin sumarse dos veces", () => {
    const merged = mergeProgress(withTask("a", 40, "2026-11-20"), withTask("a", 900, "2026-11-20"));
    expect(merged.xp).toBe(900);
  });

  it("el sonido es preferencia del equipo y una cuenta vacía no tiene progreso", () => {
    const merged = mergeProgress({ ...INITIAL_STATE, soundOn: false }, { ...INITIAL_STATE, soundOn: true });
    expect(merged.soundOn).toBe(false);
    expect(hasProgress(INITIAL_STATE)).toBe(false);
    expect(hasProgress(withTask("a", 10, "2026-11-20"))).toBe(true);
  });
});
