/**
 * Synthesized UI sounds (Web Audio, no files). Every sound is short and layered
 * so actions feel tactile: add to cart, checkout, purchase, XP, level up.
 */
type SoundName = "tap" | "add" | "remove" | "xp" | "unlock" | "levelUp" | "checkout" | "purchase" | "intro" | "error";

let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(v: boolean) {
  enabled = v;
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(
  ac: AudioContext,
  freq: number,
  start: number,
  dur: number,
  opts: { type?: OscillatorType; gain?: number; to?: number; attack?: number } = {},
) {
  const { type = "sine", gain = 0.18, to, attack = 0.008 } = opts;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

function noise(ac: AudioContext, start: number, dur: number, from: number, to: number, gain = 0.12) {
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + dur * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(start);
  src.stop(start + dur);
}

const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, E6 = 1318.5, G6 = 1568, A5 = 880, D6 = 1174.66;

export function play(name: SoundName) {
  if (!enabled) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + 0.01;
  switch (name) {
    case "tap":
      tone(ac, 900, t, 0.05, { type: "triangle", gain: 0.06 });
      break;
    case "add":
      tone(ac, 420, t, 0.09, { type: "sine", gain: 0.22, to: 880 });
      tone(ac, E6, t + 0.07, 0.18, { type: "triangle", gain: 0.12 });
      tone(ac, G6, t + 0.12, 0.25, { type: "sine", gain: 0.09 });
      break;
    case "remove":
      tone(ac, 700, t, 0.14, { type: "triangle", gain: 0.12, to: 260 });
      break;
    case "xp":
      tone(ac, A5, t, 0.12, { type: "square", gain: 0.05 });
      tone(ac, D6, t + 0.07, 0.22, { type: "triangle", gain: 0.12 });
      break;
    case "unlock":
      [C6, E6, G6].forEach((f, i) => tone(ac, f, t + i * 0.05, 0.3, { type: "sine", gain: 0.08 }));
      break;
    case "levelUp":
      [C5, E5, G5, C6, E6, G6].forEach((f, i) => tone(ac, f, t + i * 0.08, 0.35, { type: "triangle", gain: 0.13 }));
      tone(ac, C5 / 2, t + 0.48, 0.9, { type: "sine", gain: 0.18 });
      [C6, E6, G6].forEach((f) => tone(ac, f, t + 0.5, 1.1, { type: "sine", gain: 0.06 }));
      break;
    case "checkout":
      noise(ac, t, 0.7, 300, 4000, 0.1);
      [C5, E5, G5].forEach((f, i) => tone(ac, f, t + 0.15 + i * 0.12, 0.6, { type: "sine", gain: 0.08, to: f * 1.01 }));
      break;
    case "purchase":
      noise(ac, t, 0.4, 2000, 8000, 0.06);
      [G5, C6, E6, G6].forEach((f, i) => tone(ac, f, t + i * 0.09, 0.4, { type: "square", gain: 0.05 }));
      [C5, E5, G5, C6].forEach((f) => tone(ac, f, t + 0.42, 1.4, { type: "triangle", gain: 0.08 }));
      tone(ac, C5 / 2, t + 0.42, 1.4, { type: "sine", gain: 0.2 });
      break;
    case "intro":
      tone(ac, 110, t, 1.6, { type: "sine", gain: 0.2, to: 220 });
      noise(ac, t, 1.2, 200, 6000, 0.05);
      [E5, G5, C6, E6].forEach((f, i) => tone(ac, f, t + 0.5 + i * 0.1, 0.7, { type: "sine", gain: 0.07 }));
      break;
    case "error":
      tone(ac, 220, t, 0.12, { type: "square", gain: 0.06 });
      tone(ac, 180, t + 0.1, 0.16, { type: "square", gain: 0.06 });
      break;
  }
}

export function vibrate(pattern: number | number[]) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      /* not supported */
    }
  }
}
