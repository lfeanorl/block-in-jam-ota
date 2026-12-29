import { TR } from '../src/i18n/locales/tr';
import { EN } from '../src/i18n/locales/en';
import { DE } from '../src/i18n/locales/de';
import { ES } from '../src/i18n/locales/es';
import { FR } from '../src/i18n/locales/fr';
import { PT } from '../src/i18n/locales/pt';
import {
  COIN_SHOP_ITEMS,
  DAILY_LOGIN_REWARDS,
  SHOP_AD_TRACK_STEPS,
  SPIN_WHEEL_SLICES,
} from '../src/core/EconomyStore';
import { COUNTRY_LIST, DEFAULT_NICKNAME_KEY } from '../src/core/LeaderboardService';

const LOCALES: Record<string, Record<string, string>> = {
  tr: TR,
  en: EN,
  de: DE,
  es: ES,
  fr: FR,
  pt: PT,
};

function extractPlaceholders(value: string): string[] {
  return Array.from(value.matchAll(/\{([a-zA-Z0-9_]+)\}/g), (m) => m[1]).sort();
}

const errors: string[] = [];
const baseKeys = Object.keys(TR);
const baseSet = new Set(baseKeys);

console.log('=== BLOCK IN JAM i18n Verification ===\n');

// 1. Key parity & non-empty values across all 6 locales
for (const [lang, dict] of Object.entries(LOCALES)) {
  const keys = Object.keys(dict);
  const keySet = new Set(keys);
  const missing = baseKeys.filter((k) => !keySet.has(k));
  const extra = keys.filter((k) => !baseSet.has(k));
  const empty = keys.filter((k) => typeof dict[k] !== 'string' || dict[k].trim().length === 0);

  if (missing.length > 0) {
    errors.push(`[${lang}] Missing keys (${missing.length}): ${missing.slice(0, 10).join(', ')}`);
  }
  if (extra.length > 0) {
    errors.push(`[${lang}] Extra keys (${extra.length}): ${extra.slice(0, 10).join(', ')}`);
  }
  if (empty.length > 0) {
    errors.push(`[${lang}] Empty values (${empty.length}): ${empty.slice(0, 10).join(', ')}`);
  }
}

// 2. Placeholder parity across all locales
for (const key of baseKeys) {
  const basePh = extractPlaceholders(TR[key]).join(',');
  for (const [lang, dict] of Object.entries(LOCALES)) {
    if (lang === 'tr' || !(key in dict)) continue;
    const ph = extractPlaceholders(dict[key]).join(',');
    if (ph !== basePh) {
      errors.push(`[${lang}] Placeholder mismatch for "${key}": tr={${basePh}} vs ${lang}={${ph}}`);
    }
  }
}

// 3. Core referenced keys must exist in TR (and therefore all 6 locales)
const requiredCoreKeys: string[] = [
  DEFAULT_NICKNAME_KEY,
  'topbar.streakBonus',
  'hint.undoFirst',
  'hint.noHoldSpace',
  ...DAILY_LOGIN_REWARDS.map((r) => r.labelKey),
  ...SPIN_WHEEL_SLICES.map((s) => s.labelKey),
  ...SHOP_AD_TRACK_STEPS.map((s) => s.labelKey),
  ...COIN_SHOP_ITEMS.flatMap((i) => [i.titleKey, i.subtitleKey]),
  ...COUNTRY_LIST.map((c) => c.nameKey),
];

for (const key of requiredCoreKeys) {
  if (!(key in TR)) {
    errors.push(`[core] Missing referenced i18n key: "${key}"`);
  }
}

if (errors.length > 0) {
  console.error('i18n verification FAILED:');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`[1] Key parity OK: ${baseKeys.length} keys × ${Object.keys(LOCALES).length} locales (0 missing, 0 extra)`);
console.log('[2] Non-empty value & placeholder parity OK across all 6 locales');
console.log(`[3] All ${requiredCoreKeys.length} core-referenced i18n keys verified`);
console.log('\nALL i18n CHECKS PASSED SUCCESSFULLY!');
