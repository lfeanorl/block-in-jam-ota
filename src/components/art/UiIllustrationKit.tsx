// BLOCK IN JAM — Custom glossy SVG icon & illustration kit (replaces system emojis)
import { useId } from 'react';

export {
  RewardChestIcon,
  AchievementMedallion,
  TreasurePackArt,
  GemPackArt,
  MetallicStar3D,
  VictoryBurstOverlay,
} from './UiRewardArt';

function useUid(prefix: string): string {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

export function CoinIcon({ size = 16 }: { size?: number }) {
  const u = useUid('cn');
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <defs>
        <radialGradient id={`${u}-g`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="10.2" fill={`url(#${u}-g)`} stroke="#78350F" strokeWidth="1.2" />
      <circle cx="12" cy="12" r="7.2" fill="none" stroke="#FEF9C3" strokeWidth="1.1" opacity="0.82" />
      <polygon points="12,6.8 13.6,10.2 17.2,10.6 14.5,13.1 15.2,16.8 12,15 8.8,16.8 9.5,13.1 6.8,10.6 10.4,10.2" fill="#FFFBEB" opacity="0.92" />
      <ellipse cx="9" cy="6.8" rx="3.2" ry="1.4" transform="rotate(-24 9 6.8)" fill="#FFFFFF" opacity="0.65" />
    </svg>
  );
}

export function GemIcon({ size = 16 }: { size?: number }) {
  const u = useUid('gm');
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A5F3FC" />
          <stop offset="48%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <polygon points="6.5,4 17.5,4 22,9.8 12,21 2,9.8" fill={`url(#${u}-g)`} stroke="#E0F2FE" strokeWidth="1.1" strokeLinejoin="round" />
      <polygon points="6.5,4 17.5,4 15.2,9.8 8.8,9.8" fill="rgba(255,255,255,0.52)" />
      <polygon points="2,9.8 8.8,9.8 12,21" fill="rgba(255,255,255,0.16)" />
      <polygon points="22,9.8 15.2,9.8 12,21" fill="rgba(15,23,42,0.22)" />
      <circle cx="8.5" cy="7" r="1.2" fill="#FFFFFF" />
    </svg>
  );
}

export function HeartIcon({ size = 16 }: { size?: number }) {
  const u = useUid('ht');
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
      </defs>
      <path d="M12 20.6 C5.2 15.6 2.2 12 2.2 8.2 C2.2 5.2 4.6 3.2 7.4 3.2 C9.4 3.2 11 4.3 12 5.8 C13 4.3 14.6 3.2 16.6 3.2 C19.4 3.2 21.8 5.2 21.8 8.2 C21.8 12 18.8 15.6 12 20.6 Z" fill={`url(#${u}-g)`} stroke="#9F1239" strokeWidth="1" />
      <ellipse cx="7.4" cy="7.2" rx="2.4" ry="1.3" transform="rotate(-30 7.4 7.2)" fill="rgba(255,255,255,0.65)" />
    </svg>
  );
}

export function StreakFlameIcon({ size = 16 }: { size?: number }) {
  const u = useUid('fl');
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-o`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="52%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
      </defs>
      <path d="M12.5 2.5 C12.5 7 18.5 8.5 18.5 14.2 C18.5 18.4 15.6 21.2 12 21.2 C8.1 21.2 5.5 18.4 5.5 14.4 C5.5 11.4 7.2 9.4 8.6 8 C8.6 10 9.6 10.8 10.2 10.6 C9.6 7.4 10.6 4.6 12.5 2.5 Z" fill={`url(#${u}-o)`} stroke="#9A3412" strokeWidth="0.9" />
      <path d="M12.2 11.6 C14 13.4 15 15 15 16.8 C15 18.8 13.7 20 12 20 C10.3 20 9 18.8 9 16.8 C9 15 10.4 13.4 12.2 11.6 Z" fill="#FEF08A" />
    </svg>
  );
}

