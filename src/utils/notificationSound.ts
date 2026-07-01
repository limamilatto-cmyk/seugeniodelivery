/**
 * Notification sounds via Web Audio API. Supports one-shot playback and
 * a looping alert until manually stopped (e.g. when an order is accepted).
 */

export type AlertSoundId = "off" | "chime" | "bell" | "siren" | "horn";

const STORAGE_KEY = "order_alert_sound";
const VOLUME_KEY = "order_alert_volume";

let _ctx: AudioContext | null = null;
let _unlocked = false;

function getCtx(): AudioContext | null {
  try {
    if (!_ctx) _ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    return _ctx;
  } catch { return null; }
}

export function isAudioUnlocked(): boolean {
  return _unlocked;
}

/** Must be called from a user gesture (click/keydown/touch). */
export async function unlockAudio(): Promise<boolean> {
  try {
    const ctx = getCtx();
    if (!ctx) return false;
    if (ctx.state === "suspended") await ctx.resume();
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
    _unlocked = ctx.state === "running";
    if (_unlocked) window.dispatchEvent(new Event("audio-unlocked"));
    return _unlocked;
  } catch { return false; }
}

/** Attach one-time global listeners that unlock on first user interaction. */
export function installAudioUnlockListeners() {
  if (typeof window === "undefined") return;
  if ((window as any).__audioUnlockInstalled) return;
  (window as any).__audioUnlockInstalled = true;
  const handler = () => { void unlockAudio(); };
  const events = ["click", "keydown", "touchstart", "pointerdown"];
  events.forEach((e) => window.addEventListener(e, handler, { passive: true }));
  window.addEventListener("audio-unlocked", () => {
    events.forEach((e) => window.removeEventListener(e, handler));
  }, { once: true });
}

export function getAlertSound(): AlertSoundId {
  try {
    const v = localStorage.getItem(STORAGE_KEY) as AlertSoundId | null;
    return v ?? "chime";
  } catch {
    return "chime";
  }
}

export function setAlertSound(id: AlertSoundId) {
  try { localStorage.setItem(STORAGE_KEY, id); } catch {}
}

export function getAlertVolume(): number {
  try {
    const v = Number(localStorage.getItem(VOLUME_KEY));
    if (Number.isFinite(v) && v >= 0 && v <= 1) return v;
  } catch {}
  return 0.8;
}

export function setAlertVolume(v: number) {
  const clamped = Math.min(1, Math.max(0, v));
  try { localStorage.setItem(VOLUME_KEY, String(clamped)); } catch {}
}

function playPattern(id: AlertSoundId) {
  if (id === "off") return;
  try {
    const ctx = getCtx();
    if (!ctx) return;
    if (ctx.state === "suspended") { void ctx.resume(); }
    const master = ctx.createGain();
    master.gain.value = getAlertVolume();
    master.connect(ctx.destination);
    const tone = (freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.3) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(master);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.03);
      gain.gain.setValueAtTime(vol, start + dur - 0.08);
      gain.gain.linearRampToValueAtTime(0, start + dur);
      osc.start(start); osc.stop(start + dur);
    };
    // Realistic church-bell strike: inharmonic partials + short noise transient + long decay.
    const bellStrike = (fundamental: number, start: number, dur = 3.0) => {
      // Inharmonic partial ratios typical of a church bell.
      const partials = [
        { ratio: 0.5,  vol: 0.35, decay: dur * 1.2 }, // hum
        { ratio: 1.0,  vol: 0.50, decay: dur * 1.0 }, // prime (strike)
        { ratio: 1.2,  vol: 0.35, decay: dur * 0.9 }, // minor third
        { ratio: 1.5,  vol: 0.28, decay: dur * 0.8 }, // fifth
        { ratio: 2.0,  vol: 0.30, decay: dur * 0.7 }, // nominal (octave)
        { ratio: 2.5,  vol: 0.18, decay: dur * 0.5 },
        { ratio: 3.0,  vol: 0.14, decay: dur * 0.4 },
        { ratio: 4.2,  vol: 0.10, decay: dur * 0.3 },
        { ratio: 5.4,  vol: 0.07, decay: dur * 0.2 }, // shimmer
      ];
      for (const p of partials) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(fundamental * p.ratio, start);
        osc.connect(g); g.connect(master);
        g.gain.setValueAtTime(0, start);
        g.gain.linearRampToValueAtTime(p.vol, start + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, start + p.decay);
        osc.start(start);
        osc.stop(start + p.decay + 0.05);
      }
      // Metallic strike transient (short filtered noise burst).
      const noiseDur = 0.08;
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * noiseDur), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = fundamental * 4;
      bp.Q.value = 6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.35, start);
      ng.gain.exponentialRampToValueAtTime(0.0001, start + noiseDur);
      noise.connect(bp); bp.connect(ng); ng.connect(master);
      noise.start(start);
      noise.stop(start + noiseDur + 0.02);
    };
    const t = ctx.currentTime;
    if (id === "chime") {
      tone(523.25, t, 0.15);
      tone(659.25, t + 0.15, 0.15);
      tone(783.99, t + 0.30, 0.3);
    } else if (id === "bell") {
      bellStrike(660, t, 3.0);           // Ding (E5)
      bellStrike(440, t + 0.7, 3.4);     // Dong (A4)
    } else if (id === "siren") {
      tone(700, t, 0.2, "square", 0.2);
      tone(500, t + 0.2, 0.2, "square", 0.2);
      tone(700, t + 0.4, 0.2, "square", 0.2);
      tone(500, t + 0.6, 0.2, "square", 0.2);
    } else if (id === "horn") {
      // Buzina de carro: dois toques graves com harmônicos (sawtooth) + leve dissonância.
      const honk = (start: number, dur: number) => {
        const freqs = [220, 277]; // A3 + C#4 → timbre de buzina
        for (const f of freqs) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(f, start);
          osc.connect(g); g.connect(master);
          g.gain.setValueAtTime(0, start);
          g.gain.linearRampToValueAtTime(0.35, start + 0.02);
          g.gain.setValueAtTime(0.35, start + dur - 0.05);
          g.gain.linearRampToValueAtTime(0, start + dur);
          osc.start(start); osc.stop(start + dur + 0.02);
        }
      };
      honk(t, 0.35);
      honk(t + 0.45, 0.55);
    }
  } catch (e) {
    console.warn("Sound error:", e);
  }
}

export function previewAlertSound(id: AlertSoundId) {
  playPattern(id);
}

let loopTimer: number | null = null;

export function startAlertLoop() {
  const id = getAlertSound();
  if (id === "off") return;
  stopAlertLoop();
  playPattern(id);
  loopTimer = window.setInterval(() => playPattern(getAlertSound()), 2500);
}

export function stopAlertLoop() {
  if (loopTimer !== null) {
    clearInterval(loopTimer);
    loopTimer = null;
  }
}

export function playOrderNotificationSound() {
  // Audio context needs to be resumed or created on user interaction usually, 
  // but in Electron or after first click it works fine.
  playPattern(getAlertSound() === "off" ? "chime" : getAlertSound());
}
