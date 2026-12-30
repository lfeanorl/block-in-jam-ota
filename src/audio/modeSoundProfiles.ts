/**
 * Mode-specific procedural soundscapes & refined UI audio signatures.
 * - `campaign`: Warm acrylic/wood marimba & mechanical notch feel.
 * - `prism`: Crystalline glass/kalimba shimmer & airy refraction.
 * - `endless`: Energetic modern arcade synth-percussive punch.
 * - `menu`: Clean studio tactile confirmation & navigation ticks.
 */

export type SoundProfileMode = 'campaign' | 'prism' | 'endless' | 'menu';

export interface ModeSynthContext {
  ctx: AudioContext;
  out: AudioNode;
  noise: AudioBuffer;
  warmNoise: AudioBuffer;
  now: number;
  jitter: (value: number, pct?: number) => number;
  combo?: number;
  velocity?: number;
  profile: SoundProfileMode;
}

const PENTATONIC_HZ = [
  523.25, 587.33, 659.25, 783.99, 880.0,
  1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
] as const;

const PRISM_HZ = [
  659.25, 783.99, 987.77, 1174.66, 1318.51,
  1567.98, 1975.53, 2349.32, 2637.02, 3135.96,
] as const;

const ARCADE_HZ = [
  440.0, 523.25, 587.33, 659.25, 783.99,
  880.0, 1046.5, 1174.66, 1318.51, 1567.98,
] as const;

function tone(
  p: ModeSynthContext,
  type: OscillatorType,
  fStart: number,
  fEnd: number,
  offset: number,
  dur: number,
  peak: number,
  lpFreq?: number
): void {
  const start = p.now + offset;
  const osc = p.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(fStart, start);
  if (fEnd !== fStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), start + dur);
  }
  const gain = p.ctx.createGain();
  gain.gain.setValueAtTime(0.0008, start);
  gain.gain.linearRampToValueAtTime(peak, start + Math.min(0.011, dur * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);
  if (lpFreq) {
    const lp = p.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(lpFreq, start);
    osc.connect(lp);
    lp.connect(gain);
  } else {
    osc.connect(gain);
  }
  gain.connect(p.out);
  osc.start(start);
  osc.stop(start + dur + 0.015);
}

function noiseBurst(
  p: ModeSynthContext,
  buffer: AudioBuffer,
  filterType: BiquadFilterType,
  fStart: number,
  fEnd: number,
  q: number,
  offset: number,
  dur: number,
  peak: number
): void {
  const start = p.now + offset;
  const src = p.ctx.createBufferSource();
  src.buffer = buffer;
  const filter = p.ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.setValueAtTime(q, start);
  filter.frequency.setValueAtTime(fStart, start);
  if (fEnd !== fStart) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, fEnd), start + dur);
  }
  const gain = p.ctx.createGain();
  gain.gain.setValueAtTime(0.0008, start);
  gain.gain.linearRampToValueAtTime(peak, start + Math.min(0.016, dur * 0.28));
  gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(p.out);
  src.start(start);
  src.stop(start + dur + 0.02);
}

function crystalBell(p: ModeSynthContext, hz: number, offset: number, dur: number, peak: number): void {
  tone(p, 'sine', hz, hz, offset, dur, peak);
  tone(p, 'sine', hz * 2.003, hz * 2.001, offset, dur * 0.62, peak * 0.24);
  tone(p, 'triangle', hz * 3.01, hz * 3.0, offset, dur * 0.34, peak * 0.14);
}

function warmMarimba(p: ModeSynthContext, hz: number, offset: number, dur: number, peak: number): void {
  tone(p, 'sine', hz, hz * 1.002, offset, dur, peak);
  tone(p, 'triangle', hz * 4.0, hz * 3.96, offset, Math.min(0.085, dur * 0.34), peak * 0.22, 4800);
}

function synthPop(p: ModeSynthContext, hz: number, offset: number, dur: number, peak: number): void {
  tone(p, 'sawtooth', hz, hz * 1.015, offset, dur, peak * 0.62, 2200);
  tone(p, 'square', hz * 0.5, hz * 0.5, offset, dur * 0.72, peak * 0.28, 1200);
}

