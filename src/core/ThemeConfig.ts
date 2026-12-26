import type { BlockColorKey } from './types';

export type ThemeId =
  | 'tactile-acrylic'
  | 'night-prism'
  | 'artisan-wood'
  | 'obsidian-vault'
  | 'matrix-code'
  | 'christmas-night'
  | 'sakura-garden'
  | 'cyber-neon';

export type ThemeSurfaceStyle =
  | 'stone'
  | 'prism'
  | 'wood'
  | 'obsidian'
  | 'matrix'
  | 'christmas'
  | 'sakura'
  | 'cyber';

export interface ThemeCatalogEntry {
  readonly id: ThemeId;
  readonly name: string;
  readonly priceCoins: number;
  readonly currency: 'coins' | 'gems';
  readonly isLive?: boolean;
  readonly description: string;
  readonly swatches: readonly [string, string, string, string];
}

export interface BlockColorTokens {
  readonly face: string;
  readonly faceGradientEnd: string;
  readonly topHighlight: string;
  readonly sideDepth: string;
  readonly border: string;
  readonly glow: string;
  readonly innerRecess: string;
  readonly iconFill: string;
}

export interface ThemeDefinition {
  readonly id: ThemeId;
  readonly name: string;
  readonly isDark: boolean;
  readonly surfaceStyle: ThemeSurfaceStyle;
  readonly background: {
    readonly app: string;
    readonly appGradientEnd: string;
    readonly radialGlow: string;
    readonly grainDot: string;
  };
  readonly surface: {
    readonly topBar: string;
    readonly panel: string;
    readonly panelBorder: string;
    readonly button: string;
    readonly buttonLip: string;
    readonly buttonHover: string;
    readonly buttonDisabled: string;
    readonly modalBackdrop: string;
    readonly modalCard: string;
    readonly modalLip: string;
    readonly modalBorder: string;
  };
  readonly text: {
    readonly primary: string;
    readonly secondary: string;
    readonly muted: string;
    readonly accent: string;
    readonly danger: string;
    readonly success: string;
    readonly warning: string;
  };
  readonly board: {
    readonly frameOuter: string;
    readonly frameInner: string;
    readonly frameBevelLight: string;
    readonly frameBevelDark: string;
    readonly frameBorder: string;
    readonly frameLip: string;
    readonly frameShadow: string;
    readonly cavityBg: string;
    readonly cavityShadow: string;
    readonly cellSocketBg: string;
    readonly cellSocketBorder: string;
    readonly cellSocketDot: string;
    readonly cornerBoltOuter: string;
    readonly cornerBoltInner: string;
  };
  readonly gate: {
    readonly handleBg: string;
    readonly handleTop: string;
    readonly handleLip: string;
    readonly handleBorder: string;
    readonly gripRidge: string;
    readonly closedMetalBg: string;
    readonly closedMetalLight: string;
    readonly closedMetalBorder: string;
    readonly closedLatchColor: string;
    readonly queueBadgeBg: string;
    readonly queueBadgeText: string;
    readonly queueBadgeBorder: string;
    readonly chevronColor: string;
  };
  readonly feedback: {
    readonly ghostOpenStroke: string;
    readonly ghostOpenFill: string;
    readonly ghostBlockedStroke: string;
    readonly ghostBlockedFill: string;
    readonly bumpFlashColor: string;
    readonly winWaveCore: string;
    readonly winWaveGlow: string;
    readonly deadlockBg: string;
    readonly deadlockBorder: string;
    readonly deadlockText: string;
  };
  readonly mechanics: {
    readonly pillarBg: string;
    readonly pillarTop: string;
    readonly pillarBorder: string;
    readonly pillarBolt: string;
    readonly plateCollar: string;
    readonly plateBg: string;
    readonly platePressedBg: string;
    readonly plateBorder: string;
    readonly plateIconColor: string;
    readonly circuitInactive: string;
    readonly circuitActive: string;
    readonly ledIdle: string;
    readonly ledActive: string;
    readonly ledAlert: string;
    readonly targetMatchGlow: string;
    readonly targetMismatchPulse: string;
    readonly railArrowColor: string;
    readonly railChannel: string;
    readonly hintGateGlow: string;
    readonly hintArrowColor: string;
    readonly starFilled: string;
    readonly starFilledLip: string;
    readonly starEmpty: string;
    readonly iceBg: string;
    readonly iceBorder: string;
    readonly iceBadgeBg: string;
    readonly hardBadgeBg: string;
    readonly hardBadgeText: string;
    readonly bossBadgeBg: string;
    readonly bossBadgeText: string;
    readonly coinGold: string;
    readonly lifeHeart: string;
    readonly holdSlotBg: string;
    readonly holdSlotBorder: string;
  };
  readonly shell: {
    readonly splashBg: string;
    readonly splashAccent: string;
    readonly heroGlow: string;
    readonly cardBg: string;
    readonly cardTop: string;
    readonly cardLip: string;
    readonly cardBorder: string;
    readonly cardHover: string;
    readonly primaryCtaStart: string;
    readonly primaryCtaEnd: string;
    readonly primaryCtaLip: string;
    readonly primaryCtaText: string;
    readonly secondaryCtaBg: string;
    readonly secondaryCtaTop: string;
    readonly secondaryCtaLip: string;
    readonly lockedCardBg: string;
    readonly lockedBadgeBg: string;
    readonly lockedBadgeText: string;
    readonly toggleOn: string;
    readonly toggleOff: string;
    readonly toggleThumb: string;
    readonly sliderTrack: string;
    readonly sliderFill: string;
    readonly sectionHeaderBg: string;
    readonly sectionHeaderText: string;
    readonly activeLevelBorder: string;
    readonly studioMuted: string;
  };
  readonly metrics: {
    readonly blockBevelDepthRatio: number;
    readonly blockCornerRadiusRatio: number;
    readonly blockInsetRatio: number;
    readonly frameBorderRadius: number;
    readonly minSideSafeMarginPx: number;
  };
  readonly blocks: Record<BlockColorKey, BlockColorTokens>;
}

export const BLOCK_COLOR_ORDER: ReadonlyArray<BlockColorKey> = [
  'coral',
  'cobalt',
  'emerald',
  'amber',
  'violet',
  'cyan',
  'tangerine',
  'rose',
  'lime',
];

