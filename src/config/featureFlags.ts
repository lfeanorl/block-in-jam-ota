/**
 * Build-time feature flags for BLOCK IN JAM.
 * Defaults keep production focused on Campaign + Classic 9×9 Endless,
 * keep Admin Panel disabled and excluded from the main bundle,
 * and keep OTA updates enabled unless disabled for store builds.
 */
export const ENABLE_EXPERIMENTAL_MODES: boolean =
  typeof import.meta.env !== 'undefined'
    ? import.meta.env.VITE_ENABLE_EXPERIMENTAL_MODES === 'true'
    : false;

export const ENABLE_ADMIN_PANEL: boolean =
  typeof import.meta.env !== 'undefined'
    ? import.meta.env.VITE_ENABLE_ADMIN === 'true'
    : false;

export const ENABLE_OTA_UPDATES: boolean =
  typeof import.meta.env !== 'undefined'
    ? import.meta.env.VITE_ENABLE_OTA !== 'false'
    : true;
