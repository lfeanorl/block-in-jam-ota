import { useEffect, useState } from 'react';
import { TR } from './locales/tr';
import { EN } from './locales/en';
import { DE } from './locales/de';
import { ES } from './locales/es';
import { FR } from './locales/fr';
import { PT } from './locales/pt';
import { notifyLocalSaveWrite } from '../services/persistenceService';

export type LangCode = 'tr' | 'en' | 'de' | 'es' | 'fr' | 'pt';

export const LANG_STORAGE_KEY = 'block_in_jam_lang_v1';

export const SUPPORTED_LANGS: ReadonlyArray<{
  code: LangCode;
  label: string;
  flag: string;
}> = [
  { code: 'tr', label: 'Türkçe', flag: '🇹🇷' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
  { code: 'es', label: 'Español', flag: '🇪🇸' },
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'pt', label: 'Português', flag: '🇧🇷' },
];

const DICTS: Record<LangCode, Record<string, string>> = {
  tr: TR,
  en: EN,
  de: DE,
  es: ES,
  fr: FR,
  pt: PT,
};

function detectInitialLang(): LangCode {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved && saved in DICTS) return saved as LangCode;
    }
    if (typeof navigator !== 'undefined' && navigator.language) {
      const short = navigator.language.toLowerCase().slice(0, 2);
      if (short === 'tr' || short === 'de' || short === 'es' || short === 'fr' || short === 'pt') {
        return short;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

let currentLang: LangCode = detectInitialLang();
const listeners = new Set<(lang: LangCode) => void>();

export function getLang(): LangCode {
  return currentLang;
}

export function reloadLanguageFromStorage(): void {
  const next = detectInitialLang();
  currentLang = next;
  try {
    if (typeof document !== 'undefined') document.documentElement.lang = next;
  } catch {
    // Ignore
  }
  for (const fn of listeners) fn(currentLang);
}

export function setLang(next: LangCode): void {
  if (!(next in DICTS)) return;
  currentLang = next;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
      notifyLocalSaveWrite();
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
    }
  } catch {
    // Ignore
  }
  for (const fn of listeners) fn(currentLang);
}

export function getTranslationsForKey(key: string): string[] {
  const values: string[] = [];
  for (const dict of Object.values(DICTS)) {
    const val = dict[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      values.push(val);
    }
  }
  return values;
}

export function t(key: string, params?: Record<string, string | number>): string {
  const dict = DICTS[currentLang] ?? EN;
  let raw = dict[key] ?? EN[key] ?? TR[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      raw = raw.replaceAll(`{${k}}`, String(v));
    }
  }
  return raw;
}

export function formatLocaleDateShort(dateKey: string, lang: LangCode = currentLang): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(dt);
}

export function formatLocaleMonthYear(year: number, month0: number, lang: LangCode = currentLang): string {
  const dt = new Date(year, month0, 1);
  const raw = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(dt);
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function getLocaleWeekdays(lang: LangCode = currentLang): string[] {
  const fmt = new Intl.DateTimeFormat(lang, { weekday: 'short' });
  // 2024-01-01 was a Monday
  return Array.from({ length: 7 }, (_, i) => {
    const raw = fmt.format(new Date(2024, 0, 1 + i)).replace('.', '');
    return raw.slice(0, 3);
  });
}

export function useI18n() {
  const [lang, setState] = useState<LangCode>(currentLang);
  useEffect(() => {
    const fn = (next: LangCode) => setState(next);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return {
    lang,
    setLang,
    t,
    formatDateShort: (dateKey: string) => formatLocaleDateShort(dateKey, lang),
    formatMonthYear: (year: number, month0: number) => formatLocaleMonthYear(year, month0, lang),
    weekdays: getLocaleWeekdays(lang),
  };
}