/* -------------------------------------------------------------------------- */
/* 1. TACTILE ACRYLIC (Default — Free)                                        */
/* -------------------------------------------------------------------------- */
export const TACTILE_ACRYLIC_THEME: ThemeDefinition = {
  id: 'tactile-acrylic',
  name: 'Taktil Akrilik',
  isDark: false,
  surfaceStyle: 'stone',
  background: {
    app: '#E7E4DC',
    appGradientEnd: '#DDD9CF',
    radialGlow: 'rgba(255, 255, 255, 0.58)',
    grainDot: 'rgba(35, 38, 43, 0.042)',
  },
  surface: {
    topBar: 'rgba(244, 242, 236, 0.92)',
    panel: '#F4F2EC',
    panelBorder: '#D2CDC1',
    button: '#F4F2EC',
    buttonLip: '#C9C4B8',
    buttonHover: '#FFFFFF',
    buttonDisabled: 'rgba(232, 228, 220, 0.72)',
    modalBackdrop: 'rgba(35, 38, 43, 0.42)',
    modalCard: '#F4F2EC',
    modalLip: '#C9C4B8',
    modalBorder: '#FFFFFF',
  },
  text: {
    primary: '#23262B',
    secondary: '#6B7078',
    muted: '#888D96',
    accent: '#F05D23',
    danger: '#E5484D',
    success: '#18B26B',
    warning: '#D98A10',
  },
  board: {
    frameOuter: '#F4F2EC',
    frameInner: '#ECE9E1',
    frameBevelLight: '#FFFFFF',
    frameBevelDark: '#C9C4B8',
    frameBorder: '#FFFFFF',
    frameLip: '#C9C4B8',
    frameShadow: 'rgba(35, 38, 43, 0.16)',
    cavityBg: '#DDD9CF',
    cavityShadow: 'rgba(35, 38, 43, 0.14)',
    cellSocketBg: '#E3DFD6',
    cellSocketBorder: '#CFCAC0',
    cellSocketDot: 'rgba(107, 112, 120, 0.28)',
    cornerBoltOuter: '#C9C4B8',
    cornerBoltInner: '#DFDBD0',
  },
  gate: {
    handleBg: '#F4F2EC',
    handleTop: '#FAF8F3',
    handleLip: '#C4BFB2',
    handleBorder: '#FFFFFF',
    gripRidge: '#C5C0B4',
    closedMetalBg: '#C8C3B8',
    closedMetalLight: '#D7D3C9',
    closedMetalBorder: '#B7B2A6',
    closedLatchColor: '#8B877D',
    queueBadgeBg: '#23262B',
    queueBadgeText: '#FFFFFF',
    queueBadgeBorder: '#F4F2EC',
    chevronColor: '#6B7078',
  },
  feedback: {
    ghostOpenStroke: '#18B26B',
    ghostOpenFill: 'rgba(24, 178, 107, 0.16)',
    ghostBlockedStroke: '#E5484D',
    ghostBlockedFill: 'rgba(229, 72, 77, 0.18)',
    bumpFlashColor: '#E5484D',
    winWaveCore: '#FFFFFF',
    winWaveGlow: 'rgba(24, 178, 107, 0.42)',
    deadlockBg: '#FEECEC',
    deadlockBorder: '#E5484D',
    deadlockText: '#9F1D22',
  },
  mechanics: {
    pillarBg: '#3C414A',
    pillarTop: '#525864',
    pillarBorder: '#2C3038',
    pillarBolt: '#23262B',
    plateCollar: '#4B515C',
    plateBg: '#ECE8DF',
    platePressedBg: '#D4D0C6',
    plateBorder: '#B8B2A6',
    plateIconColor: '#23262B',
    circuitInactive: '#BDB8AC',
    circuitActive: '#18B26B',
    ledIdle: '#E5484D',
    ledActive: '#18B26B',
    ledAlert: '#E5484D',
    targetMatchGlow: 'rgba(255, 255, 255, 0.68)',
    targetMismatchPulse: '#E5484D',
    railArrowColor: 'rgba(255, 255, 255, 0.96)',
    railChannel: 'rgba(35, 38, 43, 0.22)',
    hintGateGlow: '#F05D23',
    hintArrowColor: '#F05D23',
    starFilled: '#F5A623',
    starFilledLip: '#C78212',
    starEmpty: '#CFCAC0',
    iceBg: 'rgba(186, 230, 253, 0.62)',
    iceBorder: '#38BDF8',
    iceBadgeBg: '#0369A1',
    hardBadgeBg: '#6D28D9',
    hardBadgeText: '#FFFFFF',
    bossBadgeBg: '#DC2626',
    bossBadgeText: '#FEF08A',
    coinGold: '#F5A623',
    lifeHeart: '#E5484D',
    holdSlotBg: '#ECE8DF',
    holdSlotBorder: '#2D7FF9',
  },
  shell: {
    splashBg: '#E7E4DC',
    splashAccent: '#F05D23',
    heroGlow: 'rgba(240, 93, 35, 0.18)',
    cardBg: '#F4F2EC',
    cardTop: '#FFFFFF',
    cardLip: '#C9C4B8',
    cardBorder: '#FFFFFF',
    cardHover: '#FAF8F4',
    primaryCtaStart: '#FF753B',
    primaryCtaEnd: '#F05D23',
    primaryCtaLip: '#B94010',
    primaryCtaText: '#FFFFFF',
    secondaryCtaBg: '#F4F2EC',
    secondaryCtaTop: '#FFFFFF',
    secondaryCtaLip: '#C9C4B8',
    lockedCardBg: 'rgba(232, 228, 220, 0.78)',
    lockedBadgeBg: 'rgba(240, 93, 35, 0.14)',
    lockedBadgeText: '#C84714',
    toggleOn: '#18B26B',
    toggleOff: '#C8C3B8',
    toggleThumb: '#FFFFFF',
    sliderTrack: '#D2CDC1',
    sliderFill: '#F05D23',
    sectionHeaderBg: '#E2DED5',
    sectionHeaderText: '#23262B',
    activeLevelBorder: '#F05D23',
    studioMuted: '#7E828A',
  },
  metrics: {
    blockBevelDepthRatio: 0.115,
    blockCornerRadiusRatio: 0.2,
    blockInsetRatio: 0.055,
    frameBorderRadius: 22,
    minSideSafeMarginPx: 32,
  },
  blocks: {
    coral: { face: '#F7655B', faceGradientEnd: '#F05348', topHighlight: 'rgba(255,255,255,0.45)', sideDepth: '#B5352C', border: 'rgba(255,255,255,0.56)', glow: 'rgba(240,83,72,0.34)', innerRecess: 'rgba(130,26,18,0.14)', iconFill: '#F05348' },
    cobalt: { face: '#4791FF', faceGradientEnd: '#2D7FF9', topHighlight: 'rgba(255,255,255,0.46)', sideDepth: '#1B57B5', border: 'rgba(255,255,255,0.56)', glow: 'rgba(45,127,249,0.34)', innerRecess: 'rgba(14,48,112,0.14)', iconFill: '#2D7FF9' },
    emerald: { face: '#24B979', faceGradientEnd: '#16A366', topHighlight: 'rgba(255,255,255,0.44)', sideDepth: '#0E7045', border: 'rgba(255,255,255,0.54)', glow: 'rgba(22,163,102,0.34)', innerRecess: 'rgba(8,72,42,0.14)', iconFill: '#16A366' },
    amber: { face: '#FBC04E', faceGradientEnd: '#F5A623', topHighlight: 'rgba(255,255,255,0.5)', sideDepth: '#B87810', border: 'rgba(255,255,255,0.62)', glow: 'rgba(245,166,35,0.36)', innerRecess: 'rgba(128,78,8,0.13)', iconFill: '#E59514' },
    violet: { face: '#9E74FF', faceGradientEnd: '#8B5CF6', topHighlight: 'rgba(255,255,255,0.46)', sideDepth: '#6138B8', border: 'rgba(255,255,255,0.56)', glow: 'rgba(139,92,246,0.34)', innerRecess: 'rgba(54,24,118,0.14)', iconFill: '#8B5CF6' },
    cyan: { face: '#22BACE', faceGradientEnd: '#0EA5B7', topHighlight: 'rgba(255,255,255,0.46)', sideDepth: '#097482', border: 'rgba(255,255,255,0.56)', glow: 'rgba(14,165,183,0.34)', innerRecess: 'rgba(6,74,84,0.14)', iconFill: '#0EA5B7' },
    tangerine: { face: '#FF753B', faceGradientEnd: '#F05D23', topHighlight: 'rgba(255,255,255,0.46)', sideDepth: '#B63E11', border: 'rgba(255,255,255,0.56)', glow: 'rgba(240,93,35,0.34)', innerRecess: 'rgba(125,38,8,0.14)', iconFill: '#F05D23' },
    rose: { face: '#F062A2', faceGradientEnd: '#E1498A', topHighlight: 'rgba(255,255,255,0.46)', sideDepth: '#A82A62', border: 'rgba(255,255,255,0.56)', glow: 'rgba(225,73,138,0.34)', innerRecess: 'rgba(116,20,62,0.14)', iconFill: '#E1498A' },
    lime: { face: '#84CC16', faceGradientEnd: '#65A30D', topHighlight: 'rgba(255,255,255,0.46)', sideDepth: '#487508', border: 'rgba(255,255,255,0.56)', glow: 'rgba(101,163,13,0.34)', innerRecess: 'rgba(54,83,12,0.14)', iconFill: '#65A30D' },
  },
};

/* -------------------------------------------------------------------------- */
/* 2. NIGHT PRISM (Gece Prizması — 400 Altın)                                 */
/* -------------------------------------------------------------------------- */
export const NIGHT_PRISM_THEME: ThemeDefinition = {
  id: 'night-prism',
  name: 'Gece Prizması',
  isDark: true,
  surfaceStyle: 'prism',
  background: {
    app: '#0B101D',
    appGradientEnd: '#141C2F',
    radialGlow: 'rgba(6, 182, 212, 0.14)',
    grainDot: 'rgba(148, 163, 184, 0.055)',
  },
  surface: {
    topBar: 'rgba(20, 28, 47, 0.9)',
    panel: '#1B2438',
    panelBorder: '#334566',
    button: '#1F2A42',
    buttonLip: '#0A0F1A',
    buttonHover: '#263452',
    buttonDisabled: 'rgba(27, 36, 56, 0.55)',
    modalBackdrop: 'rgba(4, 8, 18, 0.72)',
    modalCard: '#1B2438',
    modalLip: '#0A0F1A',
    modalBorder: '#3B4D70',
  },
  text: {
    primary: '#F1F5F9',
    secondary: '#94A3B8',
    muted: '#64748B',
    accent: '#06B6D4',
    danger: '#F43F5E',
    success: '#10B981',
    warning: '#FBBF24',
  },
  board: {
    frameOuter: '#1B2438',
    frameInner: '#151D2E',
    frameBevelLight: '#3B4D70',
    frameBevelDark: '#0A0F1A',
    frameBorder: '#3B4D70',
    frameLip: '#0A0F1A',
    frameShadow: 'rgba(0, 0, 0, 0.55)',
    cavityBg: '#0E1525',
    cavityShadow: 'rgba(0, 0, 0, 0.62)',
    cellSocketBg: '#121B2E',
    cellSocketBorder: '#1C2740',
    cellSocketDot: 'rgba(148, 163, 184, 0.22)',
    cornerBoltOuter: '#3B4D70',
    cornerBoltInner: '#0E1525',
  },
  gate: {
    handleBg: '#1B2438',
    handleTop: '#263452',
    handleLip: '#0A0F1A',
    handleBorder: '#3B4D70',
    gripRidge: '#4B6088',
    closedMetalBg: '#141B2B',
    closedMetalLight: '#1E283D',
    closedMetalBorder: '#2C3B58',
    closedLatchColor: '#4B5E82',
    queueBadgeBg: '#06B6D4',
    queueBadgeText: '#08101C',
    queueBadgeBorder: '#1B2438',
    chevronColor: '#94A3B8',
  },
  feedback: {
    ghostOpenStroke: '#10B981',
    ghostOpenFill: 'rgba(16, 185, 129, 0.22)',
    ghostBlockedStroke: '#F43F5E',
    ghostBlockedFill: 'rgba(244, 63, 94, 0.22)',
    bumpFlashColor: '#F43F5E',
    winWaveCore: '#CFFAFE',
    winWaveGlow: 'rgba(6, 182, 212, 0.55)',
    deadlockBg: 'rgba(136, 19, 55, 0.82)',
    deadlockBorder: '#F43F5E',
    deadlockText: '#FFE4E6',
  },
  mechanics: {
    pillarBg: '#273248',
    pillarTop: '#3A4A68',
    pillarBorder: '#4F6489',
    pillarBolt: '#0B101D',
    plateCollar: '#0E1525',
    plateBg: '#283652',
    platePressedBg: '#162135',
    plateBorder: '#4B6088',
    plateIconColor: '#F1F5F9',
    circuitInactive: '#2C3B58',
    circuitActive: '#06B6D4',
    ledIdle: '#F43F5E',
    ledActive: '#10B981',
    ledAlert: '#F43F5E',
    targetMatchGlow: 'rgba(16, 185, 129, 0.55)',
    targetMismatchPulse: '#F43F5E',
    railArrowColor: '#FFFFFF',
    railChannel: 'rgba(11, 16, 29, 0.36)',
    hintGateGlow: '#06B6D4',
    hintArrowColor: '#22D3EE',
    starFilled: '#FBBF24',
    starFilledLip: '#B45309',
    starEmpty: '#334155',
    iceBg: 'rgba(125, 211, 252, 0.55)',
    iceBorder: '#38BDF8',
    iceBadgeBg: '#0284C7',
    hardBadgeBg: '#7C3AED',
    hardBadgeText: '#FFFFFF',
    bossBadgeBg: '#E11D48',
    bossBadgeText: '#FEF08A',
    coinGold: '#FBBF24',
    lifeHeart: '#F43F5E',
    holdSlotBg: '#141C2F',
    holdSlotBorder: '#06B6D4',
  },
  shell: {
    splashBg: '#0B101D',
    splashAccent: '#06B6D4',
    heroGlow: 'rgba(6, 182, 212, 0.28)',
    cardBg: '#1B2438',
    cardTop: '#24304A',
    cardLip: '#0A0F1A',
    cardBorder: '#3B4D70',
    cardHover: '#263452',
    primaryCtaStart: '#22D3EE',
    primaryCtaEnd: '#06B6D4',
    primaryCtaLip: '#0E7490',
    primaryCtaText: '#07101C',
    secondaryCtaBg: '#1B2438',
    secondaryCtaTop: '#263452',
    secondaryCtaLip: '#0A0F1A',
    lockedCardBg: 'rgba(20, 28, 47, 0.72)',
    lockedBadgeBg: 'rgba(6, 182, 212, 0.2)',
    lockedBadgeText: '#67E8F9',
    toggleOn: '#10B981',
    toggleOff: '#334155',
    toggleThumb: '#F8FAFC',
    sliderTrack: '#263452',
    sliderFill: '#06B6D4',
    sectionHeaderBg: '#162033',
    sectionHeaderText: '#E2E8F0',
    activeLevelBorder: '#06B6D4',
    studioMuted: '#64748B',
  },
  metrics: {
    blockBevelDepthRatio: 0.115,
    blockCornerRadiusRatio: 0.2,
    blockInsetRatio: 0.055,
    frameBorderRadius: 22,
    minSideSafeMarginPx: 32,
  },
  blocks: {
    coral: { face: '#FF7385', faceGradientEnd: '#FF5A6E', topHighlight: 'rgba(255,255,255,0.42)', sideDepth: '#B82E42', border: 'rgba(255,255,255,0.5)', glow: 'rgba(255,90,110,0.48)', innerRecess: 'rgba(120,16,32,0.2)', iconFill: '#FF5A6E' },
    cobalt: { face: '#60A5FA', faceGradientEnd: '#3B82F6', topHighlight: 'rgba(255,255,255,0.44)', sideDepth: '#1D4ED8', border: 'rgba(255,255,255,0.5)', glow: 'rgba(59,130,246,0.5)', innerRecess: 'rgba(18,46,120,0.2)', iconFill: '#3B82F6' },
    emerald: { face: '#34D399', faceGradientEnd: '#10B981', topHighlight: 'rgba(255,255,255,0.44)', sideDepth: '#047857', border: 'rgba(255,255,255,0.5)', glow: 'rgba(16,185,129,0.48)', innerRecess: 'rgba(6,72,52,0.2)', iconFill: '#10B981' },
    amber: { face: '#FCD34D', faceGradientEnd: '#FBBF24', topHighlight: 'rgba(255,255,255,0.5)', sideDepth: '#B45309', border: 'rgba(255,255,255,0.56)', glow: 'rgba(251,191,36,0.48)', innerRecess: 'rgba(120,60,8,0.18)', iconFill: '#FBBF24' },
    violet: { face: '#C084FC', faceGradientEnd: '#A855F7', topHighlight: 'rgba(255,255,255,0.44)', sideDepth: '#7E22CE', border: 'rgba(255,255,255,0.5)', glow: 'rgba(168,85,247,0.48)', innerRecess: 'rgba(68,18,120,0.2)', iconFill: '#A855F7' },
    cyan: { face: '#22D3EE', faceGradientEnd: '#06B6D4', topHighlight: 'rgba(255,255,255,0.48)', sideDepth: '#0E7490', border: 'rgba(255,255,255,0.52)', glow: 'rgba(6,182,212,0.52)', innerRecess: 'rgba(6,70,88,0.2)', iconFill: '#06B6D4' },
    tangerine: { face: '#FB923C', faceGradientEnd: '#F97316', topHighlight: 'rgba(255,255,255,0.44)', sideDepth: '#C2410C', border: 'rgba(255,255,255,0.5)', glow: 'rgba(249,115,22,0.48)', innerRecess: 'rgba(116,38,8,0.2)', iconFill: '#F97316' },
    rose: { face: '#F472B6', faceGradientEnd: '#EC4899', topHighlight: 'rgba(255,255,255,0.44)', sideDepth: '#BE185D', border: 'rgba(255,255,255,0.5)', glow: 'rgba(236,72,153,0.48)', innerRecess: 'rgba(118,18,62,0.2)', iconFill: '#EC4899' },
    lime: { face: '#A3E635', faceGradientEnd: '#84CC16', topHighlight: 'rgba(255,255,255,0.46)', sideDepth: '#4D7C0F', border: 'rgba(255,255,255,0.52)', glow: 'rgba(132,204,22,0.46)', innerRecess: 'rgba(54,83,16,0.2)', iconFill: '#84CC16' },
  },
};

