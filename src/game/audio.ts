class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxBus: DynamicsCompressorNode | null = null;
  private sfxMaster: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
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
    if (!this.sfxBus && this.ctx) {
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, this.ctx.currentTime);
      comp.knee.setValueAtTime(12, this.ctx.currentTime);
      comp.ratio.setValueAtTime(6, this.ctx.currentTime);
      comp.attack.setValueAtTime(0.002, this.ctx.currentTime);
      comp.release.setValueAtTime(0.14, this.ctx.currentTime);

      const master = this.ctx.createGain();
      master.gain.setValueAtTime(0.92, this.ctx.currentTime);
      comp.connect(master);
      master.connect(this.ctx.destination);
      this.sfxBus = comp;
      this.sfxMaster = master;
    }
    if (!this.noiseBuffer && this.ctx) {
      const len = Math.floor(this.ctx.sampleRate * 0.65);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.03;
        b1 = 0.985 * b1 + white * 0.08;
        data[i] = Math.max(-1, Math.min(1, white * 0.65 + (b0 + b1) * 0.45));
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  private getSfxDest(ctx: AudioContext): AudioNode {
    return this.sfxBus ?? ctx.destination;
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
      gain.gain.linearRampToValueAtTime(0.028, now + 0.04);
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
    volume = 0.14,
    delaySec = 0
  ): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.008, duration * 0.15));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(
    duration: number,
    freqStart: number,
    freqEnd: number,
    filterType: BiquadFilterType = 'bandpass',
    volume = 0.18,
    q = 1.6,
    delaySec = 0
  ): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime + delaySec;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(Math.max(40, freqStart), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.006, duration * 0.12));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  /** Crisp sword swing whoosh + blade snap + punchy hit */
  public playSlash(): void {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playNoiseBurst(0.11, 2800 * jitter, 650, 'bandpass', 0.22, 1.4);
    this.playTone(620 * jitter, 120, 0.11, 'sawtooth', 0.12);
    this.playTone(170 * jitter, 46, 0.09, 'sine', 0.2);
  }

  /** Visceral hit confirmation when damage connects on monster */
  public playHitImpact(isCrit = false, isMagic = false): void {
    const jitter = 0.93 + Math.random() * 0.14;
    if (isCrit) {
      // Heavy sub-bass thump + crunch + bright crit ring
      this.playTone(215 * jitter, 34, 0.14, 'sine', 0.34);
      this.playTone(340 * jitter, 78, 0.1, 'triangle', 0.2);
      this.playNoiseBurst(0.1, 3400, 620, 'bandpass', 0.28, 1.2);
      this.playTone(1480 * jitter, 980, 0.11, 'triangle', 0.11, 0.015);
    } else if (isMagic) {
      this.playTone(155 * jitter, 44, 0.1, 'sine', 0.22);
      this.playNoiseBurst(0.08, 2200, 750, 'bandpass', 0.14, 1.5);
      this.playTone(960 * jitter, 520, 0.09, 'sine', 0.09);
    } else {
      // Punchy body thud + crisp transient
      this.playTone(185 * jitter, 42, 0.095, 'sine', 0.26);
      this.playNoiseBurst(0.075, 2100 * jitter, 520, 'lowpass', 0.2, 1.0);
    }
  }

  /** Snappy bowstring twang + high-velocity arrow whistle */
  public playBowShot(isCrit = false): void {
    const jitter = 0.95 + Math.random() * 0.1;
    this.playTone(390 * jitter, 185, 0.085, 'triangle', 0.18);
    this.playNoiseBurst(0.09, 4400 * jitter, 1400, 'bandpass', 0.2, 2.2);
    if (isCrit) {
      this.playTone(1180 * jitter, 1680, 0.11, 'sine', 0.11, 0.02);
      this.playTone(200, 42, 0.11, 'sine', 0.25, 0.025);
    }
  }

  /** Explosive critical strike SFX */
  public playCrit(): void {
    const jitter = 0.95 + Math.random() * 0.1;
    this.playTone(230 * jitter, 34, 0.16, 'sine', 0.34);
    this.playTone(880 * jitter, 220, 0.12, 'sawtooth', 0.16);
    this.playNoiseBurst(0.12, 3800, 700, 'bandpass', 0.26, 1.3);
    this.playTone(1380 * jitter, 1840, 0.14, 'triangle', 0.13, 0.03);
  }

  public playFireMagic(): void {
    this.playNoiseBurst(0.32, 1450, 210, 'lowpass', 0.26, 1.1);
    this.playTone(280, 52, 0.3, 'sawtooth', 0.17);
    this.playTone(165, 36, 0.22, 'sine', 0.24);
    this.playTone(640, 210, 0.2, 'triangle', 0.11, 0.04);
  }

  public playIceMagic(): void {
    this.playNoiseBurst(0.26, 4600, 1200, 'bandpass', 0.18, 2.4);
    this.playTone(1240, 1980, 0.18, 'sine', 0.13);
    this.playTone(1660, 880, 0.22, 'triangle', 0.1, 0.05);
    this.playTone(180, 46, 0.14, 'sine', 0.2, 0.04);
  }

  /** Heavy multi-layered skill impact for AoE & burst skills */
  public playHeavySkill(
    kind: 'phys' | 'fire' | 'ice' | 'lightning' | 'holy' | 'dark' = 'phys'
  ): void {
    this.playTone(185, 28, 0.26, 'sine', 0.36);
    this.playNoiseBurst(0.24, 2400, 320, 'lowpass', 0.28, 1.2);
    if (kind === 'phys') {
      this.playTone(540, 110, 0.18, 'sawtooth', 0.18);
      this.playNoiseBurst(0.14, 3800, 900, 'bandpass', 0.24, 1.6, 0.04);
    } else if (kind === 'fire') {
      this.playTone(240, 48, 0.32, 'sawtooth', 0.2);
      this.playNoiseBurst(0.34, 1600, 190, 'lowpass', 0.3, 1.0, 0.03);
    } else if (kind === 'ice') {
      this.playTone(1480, 2240, 0.22, 'sine', 0.14);
      this.playTone(1120, 420, 0.25, 'triangle', 0.12, 0.05);
    } else if (kind === 'lightning') {
      this.playNoiseBurst(0.18, 5200, 950, 'bandpass', 0.28, 1.8);
      this.playTone(1200, 190, 0.2, 'sawtooth', 0.15, 0.02);
    } else if (kind === 'holy') {
      this.playTone(659.25, 1318.5, 0.26, 'sine', 0.15);
      this.playTone(987.77, 1567.98, 0.28, 'triangle', 0.12, 0.05);
    } else {
      this.playTone(140, 34, 0.32, 'sawtooth', 0.2);
      this.playTone(310, 88, 0.28, 'square', 0.11, 0.04);
    }
  }

  /** Ultimate finisher smash (Asura Strike / Spiral Pierce finisher) */
  public playAsuraSmash(): void {
    this.playNoiseBurst(0.06, 900, 3200, 'bandpass', 0.16, 1.5);
    this.playTone(240, 26, 0.4, 'sine', 0.42, 0.04);
    this.playNoiseBurst(0.32, 3400, 240, 'lowpass', 0.34, 1.1, 0.045);
    this.playTone(440, 880, 0.26, 'sawtooth', 0.15, 0.05);
    this.playTone(1046.5, 1567.98, 0.32, 'triangle', 0.14, 0.07);
  }

  public playHeal(): void {
    this.playTone(523.25, 783.99, 0.22, 'sine', 0.12);
    this.playTone(783.99, 1046.5, 0.26, 'sine', 0.12, 0.09);
  }

  public playLoot(): void {
    this.playTone(880, 1318.5, 0.12, 'sine', 0.1);
  }

  public playLevelUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.03, 0.28, 'triangle', 0.14, idx * 0.095);
    });
  }

  public playMvpSpawn(): void {
    this.playTone(180, 110, 0.45, 'sawtooth', 0.18);
    this.playNoiseBurst(0.35, 900, 220, 'lowpass', 0.22, 1.2);
    this.playTone(330, 440, 0.5, 'sawtooth', 0.16, 0.18);
  }

  public playMvpVictory(): void {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    fanfare.forEach((n, i) => {
      this.playTone(n, n, 0.38, 'triangle', 0.15, i * 0.11);
    });
  }

  public playClick(): void {
    this.playTone(620, 480, 0.06, 'sine', 0.06);
  }
}

export const soundEngine = new SoundEngine();
