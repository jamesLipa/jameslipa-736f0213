import { ACHIEVEMENTS, CATEGORIES, LEVELS, findTask, getPlan, type Achievement, type Level } from "./data";

export type Purchase = {
  id: string;
  items: string[];
  totalMXN: number;
  xp: number;
  date: string;
  customer: CheckoutCustomer;
};

export type CheckoutCustomer = {
  name: string;
  artistName?: string;
  email: string;
  whatsapp: string;
  instagram?: string;
  category: string;
  goal: string;
};

export type GameState = {
  version: 1;
  xp: number;
  completed: Record<string, string>;
  answers: Record<string, string>;
  streak: number;
  bestStreak: number;
  lastActiveDay: string | null;
  cart: string[];
  purchases: Purchase[];
  achievements: string[];
  waitlist: string[];
  soundOn: boolean;
  introSeen: boolean;
};

export const INITIAL_STATE: GameState = {
  version: 1,
  xp: 0,
  completed: {},
  answers: {},
  streak: 0,
  bestStreak: 0,
  lastActiveDay: null,
  cart: [],
  purchases: [],
  achievements: [],
  waitlist: [],
  soundOn: true,
  introSeen: false,
};

export const WELCOME_XP = 20;
export const WAITLIST_XP = 10;
export const STREAK_BONUS_PER_DAY = 10;
export const STREAK_BONUS_CAP_DAYS = 5;

/** Local calendar day, YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function daysBetween(from: string, to: string): number {
  const [y1 = 0, m1 = 1, d1 = 1] = from.split("-").map(Number);
  const [y2 = 0, m2 = 1, d2 = 1] = to.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

export type LevelInfo = {
  current: Level;
  next: Level | null;
  progress: number;
  xpIntoLevel: number;
  xpForLevel: number;
};

export function getLevelInfo(xp: number): LevelInfo {
  let idx = 0;
  LEVELS.forEach((l, i) => {
    if (xp >= l.minXp) idx = i;
  });
  const current = LEVELS[idx] ?? LEVELS[0]!;
  const next = LEVELS[idx + 1] ?? null;
  if (!next) return { current, next, progress: 1, xpIntoLevel: xp - current.minXp, xpForLevel: 0 };
  const xpForLevel = next.minXp - current.minXp;
  const xpIntoLevel = xp - current.minXp;
  return { current, next, progress: Math.min(1, xpIntoLevel / xpForLevel), xpIntoLevel, xpForLevel };
}

/** Streak shown to the user today: it survives until the end of the day after the last activity. */
export function displayStreak(state: GameState, today: string): number {
  if (!state.lastActiveDay) return 0;
  const gap = daysBetween(state.lastActiveDay, today);
  return gap <= 1 ? state.streak : 0;
}

function registerActivity(state: GameState, today: string): { state: GameState; firstToday: boolean } {
  if (state.lastActiveDay === today) return { state, firstToday: false };
  const gap = state.lastActiveDay ? daysBetween(state.lastActiveDay, today) : Infinity;
  const streak = gap === 1 ? state.streak + 1 : 1;
  return {
    state: { ...state, streak, bestStreak: Math.max(state.bestStreak, streak), lastActiveDay: today },
    firstToday: true,
  };
}

export function streakBonusFor(streak: number): number {
  if (streak < 2) return 0;
  return Math.min(streak, STREAK_BONUS_CAP_DAYS) * STREAK_BONUS_PER_DAY;
}

export function isTaskUnlocked(state: GameState, taskId: string): boolean {
  const found = findTask(taskId);
  if (!found) return false;
  if (found.index === 0) return true;
  const prev = found.category.tasks[found.index - 1];
  return prev ? Boolean(state.completed[prev.id]) : false;
}

export function categoryProgress(state: GameState, slug: string): { done: number; total: number } {
  const cat = CATEGORIES.find((c) => c.slug === slug);
  if (!cat) return { done: 0, total: 0 };
  return { done: cat.tasks.filter((t) => state.completed[t.id]).length, total: cat.tasks.length };
}

export function evaluateAchievements(state: GameState, today: string): string[] {
  const earned: string[] = [];
  const doneCount = Object.keys(state.completed).length;
  const touched = CATEGORIES.filter((c) => c.tasks.some((t) => state.completed[t.id]));
  const fullCategory = CATEGORIES.some((c) => c.tasks.every((t) => state.completed[t.id]));
  const streak = displayStreak(state, today);
  if (doneCount >= 1) earned.push("first-step");
  if (fullCategory) earned.push("first-category");
  if (touched.length >= 5) earned.push("explorer-5");
  if (Math.max(streak, state.bestStreak) >= 3) earned.push("streak-3");
  if (Math.max(streak, state.bestStreak) >= 7) earned.push("streak-7");
  if (state.purchases.length >= 1) earned.push("first-purchase");
  if (getLevelInfo(state.xp).current.level >= 3) earned.push("level-3");
  return earned;
}