/* -------------------------------------------------------------------------- */
/* 3. ARTISAN WOOD (Zanaatkâr Kutusu — 600 Altın)                             */
/* -------------------------------------------------------------------------- */
export const ARTISAN_WOOD_THEME: ThemeDefinition = {
  id: 'artisan-wood',
  name: 'Zanaatkâr Kutusu',
  isDark: false,
  surfaceStyle: 'wood',
  background: {
    app: '#D8CBB8',
    appGradientEnd: '#C7B79F',
    radialGlow: 'rgba(255, 248, 232, 0.5)',
    grainDot: 'rgba(92, 61, 40, 0.05)',
  },
  surface: {
    topBar: 'rgba(239, 230, 213, 0.92)',
    panel: '#EFE6D5',
    panelBorder: '#C7B496',
    button: '#EFE6D5',
    buttonLip: '#B59E7C',
    buttonHover: '#F8F2E6',
    buttonDisabled: 'rgba(218, 203, 178, 0.72)',
    modalBackdrop: 'rgba(44, 30, 20, 0.52)',
    modalCard: '#EFE6D5',
    modalLip: '#9E825E',
    modalBorder: '#FFF8EB',
  },
  text: {
    primary: '#2C1E14',
    secondary: '#6E5643',
    muted: '#8D7662',
    accent: '#C85A32',
    danger: '#B83B3B',
    success: '#2E8B57',
    warning: '#B57B14',
  },
  board: {
    frameOuter: '#5C3D28',
    frameInner: '#4C311F',
    frameBevelLight: '#7A553B',
    frameBevelDark: '#3B2416',
    frameBorder: '#7A553B',
    frameLip: '#3B2416',
    frameShadow: 'rgba(44, 30, 20, 0.28)',
    cavityBg: '#EFE6D5',
    cavityShadow: 'rgba(44, 30, 20, 0.2)',
    cellSocketBg: '#E7DCC6',
    cellSocketBorder: '#DACBB2',
    cellSocketDot: 'rgba(110, 86, 67, 0.28)',
    cornerBoltOuter: '#B58928',
    cornerBoltInner: '#D4A73F',
  },
  gate: {
    handleBg: '#D4A73F',
    handleTop: '#E5BF5D',
    handleLip: '#9C731D',
    handleBorder: '#F2D57E',
    gripRidge: '#8F6A1E',
    closedMetalBg: '#B58928',
    closedMetalLight: '#C99C36',
    closedMetalBorder: '#8D671A',
    closedLatchColor: '#5C3D28',
    queueBadgeBg: '#2C1E14',
    queueBadgeText: '#F8F2E6',
    queueBadgeBorder: '#D4A73F',
    chevronColor: '#5C3D28',
  },
  feedback: {
    ghostOpenStroke: '#2E8B57',
    ghostOpenFill: 'rgba(46, 139, 87, 0.18)',
    ghostBlockedStroke: '#B83B3B',
    ghostBlockedFill: 'rgba(184, 59, 59, 0.2)',
    bumpFlashColor: '#B83B3B',
    winWaveCore: '#FFF8EB',
    winWaveGlow: 'rgba(212, 167, 63, 0.5)',
    deadlockBg: '#F9E5E3',
    deadlockBorder: '#B83B3B',
    deadlockText: '#7D1E1E',
  },
  mechanics: {
    pillarBg: '#4A3728',
    pillarTop: '#6B4F39',
    pillarBorder: '#B58928',
    pillarBolt: '#D4A73F',
    plateCollar: '#5C3D28',
    plateBg: '#D4A73F',
    platePressedBg: '#B58928',
    plateBorder: '#7A553B',
    plateIconColor: '#2C1E14',
    circuitInactive: '#C8B69A',
    circuitActive: '#2E8B57',
    ledIdle: '#B83B3B',
    ledActive: '#2E8B57',
    ledAlert: '#B83B3B',
    targetMatchGlow: 'rgba(212, 167, 63, 0.65)',
    targetMismatchPulse: '#B83B3B',
    railArrowColor: '#FFF8EB',
    railChannel: 'rgba(44, 30, 20, 0.26)',
    hintGateGlow: '#C85A32',
    hintArrowColor: '#C85A32',
    starFilled: '#D4A73F',
    starFilledLip: '#9B7218',
    starEmpty: '#CFC0A6',
    iceBg: 'rgba(205, 232, 240, 0.6)',
    iceBorder: '#4A90A4',
    iceBadgeBg: '#2B6777',
    hardBadgeBg: '#7B4B94',
    hardBadgeText: '#FFF8EB',
    bossBadgeBg: '#9B2226',
    bossBadgeText: '#F7D774',
    coinGold: '#D4A73F',
    lifeHeart: '#B83B3B',
    holdSlotBg: '#E7DCC6',
    holdSlotBorder: '#B58928',
  },
  shell: {
    splashBg: '#D8CBB8',
    splashAccent: '#C85A32',
    heroGlow: 'rgba(200, 90, 50, 0.2)',
    cardBg: '#EFE6D5',
    cardTop: '#F9F3E7',
    cardLip: '#B59E7C',
    cardBorder: '#FFF8EB',
    cardHover: '#F6EFE0',
    primaryCtaStart: '#D86A40',
    primaryCtaEnd: '#C85A32',
    primaryCtaLip: '#8C3B1E',
    primaryCtaText: '#FFF8EB',
    secondaryCtaBg: '#EFE6D5',
    secondaryCtaTop: '#FAF5EA',
    secondaryCtaLip: '#B59E7C',
    lockedCardBg: 'rgba(216, 203, 184, 0.78)',
    lockedBadgeBg: 'rgba(200, 90, 50, 0.16)',
    lockedBadgeText: '#8C3B1E',
    toggleOn: '#2E8B57',
    toggleOff: '#B8A589',
    toggleThumb: '#FFF8EB',
    sliderTrack: '#CBB89A',
    sliderFill: '#C85A32',
    sectionHeaderBg: '#E0D2BA',
    sectionHeaderText: '#2C1E14',
    activeLevelBorder: '#C85A32',
    studioMuted: '#6E5643',
  },
  metrics: {
    blockBevelDepthRatio: 0.115,
    blockCornerRadiusRatio: 0.18,
    blockInsetRatio: 0.055,
    frameBorderRadius: 20,
    minSideSafeMarginPx: 32,
  },
  blocks: {
    coral: { face: '#E06856', faceGradientEnd: '#D65745', topHighlight: 'rgba(255,248,235,0.42)', sideDepth: '#9A3729', border: 'rgba(255,248,235,0.5)', glow: 'rgba(214,87,69,0.34)', innerRecess: 'rgba(92,26,18,0.16)', iconFill: '#D65745' },
    cobalt: { face: '#4879B5', faceGradientEnd: '#35639B', topHighlight: 'rgba(255,248,235,0.42)', sideDepth: '#21426A', border: 'rgba(255,248,235,0.5)', glow: 'rgba(53,99,155,0.34)', innerRecess: 'rgba(18,38,68,0.18)', iconFill: '#35639B' },
    emerald: { face: '#3D9C6D', faceGradientEnd: '#2F855A', topHighlight: 'rgba(255,248,235,0.42)', sideDepth: '#1D593B', border: 'rgba(255,248,235,0.5)', glow: 'rgba(47,133,90,0.34)', innerRecess: 'rgba(12,52,32,0.18)', iconFill: '#2F855A' },
    amber: { face: '#E3B042', faceGradientEnd: '#D69E2E', topHighlight: 'rgba(255,248,235,0.48)', sideDepth: '#9C6F17', border: 'rgba(255,248,235,0.58)', glow: 'rgba(214,158,46,0.36)', innerRecess: 'rgba(104,68,10,0.16)', iconFill: '#C78F22' },
    violet: { face: '#9260AC', faceGradientEnd: '#7B4B94', topHighlight: 'rgba(255,248,235,0.42)', sideDepth: '#522E66', border: 'rgba(255,248,235,0.5)', glow: 'rgba(123,75,148,0.34)', innerRecess: 'rgba(52,24,68,0.18)', iconFill: '#7B4B94' },
    cyan: { face: '#3B9491', faceGradientEnd: '#2B7A78', topHighlight: 'rgba(255,248,235,0.42)', sideDepth: '#1B5251', border: 'rgba(255,248,235,0.5)', glow: 'rgba(43,122,120,0.34)', innerRecess: 'rgba(14,52,50,0.18)', iconFill: '#2B7A78' },
    tangerine: { face: '#D86A40', faceGradientEnd: '#C85A32', topHighlight: 'rgba(255,248,235,0.42)', sideDepth: '#8C3B1E', border: 'rgba(255,248,235,0.5)', glow: 'rgba(200,90,50,0.34)', innerRecess: 'rgba(92,32,12,0.16)', iconFill: '#C85A32' },
    rose: { face: '#C25C78', faceGradientEnd: '#AA4460', topHighlight: 'rgba(255,248,235,0.42)', sideDepth: '#75293F', border: 'rgba(255,248,235,0.5)', glow: 'rgba(170,68,96,0.34)', innerRecess: 'rgba(82,22,40,0.18)', iconFill: '#AA4460' },
    lime: { face: '#7A9940', faceGradientEnd: '#648030', topHighlight: 'rgba(255,248,235,0.42)', sideDepth: '#43571E', border: 'rgba(255,248,235,0.5)', glow: 'rgba(100,128,48,0.34)', innerRecess: 'rgba(44,58,18,0.18)', iconFill: '#648030' },
  },
};

