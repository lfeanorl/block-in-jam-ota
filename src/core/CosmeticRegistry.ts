export type BlockSkinId =
  | 'classic-acrylic'
  | 'retro-pixel'
  | 'sugar-jelly'
  | 'liquid-chrome'
  | 'cut-crystal';

export type ClearEffectId =
  | 'standard-wave'
  | 'snow-burst'
  | 'neon-spark'
  | 'digital-glitch'
  | 'gold-confetti';

export type ProfileFrameId =
  | 'default-frame'
  | 'bronze-steel'
  | 'ice-crystal'
  | 'neon-flame'
  | 'matrix-ring'
  | 'golden-crown';

export type CosmeticCurrency = 'coins' | 'gems';

export interface BlockSkinSpec {
  readonly id: BlockSkinId;
  readonly name: string;
  readonly description: string;
  readonly price: number;
  readonly currency: CosmeticCurrency;
}

export interface ClearEffectSpec {
  readonly id: ClearEffectId;
  readonly name: string;
  readonly description: string;
  readonly price: number;
  readonly currency: CosmeticCurrency;
  readonly icon: string;
  readonly colors: readonly [string, string, string];
  readonly bandGradient: string;
}

export interface ProfileFrameSpec {
  readonly id: ProfileFrameId;
  readonly name: string;
  readonly description: string;
  readonly price: number;
  readonly currency: CosmeticCurrency;
  readonly border: string;
  readonly shadow: string;
  readonly badge?: string;
  readonly animatedClass?: string;
}

export const BLOCK_SKIN_CATALOG: ReadonlyArray<BlockSkinSpec> = [
  {
    id: 'classic-acrylic',
    name: 'Klasik Akrilik',
    description: 'Cilalı 2.5D reçine yüzey',
    price: 0,
    currency: 'coins',
  },
  {
    id: 'retro-pixel',
    name: 'Retro Piksel',
    description: 'Keskin 8-bit köşe & piksel parlama',
    price: 500,
    currency: 'coins',
  },
  {
    id: 'sugar-jelly',
    name: 'Şeker Jöle',
    description: 'Dolgun yuvarlak jel & iç kabarcık',
    price: 65,
    currency: 'gems',
  },
  {
    id: 'liquid-chrome',
    name: 'Sıvı Krom',
    description: 'Ayna metalik yansıma bandı',
    price: 90,
    currency: 'gems',
  },
  {
    id: 'cut-crystal',
    name: 'Kesme Kristal',
    description: 'Geometrik elmas faset kırılması',
    price: 110,
    currency: 'gems',
  },
];

export const CLEAR_EFFECT_CATALOG: ReadonlyArray<ClearEffectSpec> = [
  {
    id: 'standard-wave',
    name: 'Standart Dalga',
    description: 'Temiz ışık şok dalgası',
    price: 0,
    currency: 'coins',
    icon: '✨',
    colors: ['#FFFFFF', '#F5A623', '#18B26B'],
    bandGradient: 'linear-gradient(90deg, #F05D23, #FFFFFF, #F05D23)',
  },
  {
    id: 'snow-burst',
    name: 'Kar Patlaması',
    description: 'Parlayan buz ve kar kristalleri',
    price: 55,
    currency: 'gems',
    icon: '❄',
    colors: ['#FFFFFF', '#BAE6FD', '#38BDF8'],
    bandGradient: 'linear-gradient(90deg, #0284C7, #E0F2FE, #0284C7)',
  },
  {
    id: 'neon-spark',
    name: 'Neon Kıvılcım',
    description: 'Elektrikli kıvılcım & şok halkası',
    price: 70,
    currency: 'gems',
    icon: '⚡',
    colors: ['#00F0FF', '#FF2E93', '#FFE600'],
    bandGradient: 'linear-gradient(90deg, #FF2E93, #00F0FF, #FFE600)',
  },
  {
    id: 'digital-glitch',
    name: 'Dijital Glitch',
    description: 'Matrix veri pikselleri & siyan şok',
    price: 85,
    currency: 'gems',
    icon: '▓',
    colors: ['#00FF66', '#00E5FF', '#CCFF00'],
    bandGradient: 'linear-gradient(90deg, #00FF66, #050C08, #00E5FF, #00FF66)',
  },
  {
    id: 'gold-confetti',
    name: 'Altın Konfeti',
    description: 'Dönen altın ve renkli şeritler',
    price: 95,
    currency: 'gems',
    icon: '🎉',
    colors: ['#FBBF24', '#F05348', '#2D7FF9'],
    bandGradient: 'linear-gradient(90deg, #EAB308, #FEF08A, #F05348, #EAB308)',
  },
];

export const PROFILE_FRAME_CATALOG: ReadonlyArray<ProfileFrameSpec> = [
  {
    id: 'default-frame',
    name: 'Standart',
    description: 'Sade mat kasa halkası',
    price: 0,
    currency: 'coins',
    border: '2px solid #94A3B8',
    shadow: 'none',
  },
  {
    id: 'bronze-steel',
    name: 'Bronz Çelik',
    description: 'Sıcak metalik bronz çerçeve',
    price: 350,
    currency: 'coins',
    border: '2.5px solid #CD7F32',
    shadow: '0 0 8px rgba(205, 127, 50, 0.45)',
  },
  {
    id: 'ice-crystal',
    name: 'Buz Kristali',
    description: 'Buz mavisi parıltılı halka',
    price: 45,
    currency: 'gems',
    border: '2.5px solid #38BDF8',
    shadow: '0 0 12px rgba(56, 189, 248, 0.65)',
  },
  {
    id: 'neon-flame',
    name: 'Neon Ateş',
    description: 'Animasyonlu turuncu/magenta ateş',
    price: 70,
    currency: 'gems',
    border: '2.5px solid #FF2E93',
    shadow: '0 0 14px rgba(255, 46, 147, 0.72)',
    animatedClass: 'frame-glow-neon',
  },
  {
    id: 'matrix-ring',
    name: 'Matrix Kod',
    description: 'Animasyonlu neon yeşil dijital halka',
    price: 85,
    currency: 'gems',
    border: '2.5px solid #00FF66',
    shadow: '0 0 14px rgba(0, 255, 102, 0.7)',
    animatedClass: 'frame-glow-matrix',
  },
  {
    id: 'golden-crown',
    name: 'Altın Taç',
    description: 'Parlak altın çerçeve & mini taç',
    price: 100,
    currency: 'gems',
    border: '2.5px solid #FBBF24',
    shadow: '0 0 14px rgba(251, 191, 36, 0.75)',
    badge: '👑',
    animatedClass: 'frame-glow-gold',
  },
];

export function getBlockSkinSpec(id: BlockSkinId): BlockSkinSpec {
  return BLOCK_SKIN_CATALOG.find((s) => s.id === id) ?? BLOCK_SKIN_CATALOG[0];
}

export function getClearEffectSpec(id: ClearEffectId): ClearEffectSpec {
  return CLEAR_EFFECT_CATALOG.find((e) => e.id === id) ?? CLEAR_EFFECT_CATALOG[0];
}

export function getProfileFrameMeta(id: ProfileFrameId): ProfileFrameSpec {
  return PROFILE_FRAME_CATALOG.find((f) => f.id === id) ?? PROFILE_FRAME_CATALOG[0];
}
