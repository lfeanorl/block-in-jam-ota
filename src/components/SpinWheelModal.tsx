import { useEffect, useRef, useState } from 'react';
import {
  SPIN_GEM_COST,
  SPIN_MAX_AD_PER_DAY,
  SPIN_WHEEL_SLICES,
  type SpinSliceSpec,
} from '../core/EconomyStore';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { soundEngine } from '../audio/SoundEngine';
import { useI18n } from '../i18n';

interface SpinWheelModalProps {
  theme: ThemeDefinition;
  gems: number;
  freeAvailable: boolean;
  adSpinsLeft: number;
  onConsumeSpin: (mode: 'free' | 'ad' | 'gems') => Promise<string | null>;
  onGrantReward: (sliceIndex: number, spinToken: string) => SpinSliceSpec | null;
  onClose: () => void;
}

const SLICE_COUNT = SPIN_WHEEL_SLICES.length; // 8
const SLICE_DEG = 360 / SLICE_COUNT; // 45
const CX = 130;
const CY = 130;
const R = 114;

function pickWeightedSliceIndex(): number {
  const total = SPIN_WHEEL_SLICES.reduce((s, sl) => s + sl.weight, 0);
  let r = Math.random() * total;
  for (let i = 0; i < SPIN_WHEEL_SLICES.length; i++) {
    r -= SPIN_WHEEL_SLICES[i].weight;
    if (r <= 0) return i;
  }
  return 0;
}

function buildWedgePath(index: number): string {
  const startAngle = ((index * SLICE_DEG - 90) * Math.PI) / 180;
  const endAngle = (((index + 1) * SLICE_DEG - 90) * Math.PI) / 180;
  const x1 = CX + R * Math.cos(startAngle);
  const y1 = CY + R * Math.sin(startAngle);
  const x2 = CX + R * Math.cos(endAngle);
  const y2 = CY + R * Math.sin(endAngle);
  return `M ${CX} ${CY} L ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2} Z`;
}