/* -------------------------------------------------------------------------- */
/* 4. OBSIDIAN VAULT (Obsidyen Kasa — 800 Altın)                              */
/* -------------------------------------------------------------------------- */
export const OBSIDIAN_VAULT_THEME: ThemeDefinition = {
  id: 'obsidian-vault',
  name: 'Obsidyen Kasa',
  isDark: true,
  surfaceStyle: 'obsidian',
  background: {
    app: '#111317',
    appGradientEnd: '#1A1D24',
    radialGlow: 'rgba(255, 107, 43, 0.1)',
    grainDot: 'rgba(156, 163, 175, 0.05)',
  },
  surface: {
    topBar: 'rgba(26, 29, 36, 0.92)',
    panel: '#232730',
    panelBorder: '#3A4150',
    button: '#252A34',
    buttonLip: '#0E1014',
    buttonHover: '#2E3442',
    buttonDisabled: 'rgba(35, 39, 48, 0.55)',
    modalBackdrop: 'rgba(6, 7, 10, 0.78)',
    modalCard: '#232730',
    modalLip: '#0E1014',
    modalBorder: '#3A4150',
  },
  text: {
    primary: '#F3F4F6',
    secondary: '#9CA3AF',
    muted: '#6B7280',
    accent: '#FF6B2B',
    danger: '#EF4444',
    success: '#22C55E',
    warning: '#F59E0B',
  },
  board: {
    frameOuter: '#232730',
    frameInner: '#1B1E26',
    frameBevelLight: '#3A4150',
    frameBevelDark: '#0E1014',
    frameBorder: '#3A4150',
    frameLip: '#0E1014',
    frameShadow: 'rgba(0, 0, 0, 0.65)',
    cavityBg: '#14171D',
    cavityShadow: 'rgba(0, 0, 0, 0.7)',
    cellSocketBg: '#171B22',
    cellSocketBorder: '#242936',
    cellSocketDot: 'rgba(156, 163, 175, 0.2)',
    cornerBoltOuter: '#4B5563',
    cornerBoltInner: '#111317',
  },
  gate: {
    handleBg: '#232730',
    handleTop: '#2E3442',
    handleLip: '#0E1014',
    handleBorder: '#3A4150',
    gripRidge: '#4B5563',
    closedMetalBg: '#181B22',
    closedMetalLight: '#222630',
    closedMetalBorder: '#313746',
    closedLatchColor: '#525B6E',
    queueBadgeBg: '#FF6B2B',
    queueBadgeText: '#FFFFFF',
    queueBadgeBorder: '#232730',
    chevronColor: '#9CA3AF',
  },
  feedback: {
    ghostOpenStroke: '#22C55E',
    ghostOpenFill: 'rgba(34, 197, 94, 0.2)',
    ghostBlockedStroke: '#EF4444',
    ghostBlockedFill: 'rgba(239, 68, 68, 0.22)',
    bumpFlashColor: '#EF4444',
    winWaveCore: '#FED7AA',
    winWaveGlow: 'rgba(255, 107, 43, 0.55)',
    deadlockBg: 'rgba(127, 29, 29, 0.85)',
    deadlockBorder: '#EF4444',
    deadlockText: '#FEE2E2',
  },
  mechanics: {
    pillarBg: '#2C313C',
    pillarTop: '#3E4554',
    pillarBorder: '#525B6E',
    pillarBolt: '#111317',
    plateCollar: '#111317',
    plateBg: '#2E3442',
    platePressedBg: '#1A1E26',
    plateBorder: '#4B5563',
    plateIconColor: '#F3F4F6',
    circuitInactive: '#313746',
    circuitActive: '#FF6B2B',
    ledIdle: '#EF4444',
    ledActive: '#22C55E',
    ledAlert: '#EF4444',
    targetMatchGlow: 'rgba(34, 197, 94, 0.5)',
    targetMismatchPulse: '#EF4444',
    railArrowColor: '#FFFFFF',
    railChannel: 'rgba(17, 19, 23, 0.45)',
    hintGateGlow: '#FF6B2B',
    hintArrowColor: '#FF6B2B',
    starFilled: '#F59E0B',
    starFilledLip: '#B45309',
    starEmpty: '#374151',
    iceBg: 'rgba(147, 197, 253, 0.48)',
    iceBorder: '#38BDF8',
    iceBadgeBg: '#0369A1',
    hardBadgeBg: '#7C3AED',
    hardBadgeText: '#FFFFFF',
    bossBadgeBg: '#DC2626',
    bossBadgeText: '#FEF08A',
    coinGold: '#F59E0B',
    lifeHeart: '#EF4444',
    holdSlotBg: '#1A1D24',
    holdSlotBorder: '#FF6B2B',
  },
  shell: {
    splashBg: '#111317',
    splashAccent: '#FF6B2B',
    heroGlow: 'rgba(255, 107, 43, 0.24)',
    cardBg: '#232730',
    cardTop: '#2C313E',
    cardLip: '#0E1014',
    cardBorder: '#3A4150',
    cardHover: '#2E3442',
    primaryCtaStart: '#FF854D',
    primaryCtaEnd: '#FF6B2B',
    primaryCtaLip: '#B84210',
    primaryCtaText: '#FFFFFF',
    secondaryCtaBg: '#232730',
    secondaryCtaTop: '#2E3442',
    secondaryCtaLip: '#0E1014',
    lockedCardBg: 'rgba(26, 29, 36, 0.72)',
    lockedBadgeBg: 'rgba(255, 107, 43, 0.2)',
    lockedBadgeText: '#FF9A6B',
    toggleOn: '#22C55E',
    toggleOff: '#374151',
    toggleThumb: '#F9FAFB',
    sliderTrack: '#374151',
    sliderFill: '#FF6B2B',
    sectionHeaderBg: '#1D2129',
    sectionHeaderText: '#F3F4F6',
    activeLevelBorder: '#FF6B2B',
    studioMuted: '#6B7280',
  },
  metrics: {
    blockBevelDepthRatio: 0.115,
    blockCornerRadiusRatio: 0.18,
    blockInsetRatio: 0.055,
    frameBorderRadius: 20,
    minSideSafeMarginPx: 32,
  },
  blocks: {
    coral: { face: '#FF4D4F', faceGradientEnd: '#2B1F24', topHighlight: 'rgba(255,77,79,0.5)', sideDepth: '#991B1B', border: '#FF4D4F', glow: 'rgba(255,77,79,0.48)', innerRecess: 'rgba(255,77,79,0.2)', iconFill: '#FF4D4F' },
    cobalt: { face: '#38BDF8', faceGradientEnd: '#1E293B', topHighlight: 'rgba(56,189,248,0.5)', sideDepth: '#0369A1', border: '#38BDF8', glow: 'rgba(56,189,248,0.48)', innerRecess: 'rgba(56,189,248,0.2)', iconFill: '#38BDF8' },
    emerald: { face: '#22C55E', faceGradientEnd: '#182923', topHighlight: 'rgba(34,197,94,0.5)', sideDepth: '#15803D', border: '#22C55E', glow: 'rgba(34,197,94,0.48)', innerRecess: 'rgba(34,197,94,0.2)', iconFill: '#22C55E' },
    amber: { face: '#F59E0B', faceGradientEnd: '#2E251A', topHighlight: 'rgba(245,158,11,0.55)', sideDepth: '#B45309', border: '#F59E0B', glow: 'rgba(245,158,11,0.48)', innerRecess: 'rgba(245,158,11,0.2)', iconFill: '#F59E0B' },
    violet: { face: '#C084FC', faceGradientEnd: '#282034', topHighlight: 'rgba(192,132,252,0.5)', sideDepth: '#7E22CE', border: '#C084FC', glow: 'rgba(192,132,252,0.48)', innerRecess: 'rgba(192,132,252,0.2)', iconFill: '#C084FC' },
    cyan: { face: '#14B8A6', faceGradientEnd: '#19292B', topHighlight: 'rgba(20,184,166,0.5)', sideDepth: '#0F766E', border: '#14B8A6', glow: 'rgba(20,184,166,0.48)', innerRecess: 'rgba(20,184,166,0.2)', iconFill: '#14B8A6' },
    tangerine: { face: '#FF6B2B', faceGradientEnd: '#2D201B', topHighlight: 'rgba(255,107,43,0.52)', sideDepth: '#C2410C', border: '#FF6B2B', glow: 'rgba(255,107,43,0.5)', innerRecess: 'rgba(255,107,43,0.2)', iconFill: '#FF6B2B' },
    rose: { face: '#F43F5E', faceGradientEnd: '#2B1D24', topHighlight: 'rgba(244,63,94,0.5)', sideDepth: '#BE123C', border: '#F43F5E', glow: 'rgba(244,63,94,0.48)', innerRecess: 'rgba(244,63,94,0.2)', iconFill: '#F43F5E' },
    lime: { face: '#84CC16', faceGradientEnd: '#222A1B', topHighlight: 'rgba(132,204,22,0.5)', sideDepth: '#4D7C0F', border: '#84CC16', glow: 'rgba(132,204,22,0.46)', innerRecess: 'rgba(132,204,22,0.2)', iconFill: '#84CC16' },
  },
};

