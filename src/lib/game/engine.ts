import { ACHIEVEMENTS, ANNUAL_MISSION_COUNT, CATEGORIES, LEVELS, LEVEL_MISSIONS, annualMission, findTask, getCategory, getPlan, type Achievement, type Level, type LevelMissionStyle } from "./data";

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

export type AiTaskKind = "micro" | "mision";

/** Personalized task recommended by AI for one category. XP is set by the rules here, never by the model. */
export type AiTask = {
  id: string;
  slug: string;
  kind: AiTaskKind;
  title: string;
  prompt: string;
  steps: string[];
  minutes: number;
  xp: number;
  reason: string;
  createdAt: string;
  /** Player level when the task was recommended (missing on tasks saved before levels shaped missions). */
  level?: number;
};

export type AiRecommendation = {
  reason: string;
  microTask: { title: string; prompt: string; minutes: number };
  mission: { title: string; prompt: string; steps: string[]; minutes: number };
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
  aiTasks: AiTask[];
  wishlist: string[];
  lastStreakRepair: string | null;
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
  aiTasks: [],
  wishlist: [],
  lastStreakRepair: null,
  soundOn: true,
  introSeen: false,
};

export const WELCOME_XP = 20;
export const WAITLIST_XP = 10;
export const STREAK_BONUS_PER_DAY = 10;
export const STREAK_BONUS_CAP_DAYS = 5;
/** Personalized (extra) tasks pay more than the 4 base tasks of a category (max 60 XP). */
export const AI_MICRO_XP = 80;
export const AI_MISSION_XP = 150;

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

export function annualCategoryProgress(state: GameState, slug: string): { done: number; total: number } {
  if (!getCategory(slug)) return { done: 0, total: 0 };
  let done = 0;
  for (let day = 1; day <= ANNUAL_MISSION_COUNT; day += 1) {
    if (state.completed[`${slug}:365:${day}`]) done += 1;
  }
  return { done, total: ANNUAL_MISSION_COUNT };
}

export function isAnnualMissionUnlocked(state: GameState, taskId: string): boolean {
  const match = /^(.+):365:(\d+)$/.exec(taskId);
  if (!match) return false;
  const day = Number(match[2]);
  if (!annualMission(match[1] ?? "", day)) return false;
  return day === 1 || Boolean(state.completed[`${match[1]}:365:${day - 1}`]);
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
  if ((state.aiTasks ?? []).some((t) => state.completed[t.id])) earned.push("ai-first");
  const annualDone = CATEGORIES.map((c) => annualCategoryProgress(state, c.slug).done);
  if (annualDone.some((done) => done >= 1)) earned.push("annual-first");
  if (annualDone.some((done) => done === ANNUAL_MISSION_COUNT)) earned.push("annual-category");
  if (annualDone.every((done) => done === ANNUAL_MISSION_COUNT)) earned.push("all-categories");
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

function applyCompletion(state: GameState, taskId: string, baseXp: number, answer: string, now: Date): Outcome {
  if (answer.trim().length < 3) throw new GameError("Escribe tu respuesta para completar la tarea");
  const today = dayKey(now);
  const { state: active, firstToday } = registerActivity(state, today);
  const streakBonus = firstToday ? streakBonusFor(active.streak) : 0;
  const gained = baseXp + streakBonus;
  const next: GameState = {
    ...active,
    xp: active.xp + gained,
    completed: { ...active.completed, [taskId]: today },
    answers: { ...active.answers, [taskId]: answer.trim() },
  };
  return finalize(state, next, gained, streakBonus, today);
}

export function completeTask(state: GameState, taskId: string, answer: string, now: Date): Outcome {
  const found = findTask(taskId);
  if (!found) throw new GameError("Tarea no encontrada");
  if (state.completed[taskId]) throw new GameError("Ya completaste esta tarea");
  if (!isTaskUnlocked(state, taskId)) throw new GameError("Completa la tarea anterior primero");
  return applyCompletion(state, taskId, found.task.xp, answer, now);
}

export function completeAnnualMission(state: GameState, taskId: string, answer: string, now: Date): Outcome {
  const match = /^(.+):365:(\d+)$/.exec(taskId);
  const task = match ? annualMission(match[1] ?? "", Number(match[2])) : undefined;
  if (!task) throw new GameError("Misión del reto 365 no encontrada");
  if (!hasRegistration(state)) throw new GameError("Completa tu registro para desbloquear el reto 365");
  if (state.completed[taskId]) throw new GameError("Ya completaste esta misión");
  if (!isAnnualMissionUnlocked(state, taskId)) throw new GameError("Completa la misión anterior primero");
  return applyCompletion(state, taskId, task.xp, answer, now);
}

export function hasRegistration(state: GameState): boolean {
  return state.purchases.length > 0;
}

export function aiTasksFor(state: GameState, slug: string): { pending: AiTask[]; done: AiTask[] } {
  const all = (state.aiTasks ?? []).filter((t) => t.slug === slug);
  return { pending: all.filter((t) => !state.completed[t.id]), done: all.filter((t) => state.completed[t.id]) };
}

const clean = (v: string, max: number) => v.replace(/\s+/g, " ").trim().slice(0, max);
const clampMinutes = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number.isFinite(n) ? n : min)));

