import { useSyncExternalStore } from "react";
import { toast } from "sonner";

import { getPlan } from "./data";
import * as engine from "./engine";
import { GameError, INITIAL_STATE, type AiRecommendation, type CheckoutCustomer, type GameState, type Outcome } from "./engine";
import { confettiBurst, emitFx } from "./fx";
import { play, setSoundEnabled, vibrate } from "./sound";

const STORAGE_KEY = "jl-global-community-v1";

let state: GameState = INITIAL_STATE;
let hydrated = false;
const subs = new Set<() => void>();

function emit() {
  subs.forEach((s) => s());
}

function setState(next: GameState) {
  state = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked */
  }
  emit();
}

function subscribe(cb: () => void) {
  subs.add(cb);
  return () => {
    subs.delete(cb);
  };
}

export function hydrateGame() {
  if (hydrated) return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) state = { ...INITIAL_STATE, ...(JSON.parse(raw) as Partial<GameState>) };
  } catch {
    state = INITIAL_STATE;
  }
  hydrated = true;
  setSoundEnabled(state.soundOn);
  emit();
}

/** Current progress snapshot (for account sync). */
export function getGameState(): GameState {
  return state;
}

export function isGameHydrated(): boolean {
  return hydrated;
}

/** Listens to every progress change (used to save progress to the account). */
export function onGameChange(cb: (s: GameState) => void): () => void {
  const listener = () => cb(state);
  subs.add(listener);
  return () => {
    subs.delete(listener);
  };
}

/** Replaces progress with the account's copy (after sign-in) without effects. */
export function replaceGameState(next: GameState) {
  setState({ ...INITIAL_STATE, ...next });
  setSoundEnabled(state.soundOn);
}

export function useGame(): GameState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL_STATE,
  );
}

export function useGameHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => hydrated,
    () => false,
  );
}

function celebrate(outcome: Outcome, label?: string, origin?: { x: number; y: number }) {
  if (outcome.gained > 0) {
    play("xp");
    emitFx({ type: "xp", amount: outcome.gained, label, x: origin?.x, y: origin?.y });
  }
  if (outcome.streakBonus > 0) {
    setTimeout(() => {
      toast(`🔥 Racha de ${outcome.state.streak} días`, { description: `+${outcome.streakBonus} XP extra por mantener tu racha` });
    }, 500);
  }
  outcome.newAchievements.forEach((a, i) => {
    setTimeout(() => {
      play("unlock");
      emitFx({ type: "achievement", achievement: a });
    }, 900 + i * 900);
  });
  if (outcome.leveledUp) {
    const level = outcome.leveledUp;
    setTimeout(() => {
      play("levelUp");
      vibrate([30, 40, 30, 40, 80]);
      emitFx({ type: "levelUp", level });
      void confettiBurst("big");
    }, 700);
  }
}

function fail(e: unknown) {
  play("error");
  vibrate(60);
  toast.error(e instanceof GameError ? e.message : "Algo salió mal, intenta de nuevo");
}