/* -------------------------------------------------------------------------- */
/* 5. MATRIX CODE (Live Digital Rain — 220 Gems)                              */
/* -------------------------------------------------------------------------- */
export const MATRIX_CODE_THEME: ThemeDefinition = {
  id: 'matrix-code',
  name: 'Matrix',
  isDark: true,
  surfaceStyle: 'matrix',
  background: {
    app: '#030805',
    appGradientEnd: '#06110A',
    radialGlow: 'rgba(0, 255, 102, 0.08)',
    grainDot: 'rgba(0, 255, 102, 0.04)',
  },
  surface: {
    topBar: 'rgba(5, 14, 9, 0.88)',
    panel: '#0A140E',
    panelBorder: '#0F4D27',
    button: '#0C1A12',
    buttonLip: '#020604',
    buttonHover: '#11261A',
    buttonDisabled: 'rgba(10, 20, 14, 0.6)',
    modalBackdrop: 'rgba(0, 5, 2, 0.82)',
    modalCard: '#0A140E',
    modalLip: '#020604',
    modalBorder: '#00FF66',
  },
  text: {
    primary: '#E6FFEE',
    secondary: '#76C995',
    muted: '#3D7A55',
    accent: '#00FF66',
    danger: '#FF1744',
    success: '#00E676',
    warning: '#CCFF00',
  },
  board: {
    frameOuter: '#0A140E',
    frameInner: '#06100A',
    frameBevelLight: '#00FF66',
    frameBevelDark: '#020603',
    frameBorder: '#00FF66',
    frameLip: '#020603',
    frameShadow: 'rgba(0, 255, 102, 0.22)',
    cavityBg: '#050C08',
    cavityShadow: 'rgba(0, 0, 0, 0.78)',
    cellSocketBg: '#08130C',
    cellSocketBorder: '#11301D',
    cellSocketDot: 'rgba(0, 255, 102, 0.2)',
    cornerBoltOuter: '#00FF66',
    cornerBoltInner: '#050C08',
  },
  gate: {
    handleBg: '#0A1810',
    handleTop: '#10291B',
    handleLip: '#020603',
    handleBorder: '#00E676',
    gripRidge: '#00FF66',
    closedMetalBg: '#06100A',
    closedMetalLight: '#0C1E13',
    closedMetalBorder: '#144026',
    closedLatchColor: '#2E804E',
    queueBadgeBg: '#00FF66',
    queueBadgeText: '#030805',
    queueBadgeBorder: '#0A140E',
    chevronColor: '#76C995',
  },
  feedback: {
    ghostOpenStroke: '#00FF66',
    ghostOpenFill: 'rgba(0, 255, 102, 0.18)',
    ghostBlockedStroke: '#FF1744',
    ghostBlockedFill: 'rgba(255, 23, 68, 0.22)',
    bumpFlashColor: '#FF1744',
    winWaveCore: '#CCFFCC',
    winWaveGlow: 'rgba(0, 255, 102, 0.6)',
    deadlockBg: 'rgba(100, 10, 26, 0.88)',
    deadlockBorder: '#FF1744',
    deadlockText: '#FFDCE2',
  },
  mechanics: {
    pillarBg: '#0F1F16',
    pillarTop: '#183324',
    pillarBorder: '#00FF66',
    pillarBolt: '#030805',
    plateCollar: '#030805',
    plateBg: '#12291C',
    platePressedBg: '#09160F',
    plateBorder: '#00E676',
    plateIconColor: '#00FF66',
    circuitInactive: '#163B25',
    circuitActive: '#00FF66',
    ledIdle: '#FF1744',
    ledActive: '#00FF66',
    ledAlert: '#FF1744',
    targetMatchGlow: 'rgba(0, 255, 102, 0.6)',
    targetMismatchPulse: '#FF1744',
    railArrowColor: '#FFFFFF',
    railChannel: 'rgba(3, 8, 5, 0.5)',
    hintGateGlow: '#00FF66',
    hintArrowColor: '#CCFF00',
    starFilled: '#CCFF00',
    starFilledLip: '#7B9900',
    starEmpty: '#1A3D28',
    iceBg: 'rgba(0, 229, 255, 0.35)',
    iceBorder: '#00E5FF',
    iceBadgeBg: '#006064',
    hardBadgeBg: '#D500F9',
    hardBadgeText: '#FFFFFF',
    bossBadgeBg: '#FF1744',
    bossBadgeText: '#CCFF00',
    coinGold: '#CCFF00',
    lifeHeart: '#FF1744',
    holdSlotBg: '#08140D',
    holdSlotBorder: '#00FF66',
  },
  shell: {
    splashBg: '#030805',
    splashAccent: '#00FF66',
    heroGlow: 'rgba(0, 255, 102, 0.28)',
    cardBg: '#0A140E',
    cardTop: '#102117',
    cardLip: '#020603',
    cardBorder: '#1A5934',
    cardHover: '#132A1D',
    primaryCtaStart: '#00FF66',
    primaryCtaEnd: '#00C853',
    primaryCtaLip: '#006E2E',
    primaryCtaText: '#030805',
    secondaryCtaBg: '#0A140E',
    secondaryCtaTop: '#112419',
    secondaryCtaLip: '#020603',
    lockedCardBg: 'rgba(5, 12, 8, 0.78)',
    lockedBadgeBg: 'rgba(0, 255, 102, 0.16)',
    lockedBadgeText: '#00FF66',
    toggleOn: '#00FF66',
    toggleOff: '#1D3D2A',
    toggleThumb: '#E6FFEE',
    sliderTrack: '#163623',
    sliderFill: '#00FF66',
    sectionHeaderBg: '#08160E',
    sectionHeaderText: '#00FF66',
    activeLevelBorder: '#00FF66',
    studioMuted: '#4C9166',
  },
  metrics: {
    blockBevelDepthRatio: 0.115,
    blockCornerRadiusRatio: 0.16,
    blockInsetRatio: 0.055,
    frameBorderRadius: 18,
    minSideSafeMarginPx: 32,
  },
  blocks: {
    coral: { face: '#FF1744', faceGradientEnd: '#2B0910', topHighlight: 'rgba(255,23,68,0.55)', sideDepth: '#88001A', border: '#FF1744', glow: 'rgba(255,23,68,0.55)', innerRecess: 'rgba(255,23,68,0.2)', iconFill: '#FF1744' },
    cobalt: { face: '#00E5FF', faceGradientEnd: '#05262B', topHighlight: 'rgba(0,229,255,0.55)', sideDepth: '#006E7A', border: '#00E5FF', glow: 'rgba(0,229,255,0.52)', innerRecess: 'rgba(0,229,255,0.2)', iconFill: '#00E5FF' },
    emerald: { face: '#00E676', faceGradientEnd: '#072816', topHighlight: 'rgba(0,230,118,0.55)', sideDepth: '#00733B', border: '#00E676', glow: 'rgba(0,230,118,0.55)', innerRecess: 'rgba(0,230,118,0.2)', iconFill: '#00E676' },
    amber: { face: '#CCFF00', faceGradientEnd: '#232B05', topHighlight: 'rgba(204,255,0,0.55)', sideDepth: '#668000', border: '#CCFF00', glow: 'rgba(204,255,0,0.5)', innerRecess: 'rgba(204,255,0,0.2)', iconFill: '#CCFF00' },
    violet: { face: '#D500F9', faceGradientEnd: '#27072E', topHighlight: 'rgba(213,0,249,0.55)', sideDepth: '#700082', border: '#D500F9', glow: 'rgba(213,0,249,0.52)', innerRecess: 'rgba(213,0,249,0.2)', iconFill: '#D500F9' },
    cyan: { face: '#00E5FF', faceGradientEnd: '#06262C', topHighlight: 'rgba(0,229,255,0.55)', sideDepth: '#006E7A', border: '#00E5FF', glow: 'rgba(0,229,255,0.52)', innerRecess: 'rgba(0,229,255,0.2)', iconFill: '#00E5FF' },
    tangerine: { face: '#FF9100', faceGradientEnd: '#2B1903', topHighlight: 'rgba(255,145,0,0.55)', sideDepth: '#8C4E00', border: '#FF9100', glow: 'rgba(255,145,0,0.52)', innerRecess: 'rgba(255,145,0,0.2)', iconFill: '#FF9100' },
    rose: { face: '#FF1744', faceGradientEnd: '#2B0910', topHighlight: 'rgba(255,23,68,0.55)', sideDepth: '#88001A', border: '#FF1744', glow: 'rgba(255,23,68,0.52)', innerRecess: 'rgba(255,23,68,0.2)', iconFill: '#FF1744' },
    lime: { face: '#CCFF00', faceGradientEnd: '#232B05', topHighlight: 'rgba(204,255,0,0.55)', sideDepth: '#668000', border: '#CCFF00', glow: 'rgba(204,255,0,0.5)', innerRecess: 'rgba(204,255,0,0.2)', iconFill: '#CCFF00' },
  },
};

