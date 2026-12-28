/** Lightweight synthesized cozy Web Audio feedback (zero external asset files) */
class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureCtx(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  markX(): void {
    this.playTone(460, 0.055, 'triangle', 0.05, 0, 380);
  }

  eraseX(): void {
    this.playTone(340, 0.05, 'sine', 0.04, 0, 410);
  }

  placeCritter(): void {
    this.playTone(523.25, 0.09, 'sine', 0.09, 0, 659.25);
    this.playTone(783.99, 0.14, 'triangle', 0.07, 0.055);
  }

  mistake(): void {
    this.playTone(230, 0.16, 'sawtooth', 0.06, 0, 150);
    this.playTone(180, 0.18, 'triangle', 0.07, 0.07, 130);
  }

  hint(): void {
    this.playTone(587.33, 0.1, 'sine', 0.07, 0);
    this.playTone(880, 0.16, 'sine', 0.06, 0.07);
  }

  win(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.09, idx * 0.085);
    });
  }

  lose(): void {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.2, 'sine', 0.07, idx * 0.1);
    });
  }
}

export const sound = new SoundEngine();
