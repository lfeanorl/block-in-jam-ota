/**
 * Multi-layered Web Audio synthesis profiles for BLOCK IN JAM.
 * Material identity: tactile acrylic, brushed vault metal, warm ceramic & crystal glass.
 * Every profile accepts ±3% micro-variation via `p.jitter` so rapid play never sounds robotic.
 */

export type SoundEffectId =
  | 'slideStep'
  | 'snapLock'
  | 'wallBump'
  | 'doorExit'
  | 'colorMerge'
  | 'combo'
  | 'colorTilesSlide'
  | 'colorTilesClear'
  | 'specialTrigger'
  | 'levelWin'
  | 'levelFail'
  | 'uiClick'
  | 'modalOpen'
  | 'coinEarn'
  | 'diamondEarn'
  | 'shopBuy'
  | 'achievementUnlock'
  | 'lockedShake';

export interface SoundPlayContext {
  ctx: AudioContext;
  out: AudioNode;
  noise: AudioBuffer;
  warmNoise: AudioBuffer;
  now: number;
  jitter: (value: number, pct?: number) => number;
  combo?: number;
}

const PENTATONIC_HZ = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0, // A5
  1046.5, // C6
  1174.66, // D6
  1318.51, // E6
  1567.98, // G6
  1760.0, // A6
] as const;

function playTone(
  p: SoundPlayContext,
  type: OscillatorType,
  fStart: number,
  fEnd: number,
  startOffset: number,
  duration: number,
  peak: number,
  filterFreq?: number
): void {
  const { ctx, out, now } = p;
  const start = now + startOffset;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(fStart, start);
  if (fEnd !== fStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), start + duration);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0008, start);
  gain.gain.linearRampToValueAtTime(peak, start + Math.min(0.012, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);

  if (filterFreq) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(filterFreq, start);
    osc.connect(lp);
    lp.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(out);
  osc.start(start);
  osc.stop(start + duration + 0.015);
}

function playFilteredNoise(
  p: SoundPlayContext,
  buffer: AudioBuffer,
  filterType: BiquadFilterType,
  fStart: number,
  fEnd: number,
  q: number,
  startOffset: number,
  duration: number,
  peak: number
): void {
  const { ctx, out, now } = p;
  const start = now + startOffset;
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.setValueAtTime(q, start);
  filter.frequency.setValueAtTime(fStart, start);
  if (fEnd !== fStart) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, fEnd), start + duration);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0008, start);
  gain.gain.linearRampToValueAtTime(peak, start + Math.min(0.018, duration * 0.28));
  gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  src.start(start);
  src.stop(start + duration + 0.02);
}

function playBell(
  p: SoundPlayContext,
  freq: number,
  startOffset: number,
  duration: number,
  peak: number
): void {
  playTone(p, 'sine', freq, freq, startOffset, duration, peak);
  playTone(p, 'triangle', freq * 2.0, freq * 2.0, startOffset, duration * 0.48, peak * 0.28);
  playTone(p, 'sine', freq * 3.01, freq * 3.0, startOffset, duration * 0.26, peak * 0.12);
}

function playPentatonicChord(p: SoundPlayContext, comboRaw = 1): void {
  const idx = Math.min(Math.max(0, Math.floor(comboRaw) - 1), PENTATONIC_HZ.length - 1);
  const root = p.jitter(PENTATONIC_HZ[idx], 0.02);
  // Warm root + fifth + gentle octave shimmer
  playTone(p, 'sine', root, root * 1.004, 0, 0.36, 0.17);
  playTone(p, 'triangle', root * 1.498, root * 1.5, 0.032, 0.31, 0.11, 2400);
  playTone(p, 'sine', root * 2.0, root * 2.01, 0.06, 0.28, 0.07);
  playFilteredNoise(p, p.noise, 'highpass', 3200, 5200, 1.4, 0.02, 0.11, 0.022);
}