export function CampaignVaultIcon({ size = 24 }: { size?: number }) {
  const u = useUid('cv');
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-f`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <rect x="3" y="4" width="22" height="22" rx="6" fill="#7C2D12" />
      <rect x="3" y="2.5" width="22" height="21" rx="6" fill={`url(#${u}-f)`} stroke="#FFEDD5" strokeWidth="1.2" />
      <rect x="7" y="6.5" width="14" height="13" rx="3" fill="rgba(15,23,42,0.28)" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
      <circle cx="14" cy="13" r="4" fill="#FEF08A" stroke="#9A3412" strokeWidth="1" />
      <circle cx="14" cy="13" r="1.4" fill="#7C2D12" />
      <line x1="14" y1="9" x2="14" y2="11" stroke="#7C2D12" strokeWidth="1.1" strokeLinecap="round" />
      <line x1="14" y1="15" x2="14" y2="17" stroke="#7C2D12" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

export function EndlessPrismIcon({ size = 24 }: { size?: number }) {
  const u = useUid('ep');
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
      </defs>
      <polygon points="14,2 25,8.5 25,19.5 14,26 3,19.5 3,8.5" fill={`url(#${u}-g)`} stroke="#E0F2FE" strokeWidth="1.2" />
      <path d="M7.5 14 C7.5 10.6 11.4 10.6 14 14 C16.6 17.4 20.5 17.4 20.5 14 C20.5 10.6 16.6 10.6 14 14 C11.4 17.4 7.5 17.4 7.5 14 Z" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="14" cy="5.5" r="1.2" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
}

export function ColorTilesClusterIcon({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <rect x="2" y="2" width="13" height="13" rx="3.5" fill="#F59E0B" stroke="#FFFBEB" strokeWidth="1" />
      <rect x="6" y="6" width="5" height="5" rx="1.2" fill="#FFFFFF" />
      <rect x="17" y="2" width="13" height="13" rx="3.5" fill="#2563EB" stroke="#EFF6FF" strokeWidth="1" />
      <circle cx="23.5" cy="8.5" r="3" fill="#FFFFFF" />
      <rect x="2" y="17" width="13" height="13" rx="3.5" fill="#E11D48" stroke="#FFF1F2" strokeWidth="1" />
      <circle cx="8.5" cy="23.5" r="3" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
      <rect x="17" y="17" width="13" height="13" rx="3.5" fill="#10B981" stroke="#ECFDF5" strokeWidth="1" />
      <polygon points="23.5,20 27,23.5 23.5,27 20,23.5" fill="#FFFFFF" />
    </svg>
  );
}

export function ModeCardBackdrop({ mode }: { mode: 'campaign' | 'endless' | 'colorTiles' }) {
  if (mode === 'campaign') {
    return (
      <svg width="130" height="90" viewBox="0 0 130 90" style={{ position: 'absolute', right: -10, bottom: -12, opacity: 0.14, pointerEvents: 'none' }} aria-hidden="true">
        <rect x="20" y="24" width="32" height="32" rx="8" fill="#F97316" />
        <rect x="56" y="24" width="32" height="32" rx="8" fill="#F59E0B" />
        <rect x="56" y="60" width="32" height="32" rx="8" fill="#F59E0B" />
        <rect x="92" y="6" width="32" height="32" rx="8" fill="#FB923C" />
      </svg>
    );
  }
  if (mode === 'endless') {
    return (
      <svg width="120" height="68" viewBox="0 0 120 68" style={{ position: 'absolute', right: -6, top: -6, opacity: 0.16, pointerEvents: 'none' }} aria-hidden="true">
        <polygon points="74,4 106,22 106,54 74,72 42,54 42,22" fill="#3B82F6" />
        <polygon points="94,-6 116,8 116,32 94,44 72,32 72,8" fill="#38BDF8" />
      </svg>
    );
  }
  return (
    <svg width="110" height="68" viewBox="0 0 110 68" style={{ position: 'absolute', right: -8, bottom: -10, opacity: 0.16, pointerEvents: 'none' }} aria-hidden="true">
      <rect x="18" y="34" width="26" height="26" rx="6" fill="#F59E0B" transform="rotate(-10 31 47)" />
      <rect x="46" y="18" width="26" height="26" rx="6" fill="#10B981" transform="rotate(8 59 31)" />
      <rect x="74" y="32" width="26" height="26" rx="6" fill="#3B82F6" transform="rotate(-6 87 45)" />
    </svg>
  );
}

// --- 7 Custom Booster Icons ---
export function BoosterUndoIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <path d="M9 14 L4 9 L9 4" fill="none" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 9 H14.2 C18 9 20.5 11.4 20.5 14.8 C20.5 18 18 20.2 14.2 20.2 H10.5" fill="none" stroke="#60A5FA" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="9.2" cy="9" r="1.1" fill="#FFFFFF" />
    </svg>
  );
}

