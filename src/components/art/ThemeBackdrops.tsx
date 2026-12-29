// BLOCK IN JAM — Rich multi-layered SVG/CSS backdrops for all 18 themes
import { useId } from 'react';
import type { ThemeId } from '../../core/ThemeConfig';

function useUid(prefix: string): string {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

export function ThemeBackdrop({ themeId }: { themeId: ThemeId }) {
  const u = useUid('tb');
  const baseStyle = {
    position: 'fixed' as const,
    inset: 0,
    pointerEvents: 'none' as const,
    zIndex: 0,
    overflow: 'hidden' as const,
  };

  if (themeId === 'obsidian-gold') {
    return (
      <div data-theme-backdrop="obsidian-gold" aria-hidden="true" style={baseStyle}>
        <svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id={`${u}-g`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#C79B3F" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#E2BA63" stopOpacity="0.38" />
            </linearGradient>
            <radialGradient id={`${u}-r`} cx="50%" cy="22%" r="60%">
              <stop offset="0%" stopColor="#E2BA63" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0C0B0A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="390" height="844" fill={`url(#${u}-r)`} />
          <g fill="none" stroke={`url(#${u}-g)`} strokeWidth="0.9">
            <polygon points="195,55 345,205 195,355 45,205" />
            <polygon points="195,88 312,205 195,322 78,205" opacity="0.65" />
            <polygon points="195,488 355,648 195,808 35,648" opacity="0.7" />
            <line x1="0" y1="120" x2="390" y2="510" opacity="0.42" />
            <line x1="390" y1="120" x2="0" y2="510" opacity="0.42" />
            <path d="M18 46 V18 H46 M372 46 V18 H344 M18 798 V826 H46 M372 798 V826 H344" strokeWidth="1.4" />
          </g>
        </svg>
      </div>
    );
  }

  if (themeId === 'aurora-borealis') {
    return (
      <div data-theme-backdrop="aurora-borealis" aria-hidden="true" style={baseStyle}>
        <svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id={`${u}-a1`} x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0" />
              <stop offset="40%" stopColor="#34D399" stopOpacity="0.22" />
              <stop offset="70%" stopColor="#A78BFA" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M-20 210 Q100 90 210 185 T420 130 L420 340 Q260 280 140 345 T-20 310 Z" fill={`url(#${u}-a1)`} />
          <path d="M-20 675 L58 612 L118 655 L198 588 L268 648 L338 602 L410 668 L410 854 L-20 854 Z" fill="rgba(6,17,33,0.68)" />
          <path d="M-20 726 L88 672 L176 716 L262 664 L348 712 L410 688 L410 854 L-20 854 Z" fill="rgba(18,41,71,0.52)" />
        </svg>
      </div>
    );
  }

  if (themeId === 'glacier-crystal') {
    return (
      <div data-theme-backdrop="glacier-crystal" aria-hidden="true" style={baseStyle}>
        <svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <polygon points="0,0 175,0 62,240 0,180" fill="rgba(125,211,252,0.22)" />
          <polygon points="390,0 240,0 320,210 390,175" fill="rgba(255,255,255,0.62)" />
          <polygon points="0,680 140,610 190,844 0,844" fill="rgba(56,189,248,0.16)" />
          <polygon points="390,640 240,710 215,844 390,844" fill="rgba(186,230,253,0.42)" />
          <g fill="none" stroke="rgba(2,132,199,0.16)" strokeWidth="1">
            <polygon points="75,260 112,298 75,336 38,298" />
            <polygon points="325,310 358,342 325,374 292,342" />
            <line x1="0" y1="180" x2="175" y2="0" />
            <line x1="390" y1="175" x2="240" y2="0" />
          </g>
        </svg>
      </div>
    );
  }

  if (themeId === 'sahara-sunset') {
    return (
      <div data-theme-backdrop="sahara-sunset" aria-hidden="true" style={baseStyle}>
        <svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id={`${u}-sun`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.46" />
              <stop offset="52%" stopColor="#FB923C" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#241411" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="195" cy="560" r="190" fill={`url(#${u}-sun)`} />
          <path d="M-20 635 Q90 585 195 628 T410 612 L410 854 L-20 854 Z" fill="rgba(154,52,18,0.42)" />
          <path d="M-20 700 Q115 645 220 702 T410 676 L410 854 L-20 854 Z" fill="rgba(74,40,29,0.72)" />
          <path d="M-20 760 Q140 722 250 768 T410 742 L410 854 L-20 854 Z" fill="rgba(36,20,17,0.88)" />
        </svg>
      </div>
    );
  }

  if (themeId === 'abyssal-coral') {
    return (
      <div data-theme-backdrop="abyssal-coral" aria-hidden="true" style={baseStyle}>
        <svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <path d="M-10 844 L-10 710 Q40 660 80 715 T170 705 Q215 645 258 708 T398 690 L398 844 Z" fill="rgba(4,26,33,0.72)" />
          <g fill="rgba(255,122,107,0.18)">
            <path d="M42 844 V735 C42 715 24 712 24 694 C24 684 34 684 36 694 C38 704 46 706 48 692 C50 678 62 678 60 694 C58 712 50 722 52 745 V844 Z" />
            <path d="M336 844 V726 C336 708 320 702 322 686 C324 676 334 676 336 688 C338 698 346 696 350 682 C354 670 364 674 360 692 C354 714 348 720 348 746 V844 Z" />
          </g>
          <ellipse cx="195" cy="95" rx="220" ry="120" fill="rgba(45,212,191,0.12)" />
        </svg>
      </div>
    );
  }

  if (themeId === 'minimal-studio') {
    return (
      <div data-theme-backdrop="minimal-studio" aria-hidden="true" style={baseStyle}>
        <svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <g fill="none" stroke="rgba(24,24,27,0.065)" strokeWidth="1.2">
            <circle cx="340" cy="110" r="130" />
            <circle cx="48" cy="740" r="155" />
            <line x1="28" y1="0" x2="28" y2="844" />
            <line x1="362" y1="0" x2="362" y2="844" />
          </g>
          <rect x="28" y="88" width="18" height="4" rx="2" fill="#E03A26" opacity="0.55" />
          <rect x="344" y="746" width="18" height="4" rx="2" fill="#1E56C5" opacity="0.48" />
        </svg>
      </div>
    );
  }

  // Subtle architectural / environmental layers for the 12 classic & live themes
  const layerMap: Partial<Record<ThemeId, { a: string; b: string; stroke: string }>> = {
    'tactile-acrylic': { a: 'rgba(240,93,35,0.06)', b: 'rgba(45,127,249,0.05)', stroke: 'rgba(35,38,43,0.06)' },
    'night-prism': { a: 'rgba(6,182,212,0.14)', b: 'rgba(255,90,110,0.09)', stroke: 'rgba(103,232,249,0.12)' },
    'artisan-wood': { a: 'rgba(212,167,63,0.12)', b: 'rgba(200,90,50,0.08)', stroke: 'rgba(212,167,63,0.18)' },
    'obsidian-vault': { a: 'rgba(255,107,43,0.12)', b: 'rgba(56,189,248,0.1)', stroke: 'rgba(148,163,184,0.14)' },
    'sakura-garden': { a: 'rgba(244,114,182,0.12)', b: 'rgba(251,207,232,0.2)', stroke: 'rgba(219,39,119,0.1)' },
    'christmas-night': { a: 'rgba(234,179,8,0.12)', b: 'rgba(29,62,50,0.22)', stroke: 'rgba(254,240,138,0.12)' },
    'cyber-neon': { a: 'rgba(255,46,147,0.14)', b: 'rgba(0,240,255,0.1)', stroke: 'rgba(0,240,255,0.14)' },
    'matrix-code': { a: 'rgba(0,255,102,0.1)', b: 'rgba(0,229,255,0.06)', stroke: 'rgba(0,255,102,0.12)' },
    'bamboo-zen': { a: 'rgba(34,197,94,0.1)', b: 'rgba(234,179,8,0.06)', stroke: 'rgba(47,76,59,0.1)' },
    'deep-ocean': { a: 'rgba(45,212,191,0.14)', b: 'rgba(0,229,255,0.08)', stroke: 'rgba(103,232,249,0.12)' },
    'golden-mirage': { a: 'rgba(245,158,11,0.14)', b: 'rgba(13,148,136,0.08)', stroke: 'rgba(217,119,6,0.14)' },
    'cosmic-nebula': { a: 'rgba(168,85,247,0.14)', b: 'rgba(244,114,182,0.1)', stroke: 'rgba(233,213,255,0.12)' },
  };
  const cfg = layerMap[themeId] ?? { a: 'rgba(148,163,184,0.08)', b: 'rgba(148,163,184,0.06)', stroke: 'rgba(148,163,184,0.1)' };

  return (
    <div data-theme-backdrop={themeId} aria-hidden="true" style={baseStyle}>
      <svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
        <circle cx="48" cy="110" r="160" fill={cfg.a} />
        <circle cx="352" cy="735" r="190" fill={cfg.b} />
        <path d="M-20 675 Q110 620 220 670 T410 640" fill="none" stroke={cfg.stroke} strokeWidth="1.2" />
        <path d="M-20 140 Q120 185 260 120 T410 155" fill="none" stroke={cfg.stroke} strokeWidth="1" opacity="0.7" />
      </svg>
    </div>
  );
}

/** Compact live signature motif drawn behind each 56×56 theme preview card in the Shop. */
export function ThemeMiniBackdrop({ themeId }: { themeId: ThemeId }) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 56 56" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} aria-hidden="true">
      {themeId === 'obsidian-gold' && (
        <g fill="none" stroke="#E2BA63" strokeOpacity="0.65" strokeWidth="1">
          <polygon points="28,4 52,28 28,52 4,28" />
          <line x1="0" y1="0" x2="56" y2="56" strokeOpacity="0.35" />
        </g>
      )}
      {themeId === 'aurora-borealis' && (
        <path d="M-4 22 Q18 6 34 22 T60 14 L60 32 Q36 22 18 32 T-4 28 Z" fill="#34D399" opacity="0.45" />
      )}
      {themeId === 'glacier-crystal' && (
        <>
          <polygon points="0,0 28,0 10,30 0,22" fill="rgba(56,189,248,0.38)" />
          <polygon points="56,56 26,56 44,24 56,30" fill="rgba(255,255,255,0.68)" />
        </>
      )}
      {themeId === 'sahara-sunset' && (
        <>
          <circle cx="28" cy="24" r="14" fill="rgba(251,146,60,0.52)" />
          <path d="M0 40 Q18 30 34 40 T56 36 L56 56 L0 56 Z" fill="rgba(154,52,18,0.65)" />
        </>
      )}
      {themeId === 'abyssal-coral' && (
        <>
          <path d="M12 0 L24 0 L18 56 L4 56 Z" fill="rgba(45,212,191,0.24)" />
          <circle cx="42" cy="40" r="8" fill="rgba(255,122,107,0.42)" />
        </>
      )}
      {themeId === 'minimal-studio' && (
        <g fill="none" stroke="rgba(24,24,27,0.16)" strokeWidth="1">
          <circle cx="48" cy="10" r="18" />
          <line x1="6" y1="0" x2="6" y2="56" />
        </g>
      )}
    </svg>
  );
}
