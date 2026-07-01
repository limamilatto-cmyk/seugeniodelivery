/**
 * Notification sounds via Web Audio API. Supports one-shot playback and
 * a looping alert until manually stopped (e.g. when an order is accepted).
 */

export type AlertSoundId = "off" | "chime" | "bell" | "siren";

const STORAGE_KEY = "order_alert_sound";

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

function playPattern(id: AlertSoundId) {
  if (id === "off") return;
  try {
    const ctx = new AudioContext();
    if (ctx.state === "suspended") ctx.resume();
    const tone = (freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.3) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.03);
      gain.gain.setValueAtTime(vol, start + dur - 0.08);
      gain.gain.linearRampToValueAtTime(0, start + dur);
      osc.start(start); osc.stop(start + dur);
    };
    const t = ctx.currentTime;
    if (id === "chime") {
      tone(523.25, t, 0.15);
      tone(659.25, t + 0.15, 0.15);
      tone(783.99, t + 0.30, 0.3);
      setTimeout(() => ctx.close(), 900);
    } else if (id === "bell") {
      tone(880, t, 0.25, "triangle", 0.35);
      tone(1174.66, t + 0.12, 0.35, "triangle", 0.35);
      setTimeout(() => ctx.close(), 900);
    } else if (id === "siren") {
      tone(700, t, 0.2, "square", 0.2);
      tone(500, t + 0.2, 0.2, "square", 0.2);
      tone(700, t + 0.4, 0.2, "square", 0.2);
      tone(500, t + 0.6, 0.2, "square", 0.2);
      setTimeout(() => ctx.close(), 1100);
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
