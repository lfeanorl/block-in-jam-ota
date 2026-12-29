// BLOCK IN JAM — Custom SVG reward chests, achievement medallions, packs & victory VFX
import { useId } from 'react';
import type { AchievementCategory, AchievementTier } from '../../core/progression/achievements';
import type { SpecialBundleId } from '../../core/EconomyStore';

function useSvgUid(prefix: string): string {
  const raw = useId();
  return `${prefix}-${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

export function RewardChestIcon({
  tier = 'mid',
  state,
  size = 32,
}: {
  tier?: 'mid' | 'grand';
  state: 'closed' | 'ready' | 'open';
  size?: number;
}) {
  const uid = useSvgUid('rc');
  const isGrand = tier === 'grand';
  const bodyA = isGrand ? '#06B6D4' : '#F59E0B';
  const bodyB = isGrand ? '#1E3A8A' : '#92400E';
  const trimA = isGrand ? '#A5F3FC' : '#FEF08A';
  const trimB = isGrand ? '#38BDF8' : '#D97706';
  const glowColor = isGrand ? '#67E8F9' : '#FDE047';

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" style={{ display: 'block', flexShrink: 0, overflow: 'visible' }} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={bodyA} />
          <stop offset="100%" stopColor={bodyB} />
        </linearGradient>
        <linearGradient id={`${uid}-t`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={trimA} />
          <stop offset="100%" stopColor={trimB} />
        </linearGradient>
        <radialGradient id={`${uid}-g`} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="50%" stopColor={glowColor} stopOpacity="0.55" />
          <stop offset="100%" stopColor={glowColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      {(state === 'ready' || state === 'open') && (
        <circle cx="20" cy={state === 'open' ? 16 : 21} r="18" fill={`url(#${uid}-g)`} className={state === 'ready' ? 'ta-core-pulse' : undefined} />
      )}

      {/* Ground shadow */}
      <ellipse cx="20" cy="34.5" rx="13" ry="2.8" fill="rgba(0,0,0,0.28)" />

      {/* Lid (tilted back when open) */}
      {state === 'open' ? (
        <g>
          <path d="M7 18 L9 8 Q20 4 31 8 L33 18 Z" fill={`url(#${uid}-b)`} stroke="#0F172A" strokeOpacity="0.45" strokeWidth="1.2" />
          <path d="M8.5 11 Q20 7.5 31.5 11" fill="none" stroke={`url(#${uid}-t)`} strokeWidth="2.4" />
          <path d="M12 18 L14 10 L26 10 L28 18 Z" fill="#0F172A" fillOpacity="0.55" />
          {/* Radiant treasure glow bursting out */}
          <polygon points="20,17 11,4 29,4" fill={glowColor} opacity="0.5" />
          <circle cx="16" cy="14" r="2.2" fill="#FDE047" />
          <circle cx="23.5" cy="13.5" r="2.6" fill="#FFFFFF" />
          <polygon points="20,9 22,12 20,15 18,12" fill={isGrand ? '#22D3EE' : '#FBBF24'} stroke="#FFFFFF" strokeWidth="0.6" />
        </g>
      ) : (
        <g transform={state === 'ready' ? 'translate(0 -1.2)' : undefined}>
          <path d="M6 19 C6 11.5 12 9 20 9 C28 9 34 11.5 34 19 Z" fill={`url(#${uid}-b)`} stroke="#0F172A" strokeOpacity="0.42" strokeWidth="1.2" />
          <path d="M8.5 15 C11 11.5 15 11 20 11 C25 11 29 11.5 31.5 15" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="6" y="16.5" width="28" height="3.2" rx="1.4" fill={`url(#${uid}-t)`} />
          <rect x="11" y="9.8" width="3" height="9" rx="1" fill={`url(#${uid}-t)`} opacity="0.92" />
          <rect x="26" y="9.8" width="3" height="9" rx="1" fill={`url(#${uid}-t)`} opacity="0.92" />
        </g>
      )}

      {/* Chest base */}
      <rect x="6.5" y="18.5" width="27" height="15" rx="3.5" fill={`url(#${uid}-b)`} stroke="#0F172A" strokeOpacity="0.45" strokeWidth="1.2" />
      <rect x="11" y="18.5" width="3" height="15" fill={`url(#${uid}-t)`} opacity="0.9" />
      <rect x="26" y="18.5" width="3" height="15" fill={`url(#${uid}-t)`} opacity="0.9" />
      <rect x="7" y="30" width="26" height="3.2" rx="1.4" fill="rgba(0,0,0,0.22)" />

      {/* Center lock clasp */}
      <rect x="16.2" y="16.2" width="7.6" height="8.2" rx="2.2" fill={`url(#${uid}-t)`} stroke="#0F172A" strokeOpacity="0.48" strokeWidth="1" />
      <circle cx="20" cy="19.6" r="1.4" fill="#1E293B" />
      <rect x="19.3" y="20.2" width="1.4" height="2.4" rx="0.6" fill="#1E293B" />

      {state === 'ready' && (
        <path d="M33 6 L34.1 8.9 L37 10 L34.1 11.1 L33 14 L31.9 11.1 L29 10 L31.9 8.9 Z" fill="#FFFFFF" stroke={glowColor} strokeWidth="0.6" />
      )}
    </svg>
  );
}