export type Outcome = {
  state: GameState;
  gained: number;
  streakBonus: number;
  leveledUp: Level | null;
  newAchievements: Achievement[];
};

function finalize(prev: GameState, next: GameState, gained: number, streakBonus: number, today: string): Outcome {
  const before = getLevelInfo(prev.xp).current;
  const after = getLevelInfo(next.xp).current;
  const earned = evaluateAchievements(next, today);
  const fresh = earned.filter((id) => !next.achievements.includes(id));
  const state = fresh.length ? { ...next, achievements: [...next.achievements, ...fresh] } : next;
  return {
    state,
    gained,
    streakBonus,
    leveledUp: after.level > before.level ? after : null,
    newAchievements: ACHIEVEMENTS.filter((a) => fresh.includes(a.id)),
  };
}

export class GameError extends Error {}

export function completeTask(state: GameState, taskId: string, answer: string, now: Date): Outcome {
  const found = findTask(taskId);
  if (!found) throw new GameError("Tarea no encontrada");
  if (state.completed[taskId]) throw new GameError("Ya completaste esta tarea");
  if (!isTaskUnlocked(state, taskId)) throw new GameError("Completa la tarea anterior primero");
  if (answer.trim().length < 3) throw new GameError("Escribe tu respuesta para completar la tarea");
  const today = dayKey(now);
  const { state: active, firstToday } = registerActivity(state, today);
  const streakBonus = firstToday ? streakBonusFor(active.streak) : 0;
  const gained = found.task.xp + streakBonus;
  const next: GameState = {
    ...active,
    xp: active.xp + gained,
    completed: { ...active.completed, [taskId]: today },
    answers: { ...active.answers, [taskId]: answer.trim() },
  };
  return finalize(state, next, gained, streakBonus, today);
}

export function addToCart(state: GameState, planId: string): { state: GameState; added: boolean } {
  if (!getPlan(planId)) throw new GameError("Plan no encontrado");
  if (state.cart.includes(planId)) return { state, added: false };
  return { state: { ...state, cart: [...state.cart, planId] }, added: true };
}

export function removeFromCart(state: GameState, planId: string): GameState {
  return { ...state, cart: state.cart.filter((id) => id !== planId) };
}

export function cartTotal(cart: string[]): { totalMXN: number; xp: number } {
  return cart.reduce(
    (acc, id) => {
      const p = getPlan(id);
      return p ? { totalMXN: acc.totalMXN + p.priceMXN, xp: acc.xp + p.xpReward } : acc;
    },
    { totalMXN: 0, xp: 0 },
  );
}

export function checkout(state: GameState, customer: CheckoutCustomer, now: Date): Outcome & { purchase: Purchase } {
  if (state.cart.length === 0) throw new GameError("Tu carrito está vacío");
  const today = dayKey(now);
  const { totalMXN, xp } = cartTotal(state.cart);
  const purchase: Purchase = {
    id: `JL-${now.getTime().toString(36).toUpperCase()}`,
    items: [...state.cart],
    totalMXN,
    xp,
    date: now.toISOString(),
    customer,
  };
  const next: GameState = {
    ...state,
    xp: state.xp + xp,
    cart: [],
    purchases: [...state.purchases, purchase],
  };
  return { ...finalize(state, next, xp, 0, today), purchase };
}

export function claimWelcome(state: GameState, now: Date): Outcome {
  if (state.introSeen) return { state, gained: 0, streakBonus: 0, leveledUp: null, newAchievements: [] };
  const next = { ...state, introSeen: true, xp: state.xp + WELCOME_XP };
  return finalize(state, next, WELCOME_XP, 0, dayKey(now));
}

export function joinWaitlist(state: GameState, id: string, now: Date): Outcome {
  if (state.waitlist.includes(id)) return { state, gained: 0, streakBonus: 0, leveledUp: null, newAchievements: [] };
  const next = { ...state, waitlist: [...state.waitlist, id], xp: state.xp + WAITLIST_XP };
  return finalize(state, next, WAITLIST_XP, 0, dayKey(now));
}

export function formatMXN(n: number): string {
  return `$${n.toLocaleString("es-MX")} MXN`;
}
