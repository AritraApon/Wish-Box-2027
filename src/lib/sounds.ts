// Centralized sound effects for Wish Box 2027 (Web Audio API, no external assets).
// Sounds are unlocked on the first legitimate user interaction and respect user preference.

export type SoundName =
  | "click"
  | "question"
  | "select"
  | "correct"
  | "wrong"
  | "quizComplete"
  | "dodge"
  | "boxOpen"
  | "fireworks"
  | "reveal"
  | "gameStart"
  | "collect"
  | "combo"
  | "bomb"
  | "gameOver"
  | "victory";

const STORAGE_KEY = "wishbox-sound-enabled";
const DEFAULT_ENABLED = true;
const MIN_INTERVAL_MS: Partial<Record<SoundName, number>> = {
  click: 40,
  question: 60,
  select: 60,
  collect: 45,
  bomb: 80,
  dodge: 120,
};

type Tone = {
  freq: number;
  endFreq?: number;
  type?: OscillatorType;
  start: number;
  dur: number;
  gain: number;
  attack?: number;
  release?: number;
};

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let unlocked = false;
let enabled = DEFAULT_ENABLED;
let prefLoaded = false;
const lastPlayed: Partial<Record<SoundName, number>> = {};

function canUseBrowser(): boolean {
  return typeof window !== "undefined" && typeof document !== "undefined";
}

function loadPref(): void {
  if (prefLoaded || !canUseBrowser()) return;
  prefLoaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "0") enabled = false;
    else if (raw === "1") enabled = true;
    else enabled = DEFAULT_ENABLED;
  } catch {
    enabled = DEFAULT_ENABLED;
  }
}

function savePref(): void {
  if (!canUseBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // Ignore storage errors (private mode / blocked storage).
  }
}

function ensureContext(): AudioContext | null {
  if (!canUseBrowser()) return null;
  loadPref();
  if (ctx) return ctx;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    ctx = new Ctx();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    return ctx;
  } catch {
    ctx = null;
    master = null;
    return null;
  }
}

export function unlockAudio(): void {
  const c = ensureContext();
  if (!c) return;
  if (c.state === "suspended") {
    void c.resume().catch(() => {
      // Autoplay policy may still block; next gesture will retry.
    });
  }
  unlocked = true;
}

export function isSoundEnabled(): boolean {
  loadPref();
  return enabled;
}

export function setSoundEnabled(value: boolean): void {
  loadPref();
  enabled = value;
  savePref();
  if (enabled) unlockAudio();
  if (canUseBrowser()) {
    window.dispatchEvent(new CustomEvent("wishbox:sound-change", { detail: { enabled } }));
  }
}

export function toggleSoundEnabled(): boolean {
  setSoundEnabled(!isSoundEnabled());
  return enabled;
}

export function subscribeSoundEnabled(listener: (value: boolean) => void): () => void {
  if (!canUseBrowser()) return () => {};
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<{ enabled?: boolean }>).detail;
    listener(typeof detail?.enabled === "boolean" ? detail.enabled : isSoundEnabled());
  };
  window.addEventListener("wishbox:sound-change", handler as EventListener);
  return () => window.removeEventListener("wishbox:sound-change", handler as EventListener);
}

function nowMs(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

function canPlay(name: SoundName): boolean {
  loadPref();
  if (!enabled) return false;
  if (canUseBrowser() && document.hidden) return false;
  const min = MIN_INTERVAL_MS[name] ?? 0;
  const t = nowMs();
  const last = lastPlayed[name] ?? -Infinity;
  if (t - last < min) return false;
  lastPlayed[name] = t;
  return true;
}

function playTone(c: AudioContext, out: AudioNode, tone: Tone): void {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = tone.type ?? "sine";
  osc.frequency.setValueAtTime(Math.max(40, tone.freq), c.currentTime + tone.start);
  if (tone.endFreq) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, tone.endFreq),
      c.currentTime + tone.start + tone.dur,
    );
  }
  const attack = tone.attack ?? 0.01;
  const release = tone.release ?? 0.04;
  const startAt = c.currentTime + tone.start;
  const endAt = startAt + tone.dur;
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, tone.gain), startAt + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, Math.max(startAt + attack + 0.01, endAt - release));
  osc.connect(gain);
  gain.connect(out);
  osc.start(startAt);
  osc.stop(endAt + 0.02);
}

function playNoise(c: AudioContext, out: AudioNode, start: number, dur: number, gainValue: number, highpass = 700): void {
  const bufferSize = Math.max(1, Math.floor(c.sampleRate * dur));
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) data[i] = Math.random() * 2 - 1;
  const source = c.createBufferSource();
  source.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = highpass;
  const gain = c.createGain();
  const startAt = c.currentTime + start;
  const endAt = startAt + dur;
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(gainValue, startAt + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, endAt);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  source.start(startAt);
  source.stop(endAt + 0.02);
}

function sequence(c: AudioContext, out: AudioNode, tones: Tone[]): void {
  for (const tone of tones) playTone(c, out, tone);
}

