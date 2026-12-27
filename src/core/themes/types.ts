import type { BlockColorKey } from '../types';

export type ThemeId =
  | 'tactile-acrylic'
  | 'night-prism'
  | 'artisan-wood'
  | 'obsidian-vault'
  | 'matrix-code'
  | 'christmas-night'
  | 'sakura-garden'
  | 'cyber-neon'
  | 'deep-ocean'
  | 'cosmic-nebula'
  | 'golden-mirage'
  | 'bamboo-zen'
  | 'obsidian-gold'
  | 'aurora-borealis'
  | 'glacier-crystal'
  | 'sahara-sunset'
  | 'abyssal-coral'
  | 'minimal-studio';

export type ThemeSurfaceStyle =
  | 'stone'
  | 'prism'
  | 'wood'
  | 'obsidian'
  | 'matrix'
  | 'christmas'
  | 'sakura'
  | 'cyber'
  | 'ocean'
  | 'nebula'
  | 'mirage'
  | 'bamboo'
  | 'obsidian-gold'
  | 'aurora'
  | 'glacier'
  | 'sahara'
  | 'abyssal-coral'
  | 'studio';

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
