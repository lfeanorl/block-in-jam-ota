import { dispatchSoundProfile, type SoundEffectId, type SoundProfileMode } from './soundProfiles';

const UI_SOUND_IDS = new Set<SoundEffectId>(['uiClick', 'uiConfirm', 'uiBack', 'modalOpen']);

/**
 * Studio-grade procedural Web Audio engine for BLOCK IN JAM.
 * Master chain: Warmth EQ -> Silk Lowpass -> Dry/Wet Room Reverb -> DynamicsCompressor -> Master Gain.
 * 100% offline, zero external audio assets, zero clipping under rapid input.
 */
export class ProSoundEngine {
  private ctx: AudioContext | null = null;
  private busNode: AudioNode | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private warmNoiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private uiSoundsEnabled = true;
  private profile: SoundProfileMode = 'menu';
  private volume = 0.8;
  private lastPlayedMs = new Map<SoundEffectId, number>();
  private lastUiPlayedMs = 0;
  private lastFrictionMs = 0;
  private autoUnlockBound = false;
  private sfxPlayCount = 0;

  constructor() {
    this.bindAutoUnlock();
  }

  private bindAutoUnlock(): void {
    if (this.autoUnlockBound || typeof window === 'undefined') return;
    this.autoUnlockBound = true;
    const onGesture = () => {
      this.unlock();
      if (this.ctx?.state === 'running') {
        window.removeEventListener('pointerdown', onGesture);
        window.removeEventListener('touchstart', onGesture);
        window.removeEventListener('keydown', onGesture);
      }
    };
    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('touchstart', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture, { passive: true });
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyMasterGain();
  }

  isMuted(): boolean {
    return this.muted;
  }

  setUiSoundsEnabled(enabled: boolean): void {
    this.uiSoundsEnabled = Boolean(enabled);
  }

  isUiSoundsEnabled(): boolean {
    return this.uiSoundsEnabled;
  }

  setSoundProfile(mode: SoundProfileMode): void {
    this.profile = mode;
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.soundProfile = mode;
    }
  }

  getSoundProfile(): SoundProfileMode {
    return this.profile;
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

      // Subtle master warmth & silky high ceiling
      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowshelf';
      warmth.frequency.setValueAtTime(185, ctx.currentTime);
      warmth.gain.setValueAtTime(2.2, ctx.currentTime);

      const silkCeiling = ctx.createBiquadFilter();
      silkCeiling.type = 'lowpass';
      silkCeiling.frequency.setValueAtTime(11500, ctx.currentTime);
      silkCeiling.Q.setValueAtTime(0.7, ctx.currentTime);

      // Dry / subtle procedural room reverb parallel split
      const dryGain = ctx.createGain();
      dryGain.gain.setValueAtTime(0.84, ctx.currentTime);

      const wetSend = ctx.createGain();
      wetSend.gain.setValueAtTime(0.16, ctx.currentTime);

      const convolver = ctx.createConvolver();
      convolver.buffer = this.createRoomImpulse(ctx);

      const reverbDamp = ctx.createBiquadFilter();
      reverbDamp.type = 'lowpass';
      reverbDamp.frequency.setValueAtTime(3400, ctx.currentTime);

      // Soft dynamics compressor prevents clipping/crackling during rapid combos
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-12, ctx.currentTime);
      compressor.knee.setValueAtTime(16, ctx.currentTime);
      compressor.ratio.setValueAtTime(5, ctx.currentTime);
      compressor.attack.setValueAtTime(0.002, ctx.currentTime);
      compressor.release.setValueAtTime(0.1, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(this.muted ? 0 : this.volume, ctx.currentTime);

      warmth.connect(silkCeiling);
      silkCeiling.connect(dryGain);
      silkCeiling.connect(wetSend);
      wetSend.connect(convolver);
      convolver.connect(reverbDamp);
      reverbDamp.connect(compressor);
      dryGain.connect(compressor);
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

  /**
   * Generates a compact stereo studio room impulse response (0.32s) with early reflections
   * and exponentially decaying warm noise — zero external audio files.
   */
  private createRoomImpulse(ctx: AudioContext): AudioBuffer {
    const durationSec = 0.32;
    const len = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 3.2);
        data[i] = (Math.random() * 2 - 1) * env * 0.55;
      }
      // Subtle early reflections for tactile studio depth
      const taps = [0.011, 0.023, 0.037, 0.056];
      taps.forEach((sec, idx) => {
        const pos = Math.floor((sec + ch * 0.003) * ctx.sampleRate);
        if (pos < len) {
          data[pos] += (idx % 2 === 0 ? 0.35 : -0.28) * Math.pow(0.75, idx);
        }
      });
    }
    return buffer;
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
      case 'blockGrab':
        return 35;
      case 'cellStep':
        return 42;
      case 'slideStep':
        return 45;
      case 'snapLock':
      case 'colorTilesSlide':
        return 55;
      case 'wallBump':
      case 'lockedShake':
        return 85;
      case 'uiClick':
      case 'uiConfirm':
      case 'uiBack':
      case 'modalOpen':
        return 25;
      case 'deadlock':
        return 600;
      default:
        return 0;
    }
  }

  private scheduleDispatch(id: SoundEffectId, opts?: { combo?: number; velocity?: number }): void {
    if (!this.ctx || !this.busNode || !this.noiseBuffer || !this.warmNoiseBuffer) return;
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
        velocity: opts?.velocity,
        profile: this.profile,
      });
      this.sfxPlayCount += 1;
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.lastSfx = id;
        document.documentElement.dataset.sfxCount = String(this.sfxPlayCount);
      }
    } catch {
      // Ignore transient Web Audio scheduling errors on restricted devices
    }
  }

  play(id: SoundEffectId, opts?: { combo?: number; velocity?: number }): void {
    if (this.muted || this.volume <= 0 || typeof window === 'undefined') return;
    const isUi = UI_SOUND_IDS.has(id);
    if (isUi && !this.uiSoundsEnabled) return;

    const nowMs = performance.now();
    if (isUi) {
      if (nowMs - this.lastUiPlayedMs < 55) return;
      this.lastUiPlayedMs = nowMs;
    } else {
      const minGap = this.minGapFor(id);
      if (minGap > 0) {
        const prev = this.lastPlayedMs.get(id) ?? 0;
        if (nowMs - prev < minGap) return;
        this.lastPlayedMs.set(id, nowMs);
      }
    }

    this.unlock();
    if (!this.ctx || !this.busNode || !this.noiseBuffer || !this.warmNoiseBuffer) {
      return;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx
        .resume()
        .then(() => {
          if (this.muted || this.volume <= 0) return;
          if (isUi && !this.uiSoundsEnabled) return;
          if (this.ctx?.state === 'running') {
            this.scheduleDispatch(id, opts);
          }
        })
        .catch(() => {});
      return;
    }

    if (this.ctx.state === 'running') {
      this.scheduleDispatch(id, opts);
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