export function BoosterHoldIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <rect x="4" y="14" width="16" height="6.5" rx="2.5" fill="#475569" stroke="#CBD5E1" strokeWidth="1" />
      <rect x="7.5" y="4.5" width="9" height="9" rx="2.8" fill="#3B82F6" stroke="#DBEAFE" strokeWidth="1.2" />
      <path d="M12 12 V16.5 M9.5 14.2 L12 16.8 L14.5 14.2" fill="none" stroke="#FDE047" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BoosterHammerIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <rect x="10.2" y="9" width="3.6" height="12" rx="1.6" transform="rotate(35 12 15)" fill="#D97706" stroke="#FEF08A" strokeWidth="0.8" />
      <path d="M8.5 4.2 L16.2 9.4 L13.8 12.8 L6.2 7.6 Z" fill="#F43F5E" stroke="#FFE4E6" strokeWidth="1.1" strokeLinejoin="round" />
      <polygon points="18.2,3.4 16.5,7.2 19,7.2 17,11 21.5,6.2 18.8,6.2" fill="#FDE047" />
    </svg>
  );
}

export function BoosterHintIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <path d="M12 3.2 C8 3.2 5.4 6 5.4 9.6 C5.4 12.2 6.8 13.8 8.2 15.2 C8.8 15.8 9 16.6 9 17.4 H15 C15 16.6 15.2 15.8 15.8 15.2 C17.2 13.8 18.6 12.2 18.6 9.6 C18.6 6 16 3.2 12 3.2 Z" fill="#FDE047" stroke="#FFFBEB" strokeWidth="1.1" />
      <rect x="9.2" y="17.8" width="5.6" height="3.4" rx="1.2" fill="#64748B" />
      <ellipse cx="9.6" cy="7.8" rx="1.4" ry="2.2" transform="rotate(24 9.6 7.8)" fill="#FFFFFF" opacity="0.8" />
    </svg>
  );
}

export function BoosterExtraMovesIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <path d="M5 4 H15 L10 11.2 Z" fill="#FCD34D" stroke="#B45309" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M10 12.2 L15 20 H5 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.1" strokeLinejoin="round" />
      <rect x="4" y="2.8" width="12" height="2.2" rx="1" fill="#92400E" />
      <rect x="4" y="19.2" width="12" height="2.2" rx="1" fill="#92400E" />
      <circle cx="18.2" cy="8.2" r="5" fill="#10B981" stroke="#FFFFFF" strokeWidth="1" />
      <text x="18.2" y="10.8" textAnchor="middle" fontSize="6.6" fontWeight="900" fill="#FFFFFF">+3</text>
    </svg>
  );
}

export function BoosterSwapIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <rect x="2.5" y="11" width="9.5" height="9.5" rx="2.6" fill="#3B82F6" stroke="#DBEAFE" strokeWidth="1.1" />
      <rect x="12" y="3.5" width="9.5" height="9.5" rx="2.6" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1.1" />
      <path d="M4.5 7.5 H10.5 M8.5 5.2 L10.8 7.5 L8.5 9.8" fill="none" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19.5 16.5 H13.5 M15.5 14.2 L13.2 16.5 L15.5 18.8" fill="none" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BoosterMagnetIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <path d="M5.5 5 V12.5 C5.5 16.8 8.4 19.6 12 19.6 C15.6 19.6 18.5 16.8 18.5 12.5 V5" fill="none" stroke="#E11D48" strokeWidth="4.6" strokeLinecap="round" />
      <rect x="3.2" y="3.4" width="4.6" height="4.2" rx="1" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.7" />
      <rect x="16.2" y="3.4" width="4.6" height="4.2" rx="1" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.7" />
      <path d="M12 2.5 L13 5.2 L15.5 6 L13 6.8 L12 9.5 L11 6.8 L8.5 6 L11 5.2 Z" fill="#FDE047" />
    </svg>
  );
}

// --- Dock & Utility Icons ---
export function ShopBagIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <path d="M8 9 V6.8 C8 4.4 9.8 3 12 3 C14.2 3 16 4.4 16 6.8 V9" fill="none" stroke="#78350F" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M4.5 8.5 H19.5 L20.5 20.5 H3.5 Z" fill="#FFFBEB" stroke="#92400E" strokeWidth="1.4" strokeLinejoin="round" />
      <polygon points="12,11.6 13.5,14.5 16.5,14.9 14.2,17 14.8,20 12,18.4 9.2,20 9.8,17 7.5,14.9 10.5,14.5" fill="#F59E0B" />
    </svg>
  );
}

