/**
 * Plays a notification sound using the Web Audio API.
 * No external audio file needed — generates a pleasant two-tone chime.
 */
export function playOrderNotificationSound() {
  // Audio context needs to be resumed or created on user interaction usually, 
  // but in Electron or after first click it works fine.
  try {
    const ctx = new AudioContext();
    
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const playTone = (frequency: number, startTime: number, duration: number) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();

      oscillator.connect(gain);
      gain.connect(ctx.destination);

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, startTime);

      // Envelope: quick attack, sustained, smooth release
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.3, startTime + 0.05);
      gain.gain.setValueAtTime(0.3, startTime + duration - 0.1);
      gain.gain.linearRampToValueAtTime(0, startTime + duration);

      oscillator.start(startTime);
      oscillator.stop(startTime + duration);
    };

    const now = ctx.currentTime;

    // Two-tone chime: C5 → E5 → G5
    playTone(523.25, now, 0.15);        // C5
    playTone(659.25, now + 0.15, 0.15); // E5
    playTone(783.99, now + 0.30, 0.3);  // G5 (longer sustain)

    // Close context after sounds finish
    setTimeout(() => ctx.close(), 1000);
  } catch (e) {
    console.warn("Could not play notification sound:", e);
  }
}