/** Mission style (focus, time ranges, step count) for a level number; clamps to the known levels. */
export function levelMissionStyle(level: number): LevelMissionStyle {
  return LEVEL_MISSIONS.find((m) => m.level === level) ?? (level > 1 ? LEVEL_MISSIONS.at(-1)! : LEVEL_MISSIONS[0]!);
}

/** True when the player leveled up after these pending personalized tasks were created. */
export function aiTasksOutdated(state: GameState, slug: string): boolean {
  const level = getLevelInfo(state.xp).current.level;
  return aiTasksFor(state, slug).pending.some((t) => (t.level ?? 1) < level);
}

/** Saves a fresh AI recommendation for a category, replacing that category's unfinished personalized tasks. */
export function addAiRecommendation(state: GameState, slug: string, rec: AiRecommendation, now: Date): GameState {
  if (!hasRegistration(state)) throw new GameError("Completa tu registro para desbloquear misiones personalizadas");
  if (!getCategory(slug)) throw new GameError("Categoría no encontrada");
  if (!rec.microTask.title.trim() || !rec.mission.title.trim()) throw new GameError("La recomendación llegó incompleta, intenta de nuevo");
  const level = getLevelInfo(state.xp).current.level;
  const style = levelMissionStyle(level);
  const stamp = now.getTime().toString(36);
  const reason = clean(rec.reason, 240);
  const createdAt = now.toISOString();
  const micro: AiTask = {
    id: `${slug}:ai:${stamp}:micro`,
    slug,
    kind: "micro",
    title: clean(rec.microTask.title, 60),
    prompt: clean(rec.microTask.prompt, 300),
    steps: [],
    minutes: clampMinutes(rec.microTask.minutes, ...style.microMinutes),
    xp: AI_MICRO_XP,
    reason,
    createdAt,
    level,
  };
  const mission: AiTask = {
    id: `${slug}:ai:${stamp}:mision`,
    slug,
    kind: "mision",
    title: clean(rec.mission.title, 60),
    prompt: clean(rec.mission.prompt, 300),
    steps: rec.mission.steps.map((x) => clean(x, 140)).filter(Boolean).slice(0, style.steps),
    minutes: clampMinutes(rec.mission.minutes, ...style.missionMinutes),
    xp: AI_MISSION_XP,
    reason,
    createdAt,
    level,
  };
  const kept = (state.aiTasks ?? []).filter((t) => t.slug !== slug || state.completed[t.id]);
  return { ...state, aiTasks: [...kept, micro, mission] };
}