const MEDAL_PALETTES: Record<AchievementTier, { a: string; b: string; rim: string; ribbon: string }> = {
  bronze: { a: '#F3B47A', b: '#9A4A18', rim: '#78350F', ribbon: '#DC2626' },
  silver: { a: '#F8FAFC', b: '#64748B', rim: '#334155', ribbon: '#2563EB' },
  gold: { a: '#FEF08A', b: '#D97706', rim: '#92400E', ribbon: '#E11D48' },
  diamond: { a: '#A5F3FC', b: '#0284C7', rim: '#1E3A8A', ribbon: '#7C3AED' },
};

function MedallionEmblem({ category }: { category: Exclude<AchievementCategory, 'all'> }) {
  switch (category) {
    case 'campaign':
      return <path d="M14 14 H20 V20 H14 Z M21 14 H26 V20 H21 Z M14 21 H26 V26 H14 Z" fill="#FFFFFF" opacity="0.95" />;
    case 'endless':
      return (
        <path
          d="M14.5 20 C14.5 17 17.5 17 20 20 C22.5 23 25.5 23 25.5 20 C25.5 17 22.5 17 20 20 C17.5 23 14.5 23 14.5 20 Z"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      );
    case 'colorTiles':
      return <polygon points="20,13 26.5,20 20,27 13.5,20" fill="#FFFFFF" opacity="0.96" />;
    case 'mastery':
      return (
        <polygon
          points="20,12.8 22,17.4 27,17.9 23.2,21.2 24.3,26 20,23.4 15.7,26 16.8,21.2 13,17.9 18,17.4"
          fill="#FFFFFF"
        />
      );
  }
}

export function AchievementMedallion({
  tier,
  category,
  unlocked = true,
  size = 38,
}: {
  tier: AchievementTier;
  category: Exclude<AchievementCategory, 'all'>;
  unlocked?: boolean;
  size?: number;
}) {
  const uid = useSvgUid('md');
  const p = MEDAL_PALETTES[tier];

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" style={{ display: 'block', flexShrink: 0, opacity: unlocked ? 1 : 0.72 }} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-f`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.a} />
          <stop offset="100%" stopColor={p.b} />
        </linearGradient>
      </defs>

      {/* Ribbon tails */}
      <polygon points="14,27 11,38 16.5,35.5 20,38 20,27" fill={p.ribbon} opacity="0.9" />
      <polygon points="26,27 29,38 23.5,35.5 20,38 20,27" fill={p.ribbon} opacity="0.72" />

      {/* Outer metallic seal */}
      <circle cx="20" cy="19.5" r="14" fill={`url(#${uid}-f)`} stroke={p.rim} strokeWidth="1.5" />
      <circle cx="20" cy="19.5" r="10.8" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="1.2" />
      <circle cx="20" cy="19.5" r="9.4" fill="rgba(15,23,42,0.22)" />

      {/* Top specular arc */}
      <path d="M11.5 15 A10 10 0 0 1 25.5 10.5" fill="none" stroke="rgba(255,255,255,0.72)" strokeWidth="2" strokeLinecap="round" />

      <MedallionEmblem category={category} />

      {tier === 'diamond' && unlocked && (
        <path d="M31.5 6 L32.5 8.5 L35 9.5 L32.5 10.5 L31.5 13 L30.5 10.5 L28 9.5 L30.5 8.5 Z" fill="#FFFFFF" />
      )}
    </svg>
  );
}

