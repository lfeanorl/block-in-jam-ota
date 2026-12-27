/**
 * Procedural Web Audio API synthesizer tuned for BLOCK IN JAM Tactile Acrylic material feel.
 * Warm wood/resin clacks, smooth cartridge glides, crisp mechanical switch clicks.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private volume = 0.8;
  private noiseBuffer: AudioBuffer | null = null;
  private lastClackMs = 0;
  private lastBumpMs = 0;

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyMasterGain();
  }

  setVolume(volumePercent: number): void {
    const clamped = Math.max(0, Math.min(100, volumePercent));
    this.volume = clamped / 100;
    this.applyMasterGain();
  }

  getVolume(): number {
    return Math.round(this.volume * 100);
  }

  private applyMasterGain(): void {
    if (!this.masterGain || !this.ctx) return;
    const target = this.muted ? 0 : this.volume;
    this.masterGain.gain.setValueAtTime(target, this.ctx.currentTime);
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.35);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private ensureReady(): AudioContext | null {
    if (this.muted || this.volume <= 0) return null;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private getOutputNode(ctx: AudioContext): AudioNode {
    return this.masterGain ?? ctx.destination;
  }

  /**
   * 1) Smooth mechanical cartridge glide when pulling a block out of a drawer gate.
   */
  playDrawerSlide(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(3.2, now);
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.exponentialRampToValueAtTime(840, now + 0.14);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + 0.2);
  }

  /**
   * 2) Crisp precision mechanical switch click ("klik") for gate latch & pressure plates.
   */
  playLatchClick(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1950, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.032);

    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(420, now);
    body.frequency.exponentialRampToValueAtTime(190, now + 0.028);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.1, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    body.connect(bodyGain);
    bodyGain.connect(this.getOutputNode(ctx));

    osc.start(now);
    osc.stop(now + 0.042);
    body.start(now);
    body.stop(now + 0.036);
  }

  /**
   * 3) Warm tactile wood/acrylic resin clack ("tok") on collision/snap.
   */
  playBlockClack(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastClackMs < 95) return;
    this.lastClackMs = nowMs;

    const ctx = this.ensureReady();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pitchJitter = 0.94 + Math.random() * 0.12;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(185 * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(72 * pitchJitter, now + 0.085);

    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(420 * pitchJitter, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(150 * pitchJitter, now + 0.028);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    const hiGain = ctx.createGain();
    hiGain.gain.setValueAtTime(0.075, now);
    hiGain.gain.exponentialRampToValueAtTime(0.001, now + 0.034);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    bodyOsc.connect(hiGain);
    hiGain.connect(this.getOutputNode(ctx));

    osc.start(now);
    osc.stop(now + 0.1);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.04);
  }

  /**
   * 4) Solid dampened low thud when a locked or blocked gate rejects entry.
   */
  playBumpThud(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastBumpMs < 130) return;
    this.lastBumpMs = nowMs;

    const ctx = this.ensureReady();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.17);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutputNode(ctx));

    osc.start(now);
    osc.stop(now + 0.21);
  }

  /**
   * 5) Warm glass-marimba rising major-9th arpeggio chord on level completion.
   */
  playWinChord(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.062;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const overtone = ctx.createOscillator();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.56);

      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(0.001, start);
      overGain.gain.linearRampToValueAtTime(0.036, start + 0.008);
      overGain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);

      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      overtone.connect(overGain);
      overGain.connect(this.getOutputNode(ctx));

      osc.start(start);
      osc.stop(start + 0.6);
      overtone.start(start);
      overtone.stop(start + 0.16);
    });
  }

  /**
   * 6) Pitch-rising combo chime for Endless Mode line blasts (+1 semitone per combo).
   */
  playComboClear(combo: number): void {
    const ctx = this.ensureReady();
    if (!ctx) return;

    const now = ctx.currentTime;
    const semitoneShift = Math.min(Math.max(0, combo - 1), 10);
    const ratio = Math.pow(2, semitoneShift / 12);
    const baseFreq = 523.25 * ratio;

    [baseFreq, baseFreq * 1.25].forEach((freq, idx) => {
      const start = now + idx * 0.045;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);

      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  /**
   * 7) Short airy whoosh when flicking a block quickly across the board.
   */
  playFlickWhoosh(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(2.6, now);
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + 0.09);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.115);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + 0.125);
  }

  /**
   * 8) Energetic harmonic burst for Color Vacuum, Overdrive, Lightning, Prism & Golden Vault.
   */
  playSpecialBlast(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.036;
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, start + 0.24);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.17, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);

      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }
}

export const soundEngine = new SoundEngine();
