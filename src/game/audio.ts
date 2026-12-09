class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private step = 0;
  public bgmEnabled = true;
  public sfxEnabled = true;
  private inCombat = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
    if (this.bgmEnabled && this.bgmTimer === null) {
      this.startBgm();
    }
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (!enabled) {
      this.stopBgm();
    } else {
      this.startBgm();
    }
  }

  public setCombatMode(combat: boolean): void {
    this.inCombat = combat;
  }

  public startBgm(): void {
    if (!this.bgmEnabled || this.bgmTimer !== null) return;
    // Peaceful Ragnarok-inspired medieval pentatonic/major arpeggio
    const townNotes = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33];
    const fieldNotes = [440.0, 523.25, 659.25, 587.33, 523.25, 659.25, 783.99, 880.0];

    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmEnabled) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const seq = this.inCombat ? fieldNotes : townNotes;
      const freq = seq[this.step % seq.length];
      this.step++;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = this.inCombat ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    }, 440);
  }

  public stopBgm(): void {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.09
  ): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSlash(): void {
    this.playTone(460, 110, 0.12, 'sawtooth', 0.07);
  }

  public playCrit(): void {
    this.playTone(980, 320, 0.14, 'square', 0.09);
    setTimeout(() => this.playTone(1320, 880, 0.18, 'triangle', 0.08), 35);
  }

  public playFireMagic(): void {
    this.playTone(320, 85, 0.34, 'sawtooth', 0.1);
    setTimeout(() => this.playTone(540, 180, 0.25, 'triangle', 0.07), 50);
  }

  public playIceMagic(): void {
    this.playTone(1100, 1580, 0.22, 'sine', 0.07);
    setTimeout(() => this.playTone(880, 440, 0.28, 'triangle', 0.06), 70);
  }

  public playHeal(): void {
    this.playTone(523.25, 783.99, 0.22, 'sine', 0.08);
    setTimeout(() => this.playTone(783.99, 1046.5, 0.26, 'sine', 0.08), 90);
  }

  public playLoot(): void {
    this.playTone(880, 1318.5, 0.12, 'sine', 0.07);
  }

  public playLevelUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, n * 1.03, 0.28, 'triangle', 0.11), idx * 95);
    });
  }

  public playMvpSpawn(): void {
    this.playTone(220, 165, 0.45, 'sawtooth', 0.12);
    setTimeout(() => this.playTone(330, 440, 0.5, 'sawtooth', 0.12), 200);
  }

  public playMvpVictory(): void {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    fanfare.forEach((n, i) => {
      setTimeout(() => this.playTone(n, n, 0.38, 'triangle', 0.12), i * 110);
    });
  }

  public playClick(): void {
    this.playTone(620, 480, 0.06, 'sine', 0.04);
  }
}

export const soundEngine = new SoundEngine();