export function TreasurePackArt({
  bundleId,
  accent,
  size = 46,
}: {
  bundleId: SpecialBundleId;
  accent: string;
  size?: number;
}) {
  const uid = useSvgUid('tp');
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.34" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.12" />
        </linearGradient>
        <radialGradient id={`${uid}-gl`} cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${uid}-bg)`} stroke={accent} strokeWidth="1.6" />
      <circle cx="24" cy="20" r="16" fill={`url(#${uid}-gl)`} opacity="0.55" />

      {bundleId === 'ct_power_bundle' && (
        <g>
          <rect x="9" y="18" width="12" height="12" rx="3.2" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.1" transform="rotate(-12 15 24)" />
          <rect x="27" y="18" width="12" height="12" rx="3.2" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.1" transform="rotate(12 33 24)" />
          <path d="M17 16 V24 C17 28.5 31 28.5 31 24 V16" fill="none" stroke="#E11D48" strokeWidth="4.6" strokeLinecap="round" />
          <rect x="14.6" y="12.5" width="4.8" height="4.8" rx="1.2" fill="#E2E8F0" />
          <rect x="28.6" y="12.5" width="4.8" height="4.8" rx="1.2" fill="#E2E8F0" />
          <circle cx="24" cy="34" r="3" fill="#FDE047" stroke="#FFFFFF" strokeWidth="0.9" />
        </g>
      )}
      {bundleId === 'vault_master_bundle' && (
        <g>
          <rect x="9" y="17" width="30" height="20" rx="4.5" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="1.4" />
          <path d="M18 17 V13 Q24 10 30 13 V17" fill="none" stroke="#FDE047" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="9" y="23.5" width="30" height="2.6" fill="#93C5FD" opacity="0.65" />
          <rect x="20" y="21.5" width="8" height="7" rx="2" fill="#FACC15" stroke="#78350F" strokeWidth="0.9" />
          <polygon points="24,14 25.5,17 28.5,17 26,19 27,22 24,20.2 21,22 22,19 19.5,17 22.5,17" fill="#FFFFFF" opacity="0.92" />
        </g>
      )}
      {bundleId === 'theme_starter_bundle' && (
        <g>
          <rect x="10" y="14" width="22" height="22" rx="5" fill="#312E81" stroke="#C4B5FD" strokeWidth="1.3" transform="rotate(-10 21 25)" />
          <rect x="16" y="12" width="22" height="22" rx="5" fill="#7C3AED" stroke="#FFFFFF" strokeWidth="1.4" transform="rotate(8 27 23)" />
          <polygon points="27,15 33,22 27,29 21,22" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="1.2" />
          <path d="M36 9 L37 11.5 L39.5 12.5 L37 13.5 L36 16 L35 13.5 L32.5 12.5 L35 11.5 Z" fill="#FDE047" />
        </g>
      )}
    </svg>
  );
}