export function MissionsScrollIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <rect x="4.5" y="3.5" width="15" height="17.5" rx="3.2" fill="#3B82F6" stroke="#DBEAFE" strokeWidth="1.1" />
      <rect x="8.2" y="2" width="7.6" height="3.2" rx="1.4" fill="#F59E0B" />
      <line x1="8" y1="9.5" x2="16" y2="9.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="8" y1="13.5" x2="16" y2="13.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M8 17.5 L10 19 L14 16" fill="none" stroke="#6EE7B7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TrophyCupIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <path d="M6.5 5 H17.5 V10.5 C17.5 13.8 15 16 12 16 C9 16 6.5 13.8 6.5 10.5 Z" fill="#FBBF24" stroke="#92400E" strokeWidth="1.1" />
      <path d="M6.5 6.8 H4 C4 10 5.2 11.4 6.5 11.4 M17.5 6.8 H20 C20 10 18.8 11.4 17.5 11.4" fill="none" stroke="#F59E0B" strokeWidth="1.9" strokeLinecap="round" />
      <rect x="10.4" y="15.5" width="3.2" height="3.5" fill="#D97706" />
      <rect x="7.5" y="18.6" width="9" height="2.8" rx="1.2" fill="#92400E" />
      <ellipse cx="9.6" cy="8.8" rx="1.1" ry="2.4" fill="#FFFBEB" opacity="0.72" />
    </svg>
  );
}

export function RankPodiumIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <rect x="2.5" y="11.5" width="6" height="9" rx="1.4" fill="#94A3B8" stroke="#F1F5F9" strokeWidth="0.9" />
      <rect x="9" y="5.5" width="6" height="15" rx="1.4" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="0.9" />
      <rect x="15.5" y="13.5" width="6" height="7" rx="1.4" fill="#D97706" stroke="#FFEDD5" strokeWidth="0.9" />
      <polygon points="12,1.8 12.9,3.8 15,4 13.4,5.4 13.9,7.4 12,6.3 10.1,7.4 10.6,5.4 9,4 11.1,3.8" fill="#FDE047" />
    </svg>
  );
}

export function SpinWheelIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <circle cx="12" cy="12" r="9.6" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.5" />
      <path d="M12 12 L12 3.2 A8.8 8.8 0 0 1 20.8 12 Z" fill="#F43F5E" />
      <path d="M12 12 L20.8 12 A8.8 8.8 0 0 1 12 20.8 Z" fill="#10B981" />
      <path d="M12 12 L12 20.8 A8.8 8.8 0 0 1 3.2 12 Z" fill="#3B82F6" />
      <path d="M12 12 L3.2 12 A8.8 8.8 0 0 1 12 3.2 Z" fill="#FBBF24" />
      <circle cx="12" cy="12" r="2.8" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1" />
      <polygon points="12,1.5 14.2,5.2 9.8,5.2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.7" />
    </svg>
  );
}

export function MapCompassIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <polygon points="3,6 9,3.5 15,6 21,3.5 21,18 15,20.5 9,18 3,20.5" fill="#10B981" stroke="#ECFDF5" strokeWidth="1.2" strokeLinejoin="round" />
      <line x1="9" y1="3.5" x2="9" y2="18" stroke="rgba(255,255,255,0.5)" strokeWidth="1.1" />
      <line x1="15" y1="6" x2="15" y2="20.5" stroke="rgba(255,255,255,0.5)" strokeWidth="1.1" />
      <circle cx="12" cy="12" r="2.2" fill="#FDE047" />
    </svg>
  );
}

export function GiftKeyIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <circle cx="8" cy="12" r="4.6" fill="#FBBF24" stroke="#92400E" strokeWidth="1.1" />
      <circle cx="8" cy="12" r="1.8" fill="#FFFBEB" />
      <path d="M12.6 12 H21 V15.5 M18 12 V15" fill="none" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ClockTimerIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <circle cx="10" cy="10.5" r="7.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M10 6.5 V10.5 L12.8 12.2" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function VaultCalendarIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="3.2" fill="#0EA5B7" stroke="#E0F2FE" strokeWidth="1" />
      <rect x="3" y="5" width="18" height="5" rx="2.5" fill="#0B7285" />
      <rect x="7" y="13" width="3.5" height="3.5" rx="0.8" fill="#FDE047" />
      <rect x="13.5" y="13" width="3.5" height="3.5" rx="0.8" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
}

export function MissionSlotIcon({ slot, size = 22 }: { slot: 'campaign' | 'colorTiles' | 'endless' | 'universal'; size?: number }) {
  if (slot === 'campaign') return <CampaignVaultIcon size={size} />;
  if (slot === 'colorTiles') return <ColorTilesClusterIcon size={size} />;
  if (slot === 'endless') return <EndlessPrismIcon size={size} />;
  return <BoosterHammerIcon size={size} />;
}