export function dispatchSoundProfile(id: SoundEffectId, p: SoundPlayContext): void {
  const j = p.jitter;

  switch (id) {
    case 'slideStep':
      // Smooth acrylic friction + delicate glass/wood micro-tick
      playFilteredNoise(p, p.warmNoise, 'bandpass', j(420), j(920), 2.8, 0, 0.095, 0.085);
      playTone(p, 'triangle', j(1650), j(720), 0.012, 0.022, 0.055);
      return;

    case 'snapLock':
      // Sub-bass body thump + crisp acrylic top-click + warm middle resonance
      playTone(p, 'sine', j(155), j(62), 0, 0.075, 0.24, 520);
      playTone(p, 'triangle', j(390), j(180), 0, 0.034, 0.1, 1400);
      playTone(p, 'triangle', j(2150), j(820), 0, 0.022, 0.095);
      return;

    case 'wallBump':
      // Dampened soft rubber thud + muted air puff
      playTone(p, 'sine', j(108), j(42), 0, 0.155, 0.3, 210);
      playFilteredNoise(p, p.warmNoise, 'lowpass', j(250), 110, 1.2, 0, 0.05, 0.07);
      return;

    case 'doorExit':
      // Airy swoosh + crystalline confirmation ping
      playFilteredNoise(p, p.noise, 'bandpass', j(380), j(1920), 2.2, 0, 0.125, 0.095);
      playBell(p, j(1046.5, 0.02), 0.035, 0.26, 0.1);
      playTone(p, 'sine', j(1568, 0.02), j(1568, 0.02), 0.07, 0.22, 0.065);
      return;

    case 'colorMerge':
    case 'combo':
      playPentatonicChord(p, p.combo ?? 1);
      return;

    case 'colorTilesSlide':
      // Tactile ceramic/stone collective slide
      playFilteredNoise(p, p.warmNoise, 'bandpass', j(260), j(610), 2.5, 0, 0.095, 0.095);
      playTone(p, 'triangle', j(520), j(240), 0.008, 0.036, 0.065, 1100);
      playTone(p, 'sine', j(185), j(92), 0.008, 0.055, 0.14, 480);
      return;

    case 'colorTilesClear': {
      // Sparkling glass bell + joyful "+1 move" ascending double note
      const step = Math.min(Math.max(0, (p.combo ?? 1) - 1), 6);
      const base = j(PENTATONIC_HZ[step] * 1.25, 0.02);
      playBell(p, base, 0, 0.36, 0.13);
      playBell(p, base * 1.5, 0.04, 0.32, 0.09);
      playTone(p, 'sine', j(783.99, 0.015), j(783.99, 0.015), 0.09, 0.16, 0.11);
      playTone(p, 'sine', j(1046.5, 0.015), j(1046.5, 0.015), 0.145, 0.26, 0.125);
      return;
    }

    case 'specialTrigger':
      // Cinematic sub drop + bandpass energy sweep + shimmering chord
      playTone(p, 'sine', j(96), j(36), 0, 0.26, 0.26, 280);
      playFilteredNoise(p, p.noise, 'bandpass', j(600), j(2900), 1.8, 0, 0.24, 0.12);
      [440, 554.37, 659.25, 880, 1108.73].forEach((hz, i) => {
        playTone(
          p,
          i % 2 === 0 ? 'triangle' : 'sine',
          j(hz, 0.015),
          j(hz * 1.04, 0.015),
          0.02 + i * 0.032,
          0.3,
          0.12
        );
      });
      return;

    case 'levelWin':
      // 4-note major-9th victory arpeggio with harmonic bloom
      [523.25, 659.25, 783.99, 987.77].forEach((hz, i) => {
        playBell(p, hz, i * 0.068, 0.56 - i * 0.03, 0.145);
      });
      playTone(p, 'sine', 1174.66, 1174.66, 0.22, 0.52, 0.075);
      return;

    case 'levelFail':
      // Gentle, non-harsh descending warm chord
      playTone(p, 'sine', 329.63, 318, 0, 0.24, 0.14, 900);
      playTone(p, 'triangle', 293.66, 282, 0.11, 0.26, 0.11, 800);
      playTone(p, 'sine', 246.94, 232, 0.22, 0.42, 0.14, 650);
      return;

    case 'uiClick':
      // Crisp micro mechanical switch tick
      playTone(p, 'triangle', j(1550), j(680), 0, 0.018, 0.085);
      playTone(p, 'sine', j(330), j(175), 0, 0.022, 0.075);
      return;

    case 'modalOpen':
      // Soft glass puff + gentle rising harmonic
      playFilteredNoise(p, p.warmNoise, 'bandpass', j(450), j(1320), 2.4, 0, 0.08, 0.06);
      playTone(p, 'sine', j(520, 0.02), j(740, 0.02), 0.01, 0.11, 0.065);
      return;

    case 'coinEarn':
      // Bright metallic double-clink
      playBell(p, j(1568, 0.02), 0, 0.14, 0.1);
      playBell(p, j(2093, 0.02), 0.055, 0.24, 0.11);
      return;

    case 'diamondEarn':
      // Sparkling crystalline triad
      playBell(p, j(1318.5, 0.015), 0, 0.22, 0.095);
      playBell(p, j(1760, 0.015), 0.05, 0.26, 0.1);
      playBell(p, j(2637, 0.015), 0.1, 0.34, 0.085);
      return;

    case 'shopBuy':
      // Crisp purchase latch + warm confirmation interval
      playTone(p, 'triangle', j(1750), j(760), 0, 0.022, 0.08);
      playBell(p, 659.25, 0.03, 0.22, 0.11);
      playBell(p, 987.77, 0.085, 0.32, 0.125);
      return;

    case 'achievementUnlock':
      // Noble warm 3-note bell fanfare
      playBell(p, 783.99, 0, 0.26, 0.115);
      playBell(p, 987.77, 0.075, 0.3, 0.12);
      playBell(p, 1174.66, 0.15, 0.48, 0.14);
      return;

    case 'lockedShake':
      // Muted mechanical double-rattle
      playTone(p, 'sine', j(136), j(88), 0, 0.055, 0.2, 280);
      playTone(p, 'sine', j(114), j(72), 0.06, 0.065, 0.18, 250);
      playFilteredNoise(p, p.warmNoise, 'lowpass', 260, 140, 1.1, 0, 0.04, 0.045);
      return;
  }
}
