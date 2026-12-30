/**
 * Multi-layered Web Audio synthesis profiles for BLOCK IN JAM.
 * Material identity: tactile acrylic, brushed vault metal, warm ceramic & crystal glass.
 * Every profile accepts ±3% micro-variation via `p.jitter` so rapid play never sounds robotic.
 */

import {
  playModeCombo,
  playModeLevelWin,
  playPrismClearFoley,
  playPrismSlideFoley,
  playUiSound,
  type SoundProfileMode,
} from './modeSoundProfiles';

export type { SoundProfileMode };

export type SoundEffectId =
  | 'blockGrab'
  | 'cellStep'
  | 'slideStep'
  | 'snapLock'
  | 'wallBump'
  | 'doorExit'
  | 'colorMerge'
  | 'combo'
  | 'colorTilesSlide'
  | 'colorTilesClear'
  | 'specialTrigger'
  | 'boosterUndo'
  | 'boosterHold'
  | 'boosterOverride'
  | 'boosterHint'
  | 'deadlock'
  | 'levelWin'
  | 'levelFail'
  | 'uiClick'
  | 'uiConfirm'
  | 'uiBack'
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
  velocity?: number;
  profile: SoundProfileMode;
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

function playMarimba(
  p: SoundPlayContext,
  freq: number,
  startOffset: number,
  duration: number,
  peak: number
): void {
  // Warm wooden/acrylic marimba fundamental + tuned 4x overtone transient
  playTone(p, 'sine', freq, freq * 1.002, startOffset, duration, peak);
  playTone(p, 'triangle', freq * 4.0, freq * 3.96, startOffset, Math.min(0.085, duration * 0.34), peak * 0.24, 5200);
}

export function dispatchSoundProfile(id: SoundEffectId, p: SoundPlayContext): void {
  const j = p.jitter;
  const vel = Math.max(0, Math.min(1, p.velocity ?? 0.6));

  switch (id) {
    case 'blockGrab':
      // Crisp acrylic/wood touch transient + warm low-mid pickup body
      playFilteredNoise(p, p.warmNoise, 'bandpass', j(1850), j(1120), 2.4, 0, 0.018, 0.09);
      playTone(p, 'triangle', j(225), j(320), 0, 0.042, 0.145, 980);
      playTone(p, 'sine', j(125), j(165), 0, 0.036, 0.11);
      return;

    case 'cellStep':
      // Delicate velocity-sensitive ASMR notch click as block crosses a cell line
      playFilteredNoise(
        p,
        p.warmNoise,
        'bandpass',
        j(1050 + vel * 950),
        j(760 + vel * 480),
        3.6,
        0,
        0.016,
        0.032 + vel * 0.038
      );
      playTone(
        p,
        'sine',
        j(460 + vel * 190),
        j(340 + vel * 120),
        0,
        0.022,
        0.024 + vel * 0.026
      );
      return;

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

    case 'wallBump': {
      // Velocity-scaled muffled soft rubber/wood thud + damped air puff
      const bodyPeak = 0.16 + vel * 0.16;
      playTone(p, 'sine', j(112 + vel * 14), j(40), 0, 0.145, bodyPeak, 215 + vel * 60);
      playFilteredNoise(p, p.warmNoise, 'lowpass', j(220 + vel * 90), 95, 1.3, 0, 0.052, 0.055 + vel * 0.035);
      return;
    }

    case 'doorExit': {
      // Vacuum-pop transient + crystalline marimba note escalating up pentatonic scale
      const comboStep = Math.min(Math.max(0, Math.floor(p.combo ?? 1) - 1), PENTATONIC_HZ.length - 1);
      const noteHz = j(PENTATONIC_HZ[comboStep], 0.016);
      playTone(p, 'sine', j(255), j(590), 0, 0.032, 0.14);
      playFilteredNoise(p, p.noise, 'bandpass', j(440), j(2150), 2.1, 0, 0.088, 0.072);
      playMarimba(p, noteHz, 0.018, 0.34, 0.145);
      if ((p.combo ?? 1) >= 2) {
        playBell(p, noteHz * 1.498, 0.048, 0.32, 0.08);
        playTone(p, 'sine', noteHz * 2.0, noteHz * 2.01, 0.07, 0.26, 0.05);
      } else {
        playTone(p, 'sine', noteHz * 2.0, noteHz * 2.0, 0.05, 0.2, 0.045);
      }
      return;
    }

    case 'boosterUndo':
      // Soft reverse-rewind felt-marimba fifth + airy reverse brush
      playFilteredNoise(p, p.warmNoise, 'bandpass', j(1450), j(420), 2.5, 0, 0.12, 0.055);
      playMarimba(p, 659.25, 0, 0.18, 0.11);
      playMarimba(p, 493.88, 0.065, 0.26, 0.12);
      return;

    case 'boosterHold':
      // Warm magnetic lift interval + crisp latch snap
      playTone(p, 'triangle', j(1760), j(840), 0, 0.018, 0.065);
      playTone(p, 'sine', 392.0, 587.33, 0.01, 0.11, 0.11, 1400);
      playBell(p, 783.99, 0.055, 0.26, 0.09);
      return;

    case 'boosterOverride':
      // Crisp crystalline shatter + resonant low unlock punch + shimmer
      playTone(p, 'sine', j(140), j(52), 0, 0.16, 0.22, 320);
      playFilteredNoise(p, p.noise, 'bandpass', j(2400), j(5200), 1.9, 0, 0.16, 0.1);
      playBell(p, 1174.66, 0.02, 0.28, 0.1);
      playBell(p, 1567.98, 0.06, 0.34, 0.09);
      return;

    case 'boosterHint':
      // Warm luminous ascending fifth crystal bell chime
      playBell(p, 783.99, 0, 0.28, 0.11);
      playBell(p, 1174.66, 0.085, 0.42, 0.12);
      playTone(p, 'sine', 1567.98, 1567.98, 0.14, 0.34, 0.055);
      return;

    case 'deadlock':
      // Non-intrusive, warm soft double-bass two-note cue (D3 -> A2)
      playTone(p, 'sine', 146.83, 142, 0, 0.22, 0.16, 480);
      playTone(p, 'triangle', 146.83, 142, 0, 0.2, 0.06, 380);
      playTone(p, 'sine', 110.0, 105, 0.19, 0.38, 0.17, 420);
      playTone(p, 'triangle', 110.0, 105, 0.19, 0.34, 0.065, 340);
      return;

    case 'colorMerge':
    case 'combo':
      playModeCombo(p, p.combo ?? 1);
      return;

    case 'colorTilesSlide':
      playPrismSlideFoley(p);
      return;

    case 'colorTilesClear':
      playPrismClearFoley(p, p.combo ?? 1);
      return;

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
      playModeLevelWin(p);
      return;

    case 'levelFail':
      // Gentle, non-harsh descending warm chord
      playTone(p, 'sine', 329.63, 318, 0, 0.24, 0.14, 900);
      playTone(p, 'triangle', 293.66, 282, 0.11, 0.26, 0.11, 800);
      playTone(p, 'sine', 246.94, 232, 0.22, 0.42, 0.14, 650);
      return;

    case 'uiClick':
    case 'uiConfirm':
    case 'uiBack':
    case 'modalOpen':
      playUiSound(id, p);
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