export const game = {
  completeTask(taskId: string, answer: string, origin?: { x: number; y: number }): boolean {
    try {
      const outcome = engine.completeTask(state, taskId, answer, new Date());
      setState(outcome.state);
      vibrate(25);
      void confettiBurst("small", origin ? { x: origin.x / window.innerWidth, y: origin.y / window.innerHeight } : undefined);
      celebrate(outcome, "Misión completa", origin);
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  },

  completeAnnualMission(taskId: string, answer: string, origin?: { x: number; y: number }): boolean {
    try {
      const outcome = engine.completeAnnualMission(state, taskId, answer, new Date());
      setState(outcome.state);
      vibrate([20, 35, 20]);
      void confettiBurst("small", origin ? { x: origin.x / window.innerWidth, y: origin.y / window.innerHeight } : undefined);
      celebrate(outcome, "Reto 365", origin);
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  },

  completeAiTask(taskId: string, answer: string, origin?: { x: number; y: number }): boolean {
    try {
      const outcome = engine.completeAiTask(state, taskId, answer, new Date());
      setState(outcome.state);
      vibrate([20, 40, 20]);
      void confettiBurst("gold", undefined);
      celebrate(outcome, "Misión personalizada", origin);
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  },

  saveRecommendation(slug: string, rec: AiRecommendation): boolean {
    try {
      setState(engine.addAiRecommendation(state, slug, rec, new Date()));
      play("unlock");
      vibrate([15, 30, 15]);
      void confettiBurst("small");
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  },

  aiError(message: string) {
    play("error");
    vibrate(60);
    toast.error(message);
  },

  shared(message: string) {
    play("add");
    vibrate([15, 30, 15]);
    toast.success(message);
  },

  addToCart(planId: string, from?: DOMRect) {
    try {
      const { state: next, added } = engine.addToCart(state, planId);
      const plan = getPlan(planId);
      if (!added) {
        play("tap");
        toast("Ya está en tu carrito", { description: plan?.name });
        return;
      }
      setState(next);
      play("add");
      vibrate([15, 30, 15]);
      if (from) emitFx({ type: "fly", from, label: plan?.name ?? "" });
      setTimeout(() => emitFx({ type: "cartBump" }), from ? 650 : 0);
    } catch (e) {
      fail(e);
    }
  },

  removeFromCart(planId: string) {
    setState(engine.removeFromCart(state, planId));
    play("remove");
    vibrate(12);
  },

  checkout(customer: CheckoutCustomer) {
    try {
      const outcome = engine.checkout(state, customer, new Date());
      setState(outcome.state);
      play("purchase");
      vibrate([40, 60, 40, 60, 120]);
      void confettiBurst("gold");
      celebrate({ ...outcome, gained: 0 });
      setTimeout(() => emitFx({ type: "xp", amount: outcome.gained, label: "Registro completo" }), 400);
      return outcome.purchase;
    } catch (e) {
      fail(e);
      return null;
    }
  },

  claimWelcome() {
    const outcome = engine.claimWelcome(state, new Date());
    setState(outcome.state);
    play("intro");
    vibrate([20, 50, 20]);
    setTimeout(() => celebrate(outcome, "Bienvenid@ al universo"), 900);
  },

  joinWaitlist(id: string, name: string) {
    const outcome = engine.joinWaitlist(state, id, new Date());
    if (outcome.gained === 0) {
      play("tap");
      toast("Ya estás en la lista", { description: name });
      return;
    }
    setState(outcome.state);
    toast.success(`Te avisaremos de ${name}`);
    celebrate(outcome, "Lista de espera");
  },

  toggleWishlist(slug: string) {
    try {
      const result = engine.toggleWishlist(state, slug);
      setState(result.state);
      play(result.wishlisted ? "add" : "remove");
      vibrate(result.wishlisted ? [15, 30, 15] : 12);
      toast.success(result.wishlisted ? "Guardada en tu wishlist" : "Salió de tu wishlist");
      if (result.wishlisted) void confettiBurst("small");
    } catch (e) {
      fail(e);
    }
  },

  restoreStreak() {
    try {
      setState(engine.restoreStreak(state, engine.dayKey(new Date())));
      play("unlock");
      vibrate([25, 40, 25]);
      void confettiBurst("gold");
      toast.success("🔥 Tu racha fue recuperada", { description: "Completa una misión hoy para continuarla." });
    } catch (e) {
      fail(e);
    }
  },

  toggleSound() {
    const soundOn = !state.soundOn;
    setSoundEnabled(soundOn);
    setState({ ...state, soundOn });
    if (soundOn) play("unlock");
  },

  resetProgress() {
    setState({ ...INITIAL_STATE, soundOn: state.soundOn, introSeen: true });
    play("remove");
  },

  tap() {
    play("tap");
  },

  accountLinked(message: string) {
    play("unlock");
    vibrate([20, 40, 20]);
    void confettiBurst("small");
    toast.success(message);
  },

  /** Clears this device's copy after signing out, so the next person starts clean. */
  signedOut() {
    setState({ ...INITIAL_STATE, soundOn: state.soundOn, introSeen: true });
    play("remove");
  },

  checkoutWhoosh() {
    play("checkout");
    vibrate(20);
  },
};