/* -------------------------------------------------------------------------- */
/* 6. CHRISTMAS NIGHT (Noel Gecesi — 150 Gems)                                */
/* -------------------------------------------------------------------------- */
export const CHRISTMAS_NIGHT_THEME: ThemeDefinition = {
  id: 'christmas-night',
  name: 'Noel Gecesi',
  isDark: true,
  surfaceStyle: 'christmas',
  background: {
    app: '#0D1F2D',
    appGradientEnd: '#16302B',
    radialGlow: 'rgba(234, 179, 8, 0.14)',
    grainDot: 'rgba(255, 255, 255, 0.045)',
  },
  surface: {
    topBar: 'rgba(20, 44, 38, 0.88)',
    panel: '#1D3E32',
    panelBorder: '#C9A227',
    button: '#224A3B',
    buttonLip: '#0D2119',
    buttonHover: '#2B5B49',
    buttonDisabled: 'rgba(29, 62, 50, 0.55)',
    modalBackdrop: 'rgba(6, 16, 22, 0.72)',
    modalCard: '#1D3E32',
    modalLip: '#0D2119',
    modalBorder: '#EAB308',
  },
  text: {
    primary: '#F8FAFC',
    secondary: '#CBD5E1',
    muted: '#94A3B8',
    accent: '#EAB308',
    danger: '#F87171',
    success: '#4ADE80',
    warning: '#FACC15',
  },
  board: {
    frameOuter: '#1D3E32',
    frameInner: '#153026',
    frameBevelLight: '#EAB308',
    frameBevelDark: '#0C1E17',
    frameBorder: '#EAB308',
    frameLip: '#0C1E17',
    frameShadow: 'rgba(0, 0, 0, 0.45)',
    cavityBg: '#EAF2F5',
    cavityShadow: 'rgba(13, 31, 45, 0.25)',
    cellSocketBg: '#DFEAEE',
    cellSocketBorder: '#C8D8DF',
    cellSocketDot: 'rgba(29, 62, 50, 0.22)',
    cornerBoltOuter: '#EAB308',
    cornerBoltInner: '#FEF08A',
  },
  gate: {
    handleBg: '#1D3E32',
    handleTop: '#265242',
    handleLip: '#0C1E17',
    handleBorder: '#EAB308',
    gripRidge: '#EAB308',
    closedMetalBg: '#122A21',
    closedMetalLight: '#1A3A2E',
    closedMetalBorder: '#2D5947',
    closedLatchColor: '#8B9D96',
    queueBadgeBg: '#DC2626',
    queueBadgeText: '#FFFFFF',
    queueBadgeBorder: '#FEF08A',
    chevronColor: '#FDE68A',
  },
  feedback: {
    ghostOpenStroke: '#16A34A',
    ghostOpenFill: 'rgba(22, 163, 74, 0.22)',
    ghostBlockedStroke: '#DC2626',
    ghostBlockedFill: 'rgba(220, 38, 38, 0.24)',
    bumpFlashColor: '#DC2626',
    winWaveCore: '#FEF08A',
    winWaveGlow: 'rgba(234, 179, 8, 0.55)',
    deadlockBg: 'rgba(153, 27, 27, 0.88)',
    deadlockBorder: '#FEF08A',
    deadlockText: '#FEF2F2',
  },
  mechanics: {
    pillarBg: '#334155',
    pillarTop: '#475569',
    pillarBorder: '#EAB308',
    pillarBolt: '#FEF08A',
    plateCollar: '#1D3E32',
    plateBg: '#FDE68A',
    platePressedBg: '#EAB308',
    plateBorder: '#B45309',
    plateIconColor: '#1D3E32',
    circuitInactive: '#BACDD6',
    circuitActive: '#DC2626',
    ledIdle: '#DC2626',
    ledActive: '#16A34A',
    ledAlert: '#DC2626',
    targetMatchGlow: 'rgba(234, 179, 8, 0.68)',
    targetMismatchPulse: '#DC2626',
    railArrowColor: '#FFFFFF',
    railChannel: 'rgba(13, 31, 45, 0.28)',
    hintGateGlow: '#EAB308',
    hintArrowColor: '#DC2626',
    starFilled: '#EAB308',
    starFilledLip: '#A16207',
    starEmpty: '#475569',
    iceBg: 'rgba(186, 230, 253, 0.62)',
    iceBorder: '#0284C7',
    iceBadgeBg: '#0369A1',
    hardBadgeBg: '#9333EA',
    hardBadgeText: '#FFFFFF',
    bossBadgeBg: '#DC2626',
    bossBadgeText: '#FEF08A',
    coinGold: '#EAB308',
    lifeHeart: '#DC2626',
    holdSlotBg: '#163329',
    holdSlotBorder: '#EAB308',
  },
  shell: {
    splashBg: '#0D1F2D',
    splashAccent: '#EAB308',
    heroGlow: 'rgba(234, 179, 8, 0.26)',
    cardBg: '#1D3E32',
    cardTop: '#265041',
    cardLip: '#0C1E17',
    cardBorder: '#C9A227',
    cardHover: '#2B5B4A',
    primaryCtaStart: '#EF4444',
    primaryCtaEnd: '#DC2626',
    primaryCtaLip: '#991B1B',
    primaryCtaText: '#FFFFFF',
    secondaryCtaBg: '#1D3E32',
    secondaryCtaTop: '#285444',
    secondaryCtaLip: '#0C1E17',
    lockedCardBg: 'rgba(13, 31, 45, 0.72)',
    lockedBadgeBg: 'rgba(234, 179, 8, 0.2)',
    lockedBadgeText: '#FDE68A',
    toggleOn: '#16A34A',
    toggleOff: '#335247',
    toggleThumb: '#FEFCE8',
    sliderTrack: '#2B5244',
    sliderFill: '#EAB308',
    sectionHeaderBg: '#163027',
    sectionHeaderText: '#FEF08A',
    activeLevelBorder: '#EAB308',
    studioMuted: '#A7C4BA',
  },
  metrics: {
    blockBevelDepthRatio: 0.115,
    blockCornerRadiusRatio: 0.2,
    blockInsetRatio: 0.055,
    frameBorderRadius: 22,
    minSideSafeMarginPx: 32,
  },
  blocks: {
    coral: { face: '#EF4444', faceGradientEnd: '#DC2626', topHighlight: 'rgba(255,255,255,0.48)', sideDepth: '#991B1B', border: '#FEF08A', glow: 'rgba(220,38,38,0.4)', innerRecess: 'rgba(120,16,16,0.16)', iconFill: '#DC2626' },
    cobalt: { face: '#38BDF8', faceGradientEnd: '#0284C7', topHighlight: 'rgba(255,255,255,0.48)', sideDepth: '#075985', border: 'rgba(255,255,255,0.62)', glow: 'rgba(2,132,199,0.38)', innerRecess: 'rgba(7,89,133,0.16)', iconFill: '#0284C7' },
    emerald: { face: '#22C55E', faceGradientEnd: '#16A34A', topHighlight: 'rgba(255,255,255,0.46)', sideDepth: '#166534', border: '#FEF08A', glow: 'rgba(22,163,74,0.38)', innerRecess: 'rgba(22,101,52,0.16)', iconFill: '#16A34A' },
    amber: { face: '#FACC15', faceGradientEnd: '#EAB308', topHighlight: 'rgba(255,255,255,0.52)', sideDepth: '#A16207', border: 'rgba(255,255,255,0.68)', glow: 'rgba(234,179,8,0.42)', innerRecess: 'rgba(113,63,18,0.16)', iconFill: '#CA8A04' },
    violet: { face: '#A855F7', faceGradientEnd: '#9333EA', topHighlight: 'rgba(255,255,255,0.48)', sideDepth: '#6B21A8', border: 'rgba(255,255,255,0.58)', glow: 'rgba(147,51,234,0.38)', innerRecess: 'rgba(88,28,135,0.16)', iconFill: '#9333EA' },
    cyan: { face: '#0EA5E9', faceGradientEnd: '#0284C7', topHighlight: 'rgba(255,255,255,0.48)', sideDepth: '#075985', border: 'rgba(255,255,255,0.6)', glow: 'rgba(2,132,199,0.38)', innerRecess: 'rgba(7,89,133,0.16)', iconFill: '#0284C7' },
    tangerine: { face: '#F97316', faceGradientEnd: '#EA580C', topHighlight: 'rgba(255,255,255,0.48)', sideDepth: '#9A3412', border: '#FEF08A', glow: 'rgba(234,88,12,0.38)', innerRecess: 'rgba(124,45,18,0.16)', iconFill: '#EA580C' },
    rose: { face: '#EC4899', faceGradientEnd: '#DB2777', topHighlight: 'rgba(255,255,255,0.48)', sideDepth: '#9D174D', border: 'rgba(255,255,255,0.6)', glow: 'rgba(219,39,119,0.38)', innerRecess: 'rgba(131,24,67,0.16)', iconFill: '#DB2777' },
    lime: { face: '#84CC16', faceGradientEnd: '#65A30D', topHighlight: 'rgba(255,255,255,0.48)', sideDepth: '#3F6212', border: 'rgba(255,255,255,0.6)', glow: 'rgba(101,163,13,0.36)', innerRecess: 'rgba(63,98,18,0.16)', iconFill: '#65A30D' },
  },
};

