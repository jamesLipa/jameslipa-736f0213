import type { Achievement, Level } from "./data";

export type FxEvent =
  | { type: "xp"; amount: number; label?: string | undefined; x?: number | undefined; y?: number | undefined }
  | { type: "levelUp"; level: Level }
  | { type: "achievement"; achievement: Achievement }
  | { type: "fly"; from: DOMRect; image?: string; label: string }
  | { type: "cartBump" };

type Listener = (e: FxEvent) => void;
const listeners = new Set<Listener>();

export function emitFx(e: FxEvent) {
  listeners.forEach((l) => l(e));
}

export function onFx(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export async function confettiBurst(kind: "small" | "big" | "gold" = "small", origin?: { x: number; y: number }) {
  if (typeof window === "undefined") return;
  const { default: confetti } = await import("canvas-confetti");
  const colors = kind === "gold" ? ["#f3dfa8", "#d8b46a", "#fff4d6", "#7ef2c0"] : ["#7ef2c0", "#4fd6d0", "#f3dfa8", "#ffffff"];
  if (kind === "small") {
    confetti({ particleCount: 40, spread: 60, startVelocity: 28, scalar: 0.8, origin: origin ?? { y: 0.7 }, colors, disableForReducedMotion: true });
    return;
  }
  const end = Date.now() + (kind === "big" ? 1400 : 1000);
  const frame = () => {
    confetti({ particleCount: 6, angle: 60, spread: 70, origin: { x: 0, y: 0.75 }, colors, disableForReducedMotion: true });
    confetti({ particleCount: 6, angle: 120, spread: 70, origin: { x: 1, y: 0.75 }, colors, disableForReducedMotion: true });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  confetti({ particleCount: 120, spread: 100, startVelocity: 45, origin: { y: 0.6 }, colors, disableForReducedMotion: true });
  frame();
}