export function completeAiTask(state: GameState, taskId: string, answer: string, now: Date): Outcome {
  const task = (state.aiTasks ?? []).find((t) => t.id === taskId);
  if (!task) throw new GameError("Misión no encontrada");
  if (!hasRegistration(state)) throw new GameError("Completa tu registro para desbloquear misiones personalizadas");
  if (state.completed[taskId]) throw new GameError("Ya completaste esta misión");
  return applyCompletion(state, taskId, task.xp, answer, now);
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

export function toggleWishlist(state: GameState, slug: string): { state: GameState; wishlisted: boolean } {
  if (!getCategory(slug)) throw new GameError("Categoría no encontrada");
  const current = state.wishlist ?? [];
  const wishlisted = !current.includes(slug);
  return { state: { ...state, wishlist: wishlisted ? [...current, slug] : current.filter((id) => id !== slug) }, wishlisted };
}

export const STREAK_REPAIR_COOLDOWN_DAYS = 30;

/** One missed day can be repaired once every 30 days; older gaps start a fresh streak. */
export function canRestoreStreak(state: GameState, today: string): boolean {
  if (!state.lastActiveDay || state.streak < 1 || daysBetween(state.lastActiveDay, today) !== 2) return false;
  return !state.lastStreakRepair || daysBetween(state.lastStreakRepair, today) >= STREAK_REPAIR_COOLDOWN_DAYS;
}

export function restoreStreak(state: GameState, today: string): GameState {
  if (!canRestoreStreak(state, today)) throw new GameError("Esta racha no se puede recuperar todavía");
  const yesterday = new Date(`${today}T12:00:00`);
  yesterday.setDate(yesterday.getDate() - 1);
  return { ...state, lastActiveDay: dayKey(yesterday), lastStreakRepair: today };
}

export function formatMXN(n: number): string {
  return `$${n.toLocaleString("es-MX")} MXN`;
}

/** True when a state holds anything worth keeping (XP, tasks, purchases, missions or a cart). */
export function hasProgress(state: GameState): boolean {
  return state.xp > 0 || Object.keys(state.completed).length > 0 || state.purchases.length > 0 || (state.aiTasks ?? []).length > 0 || state.cart.length > 0 || (state.wishlist ?? []).length > 0;
}

const union = <T,>(a: T[], b: T[]) => [...new Set([...a, ...b])];
const byId = <T extends { id: string }>(a: T[], b: T[]) => {
  const map = new Map<string, T>();
  [...a, ...b].forEach((x) => map.set(x.id, map.get(x.id) ?? x));
  return [...map.values()];
};
const laterDay = (a: string | null, b: string | null) => (!a ? b : !b ? a : a > b ? a : b);

/**
 * Joins progress saved in an account with progress made on this device before signing in.
 * Nothing is lost: tasks, answers, purchases, missions and achievements are combined,
 * and XP/streaks keep the higher value so nothing is counted twice. Sound stays a device setting.
 */
export function mergeProgress(device: GameState, account: GameState): GameState {
  const lastActiveDay = laterDay(device.lastActiveDay, account.lastActiveDay);
  const streakFrom = lastActiveDay === account.lastActiveDay ? account : device;
  return {
    version: 1,
    xp: Math.max(device.xp, account.xp),
    completed: { ...device.completed, ...account.completed },
    answers: { ...device.answers, ...account.answers },
    streak: lastActiveDay === device.lastActiveDay && lastActiveDay === account.lastActiveDay ? Math.max(device.streak, account.streak) : streakFrom.streak,
    bestStreak: Math.max(device.bestStreak, account.bestStreak),
    lastActiveDay,
    cart: union(account.cart, device.cart),
    purchases: byId(account.purchases, device.purchases).sort((x, y) => x.date.localeCompare(y.date)),
    achievements: union(account.achievements, device.achievements),
    waitlist: union(account.waitlist, device.waitlist),
    aiTasks: byId(account.aiTasks ?? [], device.aiTasks ?? []),
    wishlist: union(account.wishlist ?? [], device.wishlist ?? []),
    lastStreakRepair: laterDay(device.lastStreakRepair, account.lastStreakRepair),
    soundOn: device.soundOn,
    introSeen: device.introSeen || account.introSeen,
  };
}