/* -------------------------------------------------------------------------- */
/* 7. SAKURA GARDEN (Sakura Bahçesi — 120 Gems)                               */
/* -------------------------------------------------------------------------- */
export const SAKURA_GARDEN_THEME: ThemeDefinition = {
  id: 'sakura-garden',
  name: 'Sakura Bahçesi',
  isDark: false,
  surfaceStyle: 'sakura',
  background: {
    app: '#FDF2F4',
    appGradientEnd: '#F7E3E8',
    radialGlow: 'rgba(255, 255, 255, 0.7)',
    grainDot: 'rgba(236, 72, 153, 0.045)',
  },
  surface: {
    topBar: 'rgba(255, 248, 249, 0.9)',
    panel: '#FFF8F9',
    panelBorder: '#EBC8D2',
    button: '#FFF8F9',
    buttonLip: '#DFB6C2',
    buttonHover: '#FFFFFF',
    buttonDisabled: 'rgba(243, 230, 232, 0.72)',
    modalBackdrop: 'rgba(58, 31, 43, 0.36)',
    modalCard: '#FFF8F9',
    modalLip: '#D9AEBB',
    modalBorder: '#FFFFFF',
  },
  text: {
    primary: '#3A1F2B',
    secondary: '#7C5365',
    muted: '#A68393',
    accent: '#EC4899',
    danger: '#E11D48',
    success: '#16A34A',
    warning: '#D97706',
  },
  board: {
    frameOuter: '#FFF8F9',
    frameInner: '#FCEEF1',
    frameBevelLight: '#FFFFFF',
    frameBevelDark: '#DFB6C2',
    frameBorder: '#EBC8D2',
    frameLip: '#D9AEBB',
    frameShadow: 'rgba(131, 56, 86, 0.14)',
    cavityBg: '#F3E6E8',
    cavityShadow: 'rgba(92, 42, 62, 0.12)',
    cellSocketBg: '#F7ECEE',
    cellSocketBorder: '#E6D3D8',
    cellSocketDot: 'rgba(124, 83, 101, 0.22)',
    cornerBoltOuter: '#DFB6C2',
    cornerBoltInner: '#FCEEF1',
  },
  gate: {
    handleBg: '#FFF8F9',
    handleTop: '#FFFFFF',
    handleLip: '#D9AEBB',
    handleBorder: '#F2CED8',
    gripRidge: '#DFB6C2',
    closedMetalBg: '#E6D3D8',
    closedMetalLight: '#F0E1E5',
    closedMetalBorder: '#D4B8C1',
    closedLatchColor: '#A68393',
    queueBadgeBg: '#EC4899',
    queueBadgeText: '#FFFFFF',
    queueBadgeBorder: '#FFF8F9',
    chevronColor: '#7C5365',
  },
  feedback: {
    ghostOpenStroke: '#22C55E',
    ghostOpenFill: 'rgba(34, 197, 94, 0.18)',
    ghostBlockedStroke: '#E11D48',
    ghostBlockedFill: 'rgba(225, 29, 72, 0.18)',
    bumpFlashColor: '#E11D48',
    winWaveCore: '#FFFFFF',
    winWaveGlow: 'rgba(236, 72, 153, 0.44)',
    deadlockBg: '#FFE4E6',
    deadlockBorder: '#E11D48',
    deadlockText: '#881337',
  },
  mechanics: {
    pillarBg: '#6B4E5C',
    pillarTop: '#856474',
    pillarBorder: '#4A313D',
    pillarBolt: '#FBCFE8',
    plateCollar: '#7C5365',
    plateBg: '#FCE7F3',
    platePressedBg: '#F9A8D4',
    plateBorder: '#EC4899',
    plateIconColor: '#3A1F2B',
    circuitInactive: '#DFC5CE',
    circuitActive: '#EC4899',
    ledIdle: '#E11D48',
    ledActive: '#22C55E',
    ledAlert: '#E11D48',
    targetMatchGlow: 'rgba(236, 72, 153, 0.5)',
    targetMismatchPulse: '#E11D48',
    railArrowColor: '#FFFFFF',
    railChannel: 'rgba(58, 31, 43, 0.22)',
    hintGateGlow: '#EC4899',
    hintArrowColor: '#EC4899',
    starFilled: '#F59E0B',
    starFilledLip: '#B45309',
    starEmpty: '#E6D3D8',
    iceBg: 'rgba(186, 230, 253, 0.62)',
    iceBorder: '#38BDF8',
    iceBadgeBg: '#0369A1',
    hardBadgeBg: '#9333EA',
    hardBadgeText: '#FFFFFF',
    bossBadgeBg: '#E11D48',
    bossBadgeText: '#FEF08A',
    coinGold: '#F59E0B',
    lifeHeart: '#EC4899',
    holdSlotBg: '#FCEEF1',
    holdSlotBorder: '#EC4899',
  },
  shell: {
    splashBg: '#FDF2F4',
    splashAccent: '#EC4899',
    heroGlow: 'rgba(236, 72, 153, 0.22)',
    cardBg: '#FFF8F9',
    cardTop: '#FFFFFF',
    cardLip: '#DFB6C2',
    cardBorder: '#F2D2DC',
    cardHover: '#FFFDFE',
    primaryCtaStart: '#F472B6',
    primaryCtaEnd: '#EC4899',
    primaryCtaLip: '#BE185D',
    primaryCtaText: '#FFFFFF',
    secondaryCtaBg: '#FFF8F9',
    secondaryCtaTop: '#FFFFFF',
    secondaryCtaLip: '#DFB6C2',
    lockedCardBg: 'rgba(243, 230, 232, 0.78)',
    lockedBadgeBg: 'rgba(236, 72, 153, 0.14)',
    lockedBadgeText: '#BE185D',
    toggleOn: '#22C55E',
    toggleOff: '#DFC5CE',
    toggleThumb: '#FFFFFF',
    sliderTrack: '#EBC8D2',
    sliderFill: '#EC4899',
    sectionHeaderBg: '#F6E4E9',
    sectionHeaderText: '#3A1F2B',
    activeLevelBorder: '#EC4899',
    studioMuted: '#997082',
  },
  metrics: {
    blockBevelDepthRatio: 0.115,
    blockCornerRadiusRatio: 0.22,
    blockInsetRatio: 0.055,
    frameBorderRadius: 24,
    minSideSafeMarginPx: 32,
  },
  blocks: {
    coral: { face: '#FB7185', faceGradientEnd: '#F43F5E', topHighlight: 'rgba(255,255,255,0.5)', sideDepth: '#BE123C', border: 'rgba(255,255,255,0.65)', glow: 'rgba(244,63,94,0.34)', innerRecess: 'rgba(159,18,57,0.12)', iconFill: '#F43F5E' },
    cobalt: { face: '#7DD3FC', faceGradientEnd: '#38BDF8', topHighlight: 'rgba(255,255,255,0.5)', sideDepth: '#0284C7', border: 'rgba(255,255,255,0.65)', glow: 'rgba(56,189,248,0.34)', innerRecess: 'rgba(3,105,161,0.12)', iconFill: '#38BDF8' },
    emerald: { face: '#4ADE80', faceGradientEnd: '#22C55E', topHighlight: 'rgba(255,255,255,0.5)', sideDepth: '#15803D', border: 'rgba(255,255,255,0.65)', glow: 'rgba(34,197,94,0.32)', innerRecess: 'rgba(22,101,52,0.12)', iconFill: '#22C55E' },
    amber: { face: '#FCD34D', faceGradientEnd: '#F59E0B', topHighlight: 'rgba(255,255,255,0.55)', sideDepth: '#B45309', border: 'rgba(255,255,255,0.68)', glow: 'rgba(245,158,11,0.36)', innerRecess: 'rgba(146,64,14,0.12)', iconFill: '#F59E0B' },
    violet: { face: '#C084FC', faceGradientEnd: '#A855F7', topHighlight: 'rgba(255,255,255,0.5)', sideDepth: '#7E22CE', border: 'rgba(255,255,255,0.65)', glow: 'rgba(168,85,247,0.34)', innerRecess: 'rgba(107,33,168,0.12)', iconFill: '#A855F7' },
    cyan: { face: '#F472B6', faceGradientEnd: '#EC4899', topHighlight: 'rgba(255,255,255,0.5)', sideDepth: '#BE185D', border: 'rgba(255,255,255,0.65)', glow: 'rgba(236,72,153,0.34)', innerRecess: 'rgba(157,23,77,0.12)', iconFill: '#EC4899' },
    tangerine: { face: '#FB923C', faceGradientEnd: '#F97316', topHighlight: 'rgba(255,255,255,0.5)', sideDepth: '#C2410C', border: 'rgba(255,255,255,0.65)', glow: 'rgba(249,115,22,0.34)', innerRecess: 'rgba(154,52,18,0.12)', iconFill: '#F97316' },
    rose: { face: '#F472B6', faceGradientEnd: '#EC4899', topHighlight: 'rgba(255,255,255,0.5)', sideDepth: '#BE185D', border: 'rgba(255,255,255,0.65)', glow: 'rgba(236,72,153,0.34)', innerRecess: 'rgba(157,23,77,0.12)', iconFill: '#EC4899' },
    lime: { face: '#86EFAC', faceGradientEnd: '#22C55E', topHighlight: 'rgba(255,255,255,0.5)', sideDepth: '#15803D', border: 'rgba(255,255,255,0.65)', glow: 'rgba(34,197,94,0.32)', innerRecess: 'rgba(22,101,52,0.12)', iconFill: '#22C55E' },
  },
};