const RECIPES: Record<SoundName, (c: AudioContext, out: AudioNode) => void> = {
  click: (c, out) => {
    playNoise(c, out, 0, 0.025, 0.03, 1200);
    playTone(c, out, { freq: 520, endFreq: 320, type: "triangle", start: 0, dur: 0.04, gain: 0.025 });
  },
  question: (c, out) => {
    playTone(c, out, { freq: 520, endFreq: 760, type: "sine", start: 0, dur: 0.07, gain: 0.05 });
  },
  select: (c, out) => {
    playTone(c, out, { freq: 740, endFreq: 980, type: "triangle", start: 0, dur: 0.06, gain: 0.045 });
  },
  correct: (c, out) => {
    sequence(c, out, [
      { freq: 660, type: "sine", start: 0, dur: 0.09, gain: 0.06 },
      { freq: 990, type: "sine", start: 0.08, dur: 0.14, gain: 0.07 },
    ]);
  },
  wrong: (c, out) => {
    sequence(c, out, [
      { freq: 220, endFreq: 160, type: "triangle", start: 0, dur: 0.12, gain: 0.05 },
      { freq: 160, endFreq: 120, type: "triangle", start: 0.08, dur: 0.14, gain: 0.04 },
    ]);
  },
  quizComplete: (c, out) => {
    sequence(c, out, [
      { freq: 523, type: "sine", start: 0, dur: 0.1, gain: 0.06 },
      { freq: 659, type: "sine", start: 0.09, dur: 0.1, gain: 0.06 },
      { freq: 784, type: "sine", start: 0.18, dur: 0.16, gain: 0.07 },
    ]);
  },
  dodge: (c, out) => {
    playTone(c, out, { freq: 220, endFreq: 740, type: "sine", start: 0, dur: 0.08, gain: 0.07 });
    playTone(c, out, { freq: 740, endFreq: 260, type: "sine", start: 0.08, dur: 0.12, gain: 0.05 });
  },
  boxOpen: (c, out) => {
    playNoise(c, out, 0, 0.05, 0.04, 900);
    sequence(c, out, [
      { freq: 392, type: "sine", start: 0, dur: 0.08, gain: 0.05 },
      { freq: 784, type: "sine", start: 0.06, dur: 0.12, gain: 0.06 },
      { freq: 1175, type: "triangle", start: 0.12, dur: 0.18, gain: 0.04 },
    ]);
  },
  fireworks: (c, out) => {
    playNoise(c, out, 0, 0.25, 0.05, 500);
    sequence(c, out, [
      { freq: 220, endFreq: 120, type: "sawtooth", start: 0, dur: 0.12, gain: 0.015 },
      { freq: 880, type: "sine", start: 0.06, dur: 0.12, gain: 0.03 },
      { freq: 1320, type: "sine", start: 0.1, dur: 0.16, gain: 0.02 },
    ]);
  },
  reveal: (c, out) => {
    sequence(c, out, [
      { freq: 523, type: "sine", start: 0, dur: 0.12, gain: 0.05 },
      { freq: 784, type: "sine", start: 0.08, dur: 0.14, gain: 0.055 },
      { freq: 1046, type: "triangle", start: 0.16, dur: 0.22, gain: 0.05 },
    ]);
  },
  gameStart: (c, out) => {
    sequence(c, out, [
      { freq: 330, type: "square", start: 0, dur: 0.07, gain: 0.03 },
      { freq: 440, type: "square", start: 0.07, dur: 0.07, gain: 0.03 },
      { freq: 660, type: "square", start: 0.14, dur: 0.12, gain: 0.035 },
    ]);
  },
  collect: (c, out) => {
    playTone(c, out, { freq: 880, endFreq: 1320, type: "square", start: 0, dur: 0.06, gain: 0.035 });
  },
  combo: (c, out) => {
    sequence(c, out, [
      { freq: 660, type: "triangle", start: 0, dur: 0.08, gain: 0.05 },
      { freq: 880, type: "triangle", start: 0.07, dur: 0.08, gain: 0.05 },
      { freq: 1320, type: "triangle", start: 0.14, dur: 0.18, gain: 0.06 },
    ]);
  },
  bomb: (c, out) => {
    playNoise(c, out, 0, 0.18, 0.08, 120);
    playTone(c, out, { freq: 120, endFreq: 50, type: "sawtooth", start: 0, dur: 0.18, gain: 0.06 });
  },
  gameOver: (c, out) => {
    sequence(c, out, [
      { freq: 440, endFreq: 330, type: "triangle", start: 0, dur: 0.12, gain: 0.05 },
      { freq: 330, endFreq: 220, type: "triangle", start: 0.1, dur: 0.14, gain: 0.05 },
      { freq: 220, endFreq: 140, type: "triangle", start: 0.22, dur: 0.22, gain: 0.045 },
    ]);
  },
  victory: (c, out) => {
    sequence(c, out, [
      { freq: 523, type: "sine", start: 0, dur: 0.09, gain: 0.06 },
      { freq: 659, type: "sine", start: 0.08, dur: 0.09, gain: 0.06 },
      { freq: 784, type: "sine", start: 0.16, dur: 0.09, gain: 0.06 },
      { freq: 1046, type: "sine", start: 0.24, dur: 0.2, gain: 0.07 },
    ]);
  },
};

export function playSound(name: SoundName): void {
  try {
    const c = ensureContext();
    if (!c || !master) return;
    if (!unlocked) return;
    if (!canPlay(name)) return;
    if (c.state === "suspended") {
      // Try to resume; if blocked, skip silently.
      void c.resume().catch(() => {});
      if (c.state === "suspended") return;
    }
    RECIPES[name](c, master);
  } catch {
    // Never break UI because of audio.
  }
}

export function initSoundUnlock(): () => void {
  if (!canUseBrowser()) return () => {};
  const handler = () => {
    unlockAudio();
  };
  window.addEventListener("pointerdown", handler, { passive: true });
  window.addEventListener("keydown", handler);
  window.addEventListener("touchstart", handler, { passive: true });
  return () => {
    window.removeEventListener("pointerdown", handler);
    window.removeEventListener("keydown", handler);
    window.removeEventListener("touchstart", handler);
  };
}
