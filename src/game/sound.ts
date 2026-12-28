/** Lightweight synthesized cozy Web Audio feedback tuned for mobile speakers & iOS Safari */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private unlocked = false;
  public enabled = true;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlockHandler = () => {
        this.unlock();
      };
      window.addEventListener('touchstart', unlockHandler, { passive: true });
      window.addEventListener('touchend', unlockHandler, { passive: true });
      window.addEventListener('pointerdown', unlockHandler, { passive: true });
      window.addEventListener('click', unlockHandler, { passive: true });
    }
  }

  private configureAudioSession(): void {
    // On iOS 17+ Safari, 'playback' lets game SFX play cleanly even when the hardware silent switch is on
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // Ignore on browsers without navigator.audioSession
    }
  }

  private ensureCtx(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    this.configureAudioSession();

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  public unlock(): void {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    if (!this.unlocked) {
      try {
        // Play a silent 1-sample buffer to permanently unlock iOS Web Audio
        const buffer = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.start(0);
        this.unlocked = true;
      } catch {
        // Ignore
      }
    }
  }

  private scheduleTone(
    ctx: AudioContext,
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay: number,
    endFreq?: number
  ): void {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.2,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        this.scheduleTone(ctx, freq, duration, type, volume, delay, endFreq);
      });
    } else {
      this.scheduleTone(ctx, freq, duration, type, volume, delay, endFreq);
    }
  }

  markX(): void {
    this.playTone(520, 0.065, 'triangle', 0.18, 0, 390);
  }

  eraseX(): void {
    this.playTone(360, 0.055, 'sine', 0.14, 0, 460);
  }

  placeCritter(): void {
    this.playTone(523.25, 0.1, 'triangle', 0.24, 0, 659.25);
    this.playTone(783.99, 0.16, 'sine', 0.22, 0.055, 880);
  }

  mistake(): void {
    this.playTone(240, 0.16, 'sawtooth', 0.16, 0, 155);
    this.playTone(185, 0.2, 'triangle', 0.2, 0.075, 130);
  }

  hint(): void {
    this.playTone(587.33, 0.11, 'sine', 0.2, 0);
    this.playTone(880, 0.18, 'triangle', 0.18, 0.07);
  }

  win(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'triangle', 0.24, idx * 0.085);
    });
  }

  lose(): void {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'sine', 0.2, idx * 0.1);
    });
  }
}

export const sound = new SoundEngine();