/* -------------------------------------------------------------------------- */
/* 8. CYBER NEON (Siber Neon — 180 Gems)                                      */
/* -------------------------------------------------------------------------- */
export const CYBER_NEON_THEME: ThemeDefinition = {
  id: 'cyber-neon',
  name: 'Siber Neon',
  isDark: true,
  surfaceStyle: 'cyber',
  background: {
    app: '#0E081F',
    appGradientEnd: '#1C1038',
    radialGlow: 'rgba(255, 46, 147, 0.16)',
    grainDot: 'rgba(0, 240, 255, 0.04)',
  },
  surface: {
    topBar: 'rgba(26, 19, 51, 0.88)',
    panel: '#1A1333',
    panelBorder: '#9D4EDD',
    button: '#221842',
    buttonLip: '#090414',
    buttonHover: '#2C2054',
    buttonDisabled: 'rgba(26, 19, 51, 0.55)',
    modalBackdrop: 'rgba(6, 2, 16, 0.78)',
    modalCard: '#1A1333',
    modalLip: '#090414',
    modalBorder: '#00F0FF',
  },
  text: {
    primary: '#FAF5FF',
    secondary: '#C4B5FD',
    muted: '#8B74B8',
    accent: '#FF2E93',
    danger: '#FF2E93',
    success: '#39FF14',
    warning: '#FFE600',
  },
  board: {
    frameOuter: '#1A1333',
    frameInner: '#130D26',
    frameBevelLight: '#00F0FF',
    frameBevelDark: '#070312',
    frameBorder: '#FF2E93',
    frameLip: '#070312',
    frameShadow: 'rgba(255, 46, 147, 0.28)',
    cavityBg: '#0F0A20',
    cavityShadow: 'rgba(0, 0, 0, 0.72)',
    cellSocketBg: '#140D2A',
    cellSocketBorder: '#2C1E52',
    cellSocketDot: 'rgba(0, 240, 255, 0.22)',
    cornerBoltOuter: '#00F0FF',
    cornerBoltInner: '#FF2E93',
  },
  gate: {
    handleBg: '#1F163D',
    handleTop: '#2B1F54',
    handleLip: '#070312',
    handleBorder: '#00F0FF',
    gripRidge: '#FF2E93',
    closedMetalBg: '#120C26',
    closedMetalLight: '#1B1238',
    closedMetalBorder: '#352563',
    closedLatchColor: '#7C5BB8',
    queueBadgeBg: '#FF2E93',
    queueBadgeText: '#FFFFFF',
    queueBadgeBorder: '#00F0FF',
    chevronColor: '#00F0FF',
  },
  feedback: {
    ghostOpenStroke: '#39FF14',
    ghostOpenFill: 'rgba(57, 255, 20, 0.18)',
    ghostBlockedStroke: '#FF2E93',
    ghostBlockedFill: 'rgba(255, 46, 147, 0.24)',
    bumpFlashColor: '#FF2E93',
    winWaveCore: '#FFFFFF',
    winWaveGlow: 'rgba(0, 240, 255, 0.6)',
    deadlockBg: 'rgba(131, 14, 70, 0.88)',
    deadlockBorder: '#FF2E93',
    deadlockText: '#FCE7F3',
  },
  mechanics: {
    pillarBg: '#271A4A',
    pillarTop: '#3A286E',
    pillarBorder: '#00F0FF',
    pillarBolt: '#FF2E93',
    plateCollar: '#0E081F',
    plateBg: '#321E61',
    platePressedBg: '#1D123A',
    plateBorder: '#FF2E93',
    plateIconColor: '#00F0FF',
    circuitInactive: '#3A2569',
    circuitActive: '#00F0FF',
    ledIdle: '#FF2E93',
    ledActive: '#39FF14',
    ledAlert: '#FF2E93',
    targetMatchGlow: 'rgba(0, 240, 255, 0.65)',
    targetMismatchPulse: '#FF2E93',
    railArrowColor: '#FFFFFF',
    railChannel: 'rgba(14, 8, 31, 0.45)',
    hintGateGlow: '#00F0FF',
    hintArrowColor: '#FFE600',
    starFilled: '#FFE600',
    starFilledLip: '#B45309',
    starEmpty: '#34245C',
    iceBg: 'rgba(0, 240, 255, 0.4)',
    iceBorder: '#00F0FF',
    iceBadgeBg: '#0E7490',
    hardBadgeBg: '#9D4EDD',
    hardBadgeText: '#FFFFFF',
    bossBadgeBg: '#FF2E93',
    bossBadgeText: '#FFE600',
    coinGold: '#FFE600',
    lifeHeart: '#FF2E93',
    holdSlotBg: '#160E2E',
    holdSlotBorder: '#00F0FF',
  },
  shell: {
    splashBg: '#0E081F',
    splashAccent: '#FF2E93',
    heroGlow: 'rgba(255, 46, 147, 0.32)',
    cardBg: '#1A1333',
    cardTop: '#241B47',
    cardLip: '#080414',
    cardBorder: '#5B3999',
    cardHover: '#2B2054',
    primaryCtaStart: '#FF4DA6',
    primaryCtaEnd: '#FF2E93',
    primaryCtaLip: '#9E1155',
    primaryCtaText: '#FFFFFF',
    secondaryCtaBg: '#1A1333',
    secondaryCtaTop: '#261C4A',
    secondaryCtaLip: '#080414',
    lockedCardBg: 'rgba(15, 10, 32, 0.78)',
    lockedBadgeBg: 'rgba(0, 240, 255, 0.16)',
    lockedBadgeText: '#00F0FF',
    toggleOn: '#39FF14',
    toggleOff: '#34245C',
    toggleThumb: '#FAF5FF',
    sliderTrack: '#2D1F52',
    sliderFill: '#FF2E93',
    sectionHeaderBg: '#160F2B',
    sectionHeaderText: '#00F0FF',
    activeLevelBorder: '#00F0FF',
    studioMuted: '#9B82C4',
  },
  metrics: {
    blockBevelDepthRatio: 0.115,
    blockCornerRadiusRatio: 0.18,
    blockInsetRatio: 0.055,
    frameBorderRadius: 20,
    minSideSafeMarginPx: 32,
  },
  blocks: {
    coral: { face: '#FF4DA6', faceGradientEnd: '#FF2E93', topHighlight: 'rgba(255,255,255,0.45)', sideDepth: '#9E1155', border: '#00F0FF', glow: 'rgba(255,46,147,0.52)', innerRecess: 'rgba(80,10,45,0.2)', iconFill: '#FF2E93' },
    cobalt: { face: '#38F4FF', faceGradientEnd: '#00F0FF', topHighlight: 'rgba(255,255,255,0.5)', sideDepth: '#007B85', border: '#FFFFFF', glow: 'rgba(0,240,255,0.54)', innerRecess: 'rgba(0,70,80,0.2)', iconFill: '#00F0FF' },
    emerald: { face: '#6EFF52', faceGradientEnd: '#39FF14', topHighlight: 'rgba(255,255,255,0.5)', sideDepth: '#198A04', border: '#FFFFFF', glow: 'rgba(57,255,20,0.5)', innerRecess: 'rgba(18,80,6,0.2)', iconFill: '#39FF14' },
    amber: { face: '#FFF04D', faceGradientEnd: '#FFE600', topHighlight: 'rgba(255,255,255,0.54)', sideDepth: '#9E8C00', border: '#FFFFFF', glow: 'rgba(255,230,0,0.5)', innerRecess: 'rgba(100,86,0,0.2)', iconFill: '#FFE600' },
    violet: { face: '#B574EE', faceGradientEnd: '#9D4EDD', topHighlight: 'rgba(255,255,255,0.46)', sideDepth: '#5A189A', border: '#FF2E93', glow: 'rgba(157,78,221,0.52)', innerRecess: 'rgba(48,14,90,0.2)', iconFill: '#9D4EDD' },
    cyan: { face: '#38F4FF', faceGradientEnd: '#00F0FF', topHighlight: 'rgba(255,255,255,0.5)', sideDepth: '#007B85', border: '#FFFFFF', glow: 'rgba(0,240,255,0.54)', innerRecess: 'rgba(0,70,80,0.2)', iconFill: '#00F0FF' },
    tangerine: { face: '#FF8C33', faceGradientEnd: '#FF6D00', topHighlight: 'rgba(255,255,255,0.48)', sideDepth: '#9E4300', border: '#FFE600', glow: 'rgba(255,109,0,0.5)', innerRecess: 'rgba(92,38,0,0.2)', iconFill: '#FF6D00' },
    rose: { face: '#FF4DA6', faceGradientEnd: '#FF2E93', topHighlight: 'rgba(255,255,255,0.45)', sideDepth: '#9E1155', border: '#00F0FF', glow: 'rgba(255,46,147,0.52)', innerRecess: 'rgba(80,10,45,0.2)', iconFill: '#FF2E93' },
    lime: { face: '#6EFF52', faceGradientEnd: '#39FF14', topHighlight: 'rgba(255,255,255,0.5)', sideDepth: '#198A04', border: '#FFFFFF', glow: 'rgba(57,255,20,0.5)', innerRecess: 'rgba(18,80,6,0.2)', iconFill: '#39FF14' },
  },
};

export const THEME_REGISTRY: Record<ThemeId, ThemeDefinition> = {
  'tactile-acrylic': TACTILE_ACRYLIC_THEME,
  'night-prism': NIGHT_PRISM_THEME,
  'artisan-wood': ARTISAN_WOOD_THEME,
  'obsidian-vault': OBSIDIAN_VAULT_THEME,
  'matrix-code': MATRIX_CODE_THEME,
  'christmas-night': CHRISTMAS_NIGHT_THEME,
  'sakura-garden': SAKURA_GARDEN_THEME,
  'cyber-neon': CYBER_NEON_THEME,
};

export const THEME_CATALOG: ReadonlyArray<ThemeCatalogEntry> = [
  {
    id: 'tactile-acrylic',
    name: 'Taktil Akrilik',
    priceCoins: 0,
    currency: 'coins',
    description: 'Sıcak mat taş & cilalı akrilik',
    swatches: ['#E7E4DC', '#F4F2EC', '#F05D23', '#2D7FF9'],
  },
  {
    id: 'night-prism',
    name: 'Gece Prizması',
    priceCoins: 400,
    currency: 'coins',
    description: 'Gece camı & parlak siyan LED',
    swatches: ['#0B101D', '#1B2438', '#06B6D4', '#FF5A6E'],
  },
  {
    id: 'artisan-wood',
    name: 'Zanaatkâr Kutusu',
    priceCoins: 600,
    currency: 'coins',
    description: 'Ceviz ahşap & fırçalanmış pirinç',
    swatches: ['#5C3D28', '#EFE6D5', '#D4A73F', '#C85A32'],
  },
  {
    id: 'obsidian-vault',
    name: 'Obsidyen Kasa',
    priceCoins: 800,
    currency: 'coins',
    description: 'Antrasit titanyum & lazer şerit',
    swatches: ['#111317', '#232730', '#FF6B2B', '#38BDF8'],
  },
  {
    id: 'sakura-garden',
    name: 'Sakura Bahçesi',
    priceCoins: 120,
    currency: 'gems',
    isLive: true,
    description: 'Süzülen kiraz çiçeği yaprakları',
    swatches: ['#FDF2F4', '#FFF8F9', '#EC4899', '#22C55E'],
  },
  {
    id: 'christmas-night',
    name: 'Noel Gecesi',
    priceCoins: 150,
    currency: 'gems',
    isLive: true,
    description: 'Yavaş kar yağışı & altın varak',
    swatches: ['#0D1F2D', '#1D3E32', '#EAB308', '#DC2626'],
  },
  {
    id: 'cyber-neon',
    name: 'Siber Neon',
    priceCoins: 180,
    currency: 'gems',
    isLive: true,
    description: 'Akan synthwave perspektif ızgarası',
    swatches: ['#0E081F', '#1A1333', '#FF2E93', '#00F0FF'],
  },
  {
    id: 'matrix-code',
    name: 'Matrix',
    priceCoins: 220,
    currency: 'gems',
    isLive: true,
    description: 'Canlı dijital yeşil kod yağmuru',
    swatches: ['#030805', '#0A140E', '#00FF66', '#00E5FF'],
  },
];

export const ACTIVE_THEME_ID: ThemeId = 'tactile-acrylic';

export function getActiveTheme(themeId: ThemeId = ACTIVE_THEME_ID): ThemeDefinition {
  return THEME_REGISTRY[themeId] ?? TACTILE_ACRYLIC_THEME;
}

export const DEFAULT_THEME: ThemeDefinition = TACTILE_ACRYLIC_THEME;