export function playUiSound(kind: 'uiClick' | 'uiConfirm' | 'uiBack' | 'modalOpen', p: ModeSynthContext): void {
  const j = p.jitter;
  const isPrism = p.profile === 'prism';
  const isEndless = p.profile === 'endless';

  if (kind === 'uiClick') {
    if (isPrism) {
      tone(p, 'sine', j(1480), j(1120), 0, 0.03, 0.075);
      tone(p, 'triangle', j(2960), j(2100), 0, 0.018, 0.04);
      return;
    }
    if (isEndless) {
      tone(p, 'square', j(760), j(520), 0, 0.022, 0.045, 2100);
      tone(p, 'sine', j(320), j(180), 0, 0.024, 0.065);
      return;
    }
    tone(p, 'triangle', j(1420), j(680), 0, 0.02, 0.082);
    tone(p, 'sine', j(340), j(185), 0, 0.024, 0.075);
    return;
  }

  if (kind === 'uiConfirm') {
    // Rich tactile confirmation tap for primary cards & CTAs
    tone(p, 'triangle', j(160), j(92), 0, 0.055, 0.14, 720);
    if (isPrism) {
      crystalBell(p, j(880), 0.008, 0.15, 0.085);
      crystalBell(p, j(1318.5), 0.042, 0.19, 0.075);
    } else if (isEndless) {
      synthPop(p, j(587.33), 0, 0.075, 0.09);
      synthPop(p, j(880), 0.04, 0.12, 0.095);
    } else {
      warmMarimba(p, j(523.25), 0, 0.12, 0.11);
      warmMarimba(p, j(783.99), 0.038, 0.16, 0.1);
    }
    return;
  }

  if (kind === 'uiBack') {
    // Soft descending settle cue for back / close actions
    noiseBurst(p, p.warmNoise, 'bandpass', j(980), j(380), 2.4, 0, 0.055, 0.042);
    tone(p, 'sine', j(440), j(293.66), 0, 0.085, 0.085, 1400);
    tone(p, 'triangle', j(659.25), j(440), 0.01, 0.07, 0.032, 1200);
    return;
  }

  // modalOpen
  noiseBurst(p, p.warmNoise, 'bandpass', j(480), j(1380), 2.2, 0, 0.075, 0.055);
  tone(p, 'sine', j(isPrism ? 660 : 520), j(isPrism ? 990 : 740), 0.008, 0.11, 0.068);
}

export function playModeCombo(p: ModeSynthContext, comboRaw = 1): void {
  const j = p.jitter;
  const idx = Math.min(Math.max(0, Math.floor(comboRaw) - 1), 9);

  if (p.profile === 'prism') {
    const root = j(PRISM_HZ[idx], 0.015);
    crystalBell(p, root, 0, 0.36, 0.125);
    crystalBell(p, root * 1.25, 0.028, 0.3, 0.08);
    noiseBurst(p, p.noise, 'highpass', 4200, 6800, 1.3, 0.01, 0.12, 0.028);
    return;
  }

  if (p.profile === 'endless') {
    const root = j(ARCADE_HZ[idx], 0.015);
    tone(p, 'sine', j(150), j(58), 0, 0.09, 0.18, 420);
    synthPop(p, root, 0, 0.16, 0.125);
    synthPop(p, root * 1.498, 0.045, 0.18, 0.11);
    noiseBurst(p, p.noise, 'bandpass', 1800, 3800, 2.0, 0.01, 0.07, 0.05);
    return;
  }

  const root = j(PENTATONIC_HZ[idx], 0.02);
  warmMarimba(p, root, 0, 0.32, 0.155);
  tone(p, 'triangle', root * 1.498, root * 1.5, 0.032, 0.28, 0.105, 2200);
  tone(p, 'sine', root * 2.0, root * 2.01, 0.058, 0.24, 0.06);
}

export function playModeLevelWin(p: ModeSynthContext): void {
  if (p.profile === 'prism') {
    // Bright crystalline prism chord & shimmering high harmonic melody
    tone(p, 'sine', 329.63, 329.63, 0, 0.78, 0.09, 980);
    [659.25, 830.61, 987.77, 1318.51, 1661.22].forEach((hz, i) => {
      crystalBell(p, hz, i * 0.055, 0.66 - i * 0.03, 0.118);
    });
    noiseBurst(p, p.noise, 'highpass', 3600, 7200, 1.2, 0.06, 0.26, 0.028);
    return;
  }

  if (p.profile === 'endless') {
    // Punchy energetic arcade fanfare
    tone(p, 'sine', 196, 130.81, 0, 0.2, 0.2, 420);
    [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => {
      synthPop(p, hz, i * 0.052, 0.22, 0.115);
    });
    crystalBell(p, 1567.98, 0.22, 0.44, 0.11);
    return;
  }

  // Campaign warm marimba & acrylic bell victory chord
  tone(p, 'sine', 261.63, 261.63, 0, 0.74, 0.125, 600);
  tone(p, 'triangle', 392.0, 392.0, 0.035, 0.66, 0.055, 920);
  [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((hz, i) => {
    warmMarimba(p, hz, i * 0.062, 0.56 - i * 0.025, 0.138);
  });
}

export function playPrismSlideFoley(p: ModeSynthContext): void {
  // Silky crystal glass whisper glide
  noiseBurst(p, p.noise, 'bandpass', p.jitter(920), p.jitter(2200), 3.1, 0, 0.088, 0.052);
  tone(p, 'sine', p.jitter(987.77), p.jitter(1174.66), 0.006, 0.055, 0.052);
  tone(p, 'sine', p.jitter(440), p.jitter(523.25), 0.006, 0.048, 0.05);
}

export function playPrismClearFoley(p: ModeSynthContext, comboRaw = 1): void {
  const step = Math.min(Math.max(0, comboRaw - 1), 6);
  const base = p.jitter(PRISM_HZ[step], 0.015);
  crystalBell(p, base, 0, 0.38, 0.12);
  crystalBell(p, base * 1.498, 0.038, 0.34, 0.085);
  noiseBurst(p, p.noise, 'highpass', 3800, 7400, 1.4, 0.015, 0.14, 0.03);
  tone(p, 'sine', p.jitter(1046.5), p.jitter(1046.5), 0.095, 0.16, 0.09);
  tone(p, 'sine', p.jitter(1318.51), p.jitter(1318.51), 0.145, 0.24, 0.105);
}
