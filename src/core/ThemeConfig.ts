export {
  BLOCK_COLOR_ORDER,
  type ThemeId,
  type ThemeSurfaceStyle,
  type ThemeCatalogEntry,
  type BlockColorTokens,
  type ThemeDefinition,
} from './themes/types';

export {
  TACTILE_ACRYLIC_THEME,
  NIGHT_PRISM_THEME,
  ARTISAN_WOOD_THEME,
  OBSIDIAN_VAULT_THEME,
} from './themes/standardThemes';

export {
  MATRIX_CODE_THEME,
  CHRISTMAS_NIGHT_THEME,
  SAKURA_GARDEN_THEME,
  CYBER_NEON_THEME,
} from './themes/liveThemes';

export {
  DEEP_OCEAN_THEME,
  BAMBOO_ZEN_THEME,
} from './themes/natureLiveThemes';

export {
  COSMIC_NEBULA_THEME,
  GOLDEN_MIRAGE_THEME,
} from './themes/celestialLiveThemes';

export {
  OBSIDIAN_GOLD_THEME,
  AURORA_BOREALIS_THEME,
} from './themes/luxuryThemes';

export {
  GLACIER_CRYSTAL_THEME,
  SAHARA_SUNSET_THEME,
} from './themes/elementalThemes';

export {
  ABYSSAL_CORAL_THEME,
  MINIMAL_STUDIO_THEME,
} from './themes/atelierThemes';

import type { ThemeCatalogEntry, ThemeDefinition, ThemeId } from './themes/types';
import {
  ARTISAN_WOOD_THEME,
  NIGHT_PRISM_THEME,
  OBSIDIAN_VAULT_THEME,
  TACTILE_ACRYLIC_THEME,
} from './themes/standardThemes';
import {
  CHRISTMAS_NIGHT_THEME,
  CYBER_NEON_THEME,
  MATRIX_CODE_THEME,
  SAKURA_GARDEN_THEME,
} from './themes/liveThemes';
import {
  BAMBOO_ZEN_THEME,
  DEEP_OCEAN_THEME,
} from './themes/natureLiveThemes';
import {
  COSMIC_NEBULA_THEME,
  GOLDEN_MIRAGE_THEME,
} from './themes/celestialLiveThemes';
import {
  AURORA_BOREALIS_THEME,
  OBSIDIAN_GOLD_THEME,
} from './themes/luxuryThemes';
import {
  GLACIER_CRYSTAL_THEME,
  SAHARA_SUNSET_THEME,
} from './themes/elementalThemes';
import {
  ABYSSAL_CORAL_THEME,
  MINIMAL_STUDIO_THEME,
} from './themes/atelierThemes';

export const THEME_REGISTRY: Record<ThemeId, ThemeDefinition> = {
  'tactile-acrylic': TACTILE_ACRYLIC_THEME,
  'night-prism': NIGHT_PRISM_THEME,
  'artisan-wood': ARTISAN_WOOD_THEME,
  'obsidian-vault': OBSIDIAN_VAULT_THEME,
  'matrix-code': MATRIX_CODE_THEME,
  'christmas-night': CHRISTMAS_NIGHT_THEME,
  'sakura-garden': SAKURA_GARDEN_THEME,
  'cyber-neon': CYBER_NEON_THEME,
  'deep-ocean': DEEP_OCEAN_THEME,
  'cosmic-nebula': COSMIC_NEBULA_THEME,
  'golden-mirage': GOLDEN_MIRAGE_THEME,
  'bamboo-zen': BAMBOO_ZEN_THEME,
  'obsidian-gold': OBSIDIAN_GOLD_THEME,
  'aurora-borealis': AURORA_BOREALIS_THEME,
  'glacier-crystal': GLACIER_CRYSTAL_THEME,
  'sahara-sunset': SAHARA_SUNSET_THEME,
  'abyssal-coral': ABYSSAL_CORAL_THEME,
  'minimal-studio': MINIMAL_STUDIO_THEME,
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
  {
    id: 'bamboo-zen',
    name: 'Bambu Zen',
    priceCoins: 130,
    currency: 'gems',
    isLive: true,
    description: 'Salınan bambu yaprakları & yeşim',
    swatches: ['#EAF3EC', '#3F624D', '#22C55E', '#EAB308'],
  },
  {
    id: 'deep-ocean',
    name: 'Okyanus Derinliği',
    priceCoins: 140,
    currency: 'gems',
    isLive: true,
    description: 'Işıltılı su kabarcıkları & derin deniz',
    swatches: ['#04131E', '#0B2B3F', '#00E5FF', '#2DD4BF'],
  },
  {
    id: 'golden-mirage',
    name: 'Altın Çöl',
    priceCoins: 160,
    currency: 'gems',
    isLive: true,
    description: 'Altın kum taneleri & güneş serabı',
    swatches: ['#FBF3E4', '#E6C280', '#D97706', '#0D9488'],
  },
  {
    id: 'cosmic-nebula',
    name: 'Kozmik Bulutsu',
    priceCoins: 190,
    currency: 'gems',
    isLive: true,
    description: 'Parlayan yıldızlar & mor bulutsu',
    swatches: ['#0A0618', '#1F1142', '#A855F7', '#F472B6'],
  },
  {
    id: 'obsidian-gold',
    name: 'Obsidyen Altın',
    priceCoins: 175,
    currency: 'gems',
    isLive: true,
    description: 'Mat obsidyen & şampanya altını',
    swatches: ['#0C0B0A', '#241F18', '#E2BA63', '#F5C451'],
  },
  {
    id: 'aurora-borealis',
    name: 'Kuzey Işıkları',
    priceCoins: 185,
    currency: 'gems',
    isLive: true,
    description: 'Arktik lacivert & aurora dalgası',
    swatches: ['#061121', '#122947', '#34D399', '#A78BFA'],
  },
  {
    id: 'glacier-crystal',
    name: 'Buzul Kristal',
    priceCoins: 135,
    currency: 'gems',
    isLive: true,
    description: 'Ferah buzul & keskin kristal',
    swatches: ['#EBF5FC', '#FFFFFF', '#0284C7', '#06B6D4'],
  },
  {
    id: 'sahara-sunset',
    name: 'Sahra Gün Batımı',
    priceCoins: 145,
    currency: 'gems',
    isLive: true,
    description: 'Sıcak terakota & kehribar akşam',
    swatches: ['#241411', '#4A281D', '#FB923C', '#FBBF24'],
  },
  {
    id: 'abyssal-coral',
    name: 'Derin Mercan',
    priceCoins: 155,
    currency: 'gems',
    isLive: true,
    description: 'Biyolüminesan turkuaz & mercan',
    swatches: ['#041A21', '#0D3844', '#2DD4BF', '#FF7A6B'],
  },
  {
    id: 'minimal-studio',
    name: 'Minimal Stüdyo',
    priceCoins: 700,
    currency: 'coins',
    description: 'Sıcak fildişi & Bauhaus netliği',
    swatches: ['#F7F5F0', '#18181B', '#E03A26', '#1E56C5'],
  },
];

export const ACTIVE_THEME_ID: ThemeId = 'tactile-acrylic';

export function getActiveTheme(themeId: ThemeId = ACTIVE_THEME_ID): ThemeDefinition {
  return THEME_REGISTRY[themeId] ?? TACTILE_ACRYLIC_THEME;
}

export const DEFAULT_THEME: ThemeDefinition = TACTILE_ACRYLIC_THEME;