export function SpinWheelModal({
  theme,
  gems,
  freeAvailable,
  adSpinsLeft,
  onConsumeSpin,
  onGrantReward,
  onClose,
}: SpinWheelModalProps) {
  const { t } = useI18n();
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [pointerKick, setPointerKick] = useState(0);
  const [lastReward, setLastReward] = useState<SpinSliceSpec | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const rafRef = useRef<number | null>(null);
  const rotationRef = useRef(0);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const spinWithMode = async (mode: 'free' | 'ad' | 'gems') => {
    if (isSpinning) return;
    setNotice(null);
    setLastReward(null);
    soundEngine.unlock();

    const spinToken = await onConsumeSpin(mode);
    if (!spinToken) {
      setNotice(
        mode === 'gems' ? t('spin.lowGems', { cost: SPIN_GEM_COST }) : t('spin.unavail')
      );
      return;
    }

    const targetIdx = pickWeightedSliceIndex();
    // Slice i center starts at (i * 45 + 22.5) deg clockwise from top pointer
    const sliceCenter = targetIdx * SLICE_DEG + SLICE_DEG / 2;
    const jitter = (Math.random() - 0.5) * 16; // stay safely inside wedge
    const startRot = rotationRef.current;
    const desiredMod = (360 - ((sliceCenter + jitter) % 360) + 360) % 360;
    const currentMod = ((startRot % 360) + 360) % 360;
    const deltaAlign = (desiredMod - currentMod + 360) % 360;
    const targetRot = startRot + 360 * 5 + deltaAlign;

    const durationMs = 3400;
    const startTime = performance.now();
    let lastSliceCross = Math.floor(startRot / SLICE_DEG);

    setIsSpinning(true);

    const frame = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Realistic cubic-out deceleration
      const ease = 1 - Math.pow(1 - t, 3);
      const curRot = startRot + (targetRot - startRot) * ease;
      rotationRef.current = curRot;
      setRotation(curRot);

      const curSliceCross = Math.floor(curRot / SLICE_DEG);
      if (curSliceCross !== lastSliceCross) {
        lastSliceCross = curSliceCross;
        soundEngine.playLatchClick();
        setPointerKick((k) => k + 1);
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(frame);
      } else {
        rafRef.current = null;
        setIsSpinning(false);
        const granted = onGrantReward(targetIdx, spinToken);
        if (granted) {
          soundEngine.playWinChord();
          setLastReward(granted);
        }
      }
    };

    rafRef.current = requestAnimationFrame(frame);
  };

  return (
    <div
      className="modal-backdrop"
      onClick={() => !isSpinning && onClose()}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 130,
      }}
    >
      <div
        className="modal-card"
        data-testid="spin-wheel-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 360,
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(0,0,0,0.34)`,
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 11,
        }}
      >
        {/* Header */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h2 style={{ fontSize: 19, fontWeight: 900, color: theme.text.primary }}>
              {t('spin.title')}
            </h2>
            <span style={{ fontSize: 11, fontWeight: 700, color: theme.text.secondary }}>
              {t('spin.meta', { gems, left: adSpinsLeft, max: SPIN_MAX_AD_PER_DAY })}
            </span>
          </div>
          <button
            type="button"
            className="tactile-btn"
            data-testid="spin-close-btn"
            disabled={isSpinning}
            onClick={onClose}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              boxShadow: `0 2px 0 ${theme.shell.cardLip}`,
              fontSize: 18,
              fontWeight: 800,
              color: theme.text.primary,
              opacity: isSpinning ? 0.45 : 1,
            }}
          >
            ×
          </button>
        </div>

        {/* SVG Wheel + Flexing Top Pointer */}
        <div style={{ position: 'relative', width: 260, height: 260 }}>
          {/* Top Pointer */}
          <div
            key={pointerKick}
            style={{
              position: 'absolute',
              top: -4,
              left: '50%',
              transform: isSpinning ? 'translateX(-50%) rotate(-10deg)' : 'translateX(-50%) rotate(0deg)',
              transformOrigin: '50% 6px',
              transition: 'transform 70ms ease-out',
              zIndex: 10,
              pointerEvents: 'none',
            }}
          >
            <svg width="28" height="30" viewBox="0 0 28 30" aria-hidden="true">
              <polygon
                points="14,28 3,5 25,5"
                fill={theme.text.accent}
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <svg
            width="260"
            height="260"
            viewBox="0 0 260 260"
            style={{
              display: 'block',
              transform: `rotate(${rotation}deg)`,
              willChange: 'transform',
              filter: 'drop-shadow(0 8px 18px rgba(0,0,0,0.26))',
            }}
          >
            {/* Outer chassis rim */}
            <circle cx={CX} cy={CY} r={R + 9} fill={theme.board.frameOuter} stroke={theme.board.frameBorder} strokeWidth="2.5" />
            {/* 8 Wedges */}
            {SPIN_WHEEL_SLICES.map((slice, i) => {
              const midDeg = i * SLICE_DEG + SLICE_DEG / 2 - 90;
              const midRad = (midDeg * Math.PI) / 180;
              const tx = CX + R * 0.64 * Math.cos(midRad);
              const ty = CY + R * 0.64 * Math.sin(midRad);
              return (
                <g key={slice.id}>
                  <path d={buildWedgePath(i)} fill={slice.color} stroke="rgba(255,255,255,0.68)" strokeWidth="1.6" />
                  <text
                    x={tx}
                    y={ty}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${midDeg + 90}, ${tx}, ${ty})`}
                    fontSize={slice.isJackpot ? 8.5 : 10.5}
                    fontWeight={900}
                    fill={slice.textColor}
                  >
                    {slice.shortLabel}
                  </text>
                </g>
              );
            })}
            {/* Rim LED studs */}
            {Array.from({ length: 16 }).map((_, i) => {
              const a = (i * 22.5 * Math.PI) / 180;
              return (
                <circle
                  key={i}
                  cx={CX + (R + 4.5) * Math.cos(a)}
                  cy={CY + (R + 4.5) * Math.sin(a)}
                  r={2.5}
                  fill={i % 2 === 0 ? '#FFFFFF' : theme.mechanics.starFilled}
                />
              );
            })}
            {/* Center cap */}
            <circle cx={CX} cy={CY} r={22} fill={theme.board.frameOuter} stroke="#FFFFFF" strokeWidth="2.5" />
            <circle cx={CX} cy={CY} r={8} fill={theme.text.accent} />
          </svg>
        </div>

        {/* Reward Celebration Banner */}
        {lastReward && (
          <div
            data-testid="spin-reward-banner"
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 12,
              backgroundColor: theme.isDark ? 'rgba(16,185,129,0.22)' : '#E5F7EF',
              border: `1.5px solid ${theme.mechanics.ledActive}`,
              color: theme.text.success,
              fontSize: 13,
              fontWeight: 900,
              textAlign: 'center',
            }}
          >
            {t('spin.won', { label: t(lastReward.labelKey) })}
          </div>
        )}

        {notice && (
          <div style={{ fontSize: 12, fontWeight: 800, color: theme.text.danger, textAlign: 'center' }}>
            {notice}
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {freeAvailable ? (
            <button
              type="button"
              className="tactile-btn"
              data-testid="spin-action-btn"
              disabled={isSpinning}
              onClick={() => spinWithMode('free')}
              style={{
                width: '100%',
                height: 48,
                borderRadius: 14,
                background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
                boxShadow: `0 4px 0 ${theme.shell.primaryCtaLip}`,
                color: theme.shell.primaryCtaText,
                fontSize: 15,
                fontWeight: 900,
              }}
            >
              {isSpinning ? t('spin.spinning') : t('spin.free')}
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="tactile-btn"
                data-testid="spin-ad-btn"
                disabled={isSpinning || adSpinsLeft <= 0}
                onClick={() => spinWithMode('ad')}
                style={{
                  flex: 1,
                  height: 46,
                  borderRadius: 13,
                  backgroundColor: adSpinsLeft > 0 ? theme.mechanics.ledActive : theme.surface.buttonDisabled,
                  boxShadow: adSpinsLeft > 0 ? '0 3px 0 #0F7F4B' : 'none',
                  color: adSpinsLeft > 0 ? '#FFFFFF' : theme.text.muted,
                  fontSize: 12,
                  fontWeight: 900,
                  cursor: adSpinsLeft > 0 ? 'pointer' : 'not-allowed',
                }}
              >
                {adSpinsLeft > 0 ? t('spin.ad', { left: adSpinsLeft }) : t('spin.adDone')}
              </button>
              <button
                type="button"
                className="tactile-btn"
                data-testid="spin-gem-btn"
                disabled={isSpinning || gems < SPIN_GEM_COST}
                onClick={() => spinWithMode('gems')}
                style={{
                  flex: 1,
                  height: 46,
                  borderRadius: 13,
                  background:
                    gems >= SPIN_GEM_COST
                      ? 'linear-gradient(180deg, #22D3EE, #0891B2)'
                      : theme.surface.buttonDisabled,
                  boxShadow: gems >= SPIN_GEM_COST ? '0 3px 0 #0E7490' : 'none',
                  color: gems >= SPIN_GEM_COST ? '#FFFFFF' : theme.text.muted,
                  fontSize: 12,
                  fontWeight: 900,
                  cursor: gems >= SPIN_GEM_COST ? 'pointer' : 'not-allowed',
                }}
              >
                {t('spin.gem', { cost: SPIN_GEM_COST })}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
