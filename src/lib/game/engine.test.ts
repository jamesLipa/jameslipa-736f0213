import { describe, expect, it } from "vitest";

import { CATEGORIES, PLANS } from "./data";
import {
  INITIAL_STATE,
  addToCart,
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