export function GemPackArt({ tier = 1, size = 38 }: { tier?: 1 | 2 | 3; size?: number }) {
  const uid = useSvgUid('gp');
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="50%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      {tier >= 2 && (
        <polygon points="10,16 15,21 10,29 5,21" fill={`url(#${uid}-g)`} stroke="#E0F2FE" strokeWidth="0.9" opacity="0.88" transform="rotate(-12 10 22)" />
      )}
      {tier >= 3 && (
        <polygon points="30,16 35,21 30,29 25,21" fill={`url(#${uid}-g)`} stroke="#E0F2FE" strokeWidth="0.9" opacity="0.88" transform="rotate(12 30 22)" />
      )}
      <polygon points="20,6 30,15 20,33 10,15" fill={`url(#${uid}-g)`} stroke="#FFFFFF" strokeWidth="1.2" strokeLinejoin="round" />
      <polygon points="20,6 30,15 20,17 10,15" fill="rgba(255,255,255,0.48)" />
      <polygon points="20,6 10,15 20,17" fill="rgba(255,255,255,0.22)" />
    </svg>
  );
}

export function MetallicStar3D({ filled, size = 44 }: { filled: boolean; size?: number }) {
  const uid = useSvgUid('ms');
  const outer = '24,3.5 29.8,15.6 43.2,17.4 33.4,26.8 35.8,40.2 24,33.8 12.2,40.2 14.6,26.8 4.8,17.4 18.2,15.6';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={filled ? 'ta-star-shimmer' : undefined}
      style={{ display: 'block', overflow: 'visible', filter: filled ? 'drop-shadow(0 4px 8px rgba(217,119,6,0.45))' : 'none' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-on`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id={`${uid}-off`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#475569" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <g transform="translate(0 3)">
        <polygon points={outer} fill={filled ? '#92400E' : 'rgba(15,23,42,0.22)'} strokeLinejoin="round" />
      </g>
      <polygon
        points={outer}
        fill={filled ? `url(#${uid}-on)` : `url(#${uid}-off)`}
        stroke={filled ? '#FFFBEB' : 'rgba(148,163,184,0.65)'}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {filled && (
        <polygon points="24,7 28,16 24,22 15,17.5" fill="rgba(255,255,255,0.42)" />
      )}
    </svg>
  );
}

const CONFETTI_SPECS = [
  { x: '-95px', y: '-70px', r: '-240deg', c: '#F59E0B', w: 7, h: 12 },
  { x: '98px', y: '-68px', r: '210deg', c: '#10B981', w: 7, h: 11 },
  { x: '-110px', y: '-10px', r: '-170deg', c: '#38BDF8', w: 8, h: 8 },
  { x: '112px', y: '-18px', r: '190deg', c: '#FB7185', w: 8, h: 8 },
  { x: '-62px', y: '-102px', r: '140deg', c: '#A78BFA', w: 6, h: 11 },
  { x: '68px', y: '-98px', r: '-160deg', c: '#FDE047', w: 6, h: 10 },
  { x: '-76px', y: '48px', r: '200deg', c: '#34D399', w: 7, h: 10 },
  { x: '78px', y: '44px', r: '-210deg', c: '#FB923C', w: 7, h: 10 },
  { x: '-26px', y: '-114px', r: '95deg', c: '#FFFFFF', w: 6, h: 6 },
  { x: '28px', y: '-110px', r: '-125deg', c: '#67E8F9', w: 6, h: 6 },
] as const;

export function VictoryBurstOverlay({ accent }: { accent: string }) {
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 0 }} aria-hidden="true">
      <div
        className="ta-victory-sunburst"
        style={{
          position: 'absolute',
          left: '50%',
          top: '28%',
          width: 240,
          height: 240,
          borderRadius: '50%',
          background: `repeating-conic-gradient(from 0deg, ${accent}38 0deg 14deg, transparent 14deg 30deg)`,
        }}
      />
      {CONFETTI_SPECS.map((cf, i) => (
        <span
          key={i}
          className="ta-victory-confetti"
          style={{
            position: 'absolute',
            left: '50%',
            top: '30%',
            width: cf.w,
            height: cf.h,
            borderRadius: 2.5,
            backgroundColor: cf.c,
            animationDelay: `${i * 35}ms`,
            ['--cx' as string]: cf.x,
            ['--cy' as string]: cf.y,
            ['--cr' as string]: cf.r,
          }}
        />
      ))}
    </div>
  );
}
