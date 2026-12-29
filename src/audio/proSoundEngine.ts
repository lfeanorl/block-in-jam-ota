import { dispatchSoundProfile, type SoundEffectId } from './soundProfiles';

/**
 * Studio-grade procedural Web Audio engine for BLOCK IN JAM.
 * Master chain: Warmth EQ -> DynamicsCompressorNode -> Master Gain -> Destination.
 * 100% offline, zero external audio assets, zero clipping under rapid input.
 */
export class ProSoundEngine {
  private ctx: AudioContext | null = null;
  private busNode: AudioNode | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private warmNoiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private volume = 0.8;
  private lastPlayedMs = new Map<SoundEffectId, number>();
  private lastFrictionMs = 0;
  private autoUnlockBound = false;

  constructor() {
    this.bindAutoUnlock();
  }

  private bindAutoUnlock(): void {
    if (this.autoUnlockBound || typeof window === 'undefined') return;
    this.autoUnlockBound = true;
    const onFirstGesture = () => {
      this.unlock();
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true, once: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true, once: true });
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyMasterGain();
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolume(volumePercent: number): void {
    const clamped = Math.max(0, Math.min(100, Number.isFinite(volumePercent) ? volumePercent : 80));
    this.volume = clamped / 100;
    this.applyMasterGain();
  }

  getVolume(): number {
    return Math.round(this.volume * 100);
  }

  private applyMasterGain(): void {
    if (!this.masterGain || !this.ctx) return;
    const target = this.muted ? 0 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.015);
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Subtle master warmth & high-end polish
      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowshelf';
      warmth.frequency.setValueAtTime(190, ctx.currentTime);
      warmth.gain.setValueAtTime(1.8, ctx.currentTime);

      const air = ctx.createBiquadFilter();
      air.type = 'highshelf';
      air.frequency.setValueAtTime(4200, ctx.currentTime);
      air.gain.setValueAtTime(1.2, ctx.currentTime);

      // Soft dynamics compressor prevents clipping/crackling during rapid combos
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.12, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(this.muted ? 0 : this.volume, ctx.currentTime);

      warmth.connect(air);
      air.connect(compressor);
      compressor.connect(master);
      master.connect(ctx.destination);

      this.busNode = warmth;
      this.masterGain = master;
      this.createNoiseBuffers(ctx);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffers(ctx: AudioContext): void {
    const length = Math.floor(ctx.sampleRate * 0.36);

    // Crisp white noise for glassy/airy swooshes
    const white = ctx.createBuffer(1, length, ctx.sampleRate);
    const wData = white.getChannelData(0);
    for (let i = 0; i < length; i++) {
      wData[i] = Math.random() * 2 - 1;
    }

    // Warm pink-leaning filtered noise for tactile acrylic/ceramic slides
    const warm = ctx.createBuffer(1, length, ctx.sampleRate);
    const pData = warm.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const wn = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + wn * 0.029;
      b1 = 0.985 * b1 + wn * 0.032;
      b2 = 0.95 * b2 + wn * 0.048;
      pData[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + wn * 0.18) * 1.45));
    }

    this.noiseBuffer = white;
    this.warmNoiseBuffer = warm;
  }

  private minGapFor(id: SoundEffectId): number {
    switch (id) {
      case 'slideStep':
        return 45;
      case 'snapLock':
      case 'colorTilesSlide':
        return 55;
      case 'wallBump':
      case 'lockedShake':
        return 95;
      case 'uiClick':
        return 25;
      default:
        return 0;
    }
  }

  play(id: SoundEffectId, opts?: { combo?: number }): void {
    if (this.muted || this.volume <= 0 || typeof window === 'undefined') return;
    const minGap = this.minGapFor(id);
    if (minGap > 0) {
      const nowMs = performance.now();
      const prev = this.lastPlayedMs.get(id) ?? 0;
      if (nowMs - prev < minGap) return;
      this.lastPlayedMs.set(id, nowMs);
    }

    this.unlock();
    if (
      !this.ctx ||
      !this.busNode ||
      !this.noiseBuffer ||
      !this.warmNoiseBuffer ||
      this.ctx.state !== 'running'
    ) {
      return;
    }

    try {
      if (id === 'snapLock') {
        this.playSeatFoley();
      }
      dispatchSoundProfile(id, {
        ctx: this.ctx,
        out: this.busNode,
        noise: this.noiseBuffer,
        warmNoise: this.warmNoiseBuffer,
        now: this.ctx.currentTime,
        jitter: (value: number, pct = 0.03) => value * (1 + (Math.random() * 2 - 1) * pct),
        combo: opts?.combo,
      });
    } catch {
      // Ignore transient Web Audio scheduling errors on restricted devices
    }
  }

  /**
   * Subtle velocity-sensitive acrylic drag friction foley layer.
   */
  playDragFriction(velocityPxPerSec = 400): void {
    if (this.muted || this.volume <= 0 || typeof window === 'undefined') return;
    const nowMs = performance.now();
    if (nowMs - this.lastFrictionMs < 55) return;
    this.lastFrictionMs = nowMs;

    this.unlock();
    if (!this.ctx || !this.busNode || !this.warmNoiseBuffer || this.ctx.state !== 'running') {
      return;
    }

    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const speedNorm = Math.max(0.15, Math.min(1, velocityPxPerSec / 1400));

      const src = ctx.createBufferSource();
      src.buffer = this.warmNoiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(650 + speedNorm * 1250, now);
      bp.Q.setValueAtTime(2.6, now);

      const gain = ctx.createGain();
      const peak = 0.015 + speedNorm * 0.04;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.052);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.busNode);
      src.start(now);
      src.stop(now + 0.06);
    } catch {
      // Ignore scheduling errors
    }
  }

  /**
   * Short filtered resonant body thump layered beneath block seat/snap lock.
   */
  private playSeatFoley(): void {
    if (!this.ctx || !this.busNode || !this.warmNoiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.042);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);

    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.linearRampToValueAtTime(0.14, now + 0.005);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.046);

    osc.connect(lp);
    lp.connect(thumpGain);
    thumpGain.connect(this.busNode);
    osc.start(now);
    osc.stop(now + 0.052);
  }
}

export const proSoundEngine = new ProSoundEngine();
