# Changelog

All notable changes to **BLOCK IN JAM** are documented in this file.

## [1.0.6] — Phase 0 (Cleanup, Feature Flags & Test Infrastructure)
### Added
- `src/config/featureFlags.ts` compile-time feature flags:
  - `ENABLE_EXPERIMENTAL_MODES` (`VITE_ENABLE_EXPERIMENTAL_MODES === 'true'`, default `false`)
  - `ENABLE_ADMIN_PANEL` (`VITE_ENABLE_ADMIN === 'true'`, default `false`)
  - `ENABLE_OTA_UPDATES` (`VITE_ENABLE_OTA !== 'false'`, default `true`)
- `scripts/verify-i18n.ts` and `npm run verify:i18n` verifying 6-locale key parity, non-empty values, `{placeholder}` consistency, and core-referenced i18n keys.
- `CHANGELOG.md` documenting release history.

### Changed
- Production default UI hides experimental modes (`Color Tiles`, `Color Exit`, `Color Clash`, `Vault Marathon`, `EndlessHubModal`) behind `ENABLE_EXPERIMENTAL_MODES` and lazy-loads them so they stay on disk without entering the default bundle.
- `AdminPanelModal` is lazy-loaded only when `ENABLE_ADMIN_PANEL` is enabled, and `useEasySecretAdminTrigger` is completely inert when disabled.
- `ENABLE_OTA_UPDATES` cleanly gates automatic startup OTA checks, manual update checks in Settings, and `OtaUpdateModal`.
- Extracted hardcoded Turkish user-facing strings from `GameController.ts`, `EconomyStore.ts`, and `LeaderboardService.ts` into all 6 locales (`tr`, `en`, `de`, `es`, `fr`, `pt`).
- Fixed `CampaignGameView.tsx` so `hint.noHoldSpace` renders its own localized message instead of `hint.undoFirst`.
- Updated `scripts/verify-game.ts` header to `v1.0.5` and expanded WCAG AA contrast checks from 6 to all 18 themes (reporting legacy warnings without altering theme colors).

### Removed
- Removed duplicate legacy 8-item achievement catalog (`ACHIEVEMENT_CATALOG`, `hasClaimableAchievement`, `claimAchievement`) from `EconomyStore.ts` and its 16 unused locale keys; `pack_in_economy_v1.achievements` save schema remains passively preserved for backward compatibility. Active achievements live exclusively in `src/core/progression/achievements.ts` (32 career achievements).

## [1.0.5] — 2026-12-27
- Pro procedural Web Audio studio engine (`proSoundEngine.ts`, `soundProfiles.ts`) with 18 tactile sound profiles.
- 6 new luxury/elemental/atelier themes (18 themes total).
- Redesigned Home screen (`HomeModeCards.tsx`), 4-tab Vault Shop, Color Tiles power-ups (`+3 Moves`, `Swap`, `Color Magnet`) & special bundles.
- Daily Missions (4 deterministic quests + 2/4 & 4/4 bonus chests) and 32 Career Achievements with live unlock toast.

## [1.0.4] — 2026-12-27
- Smooth Color Tiles 1-step chained slide physics, bug fixes, and BFS-verified balanced 100-level progression.

## [1.0.3] — 2026-12-27
- Multi-tile Color Tiles puzzle mechanics and 100-level map modal.

## [1.0.2] — 2026-12-27
- OTA release version bump (`v1.0.2`).

## [1.0.1] — 2026-12-27
- 200-level campaign with sequential unlock lock, 4-mode Endless Hub (`Classic 9×9`, `Color Exit`, `Color Clash`, `Vault Marathon`), Color Tiles mode, dual-layer persistence (`localStorage` + `IndexedDB` + Firestore), expanded admin panel, and large-screen polish.
- Offline mode and controlled ZIP OTA updater fixes (`@capgo/capacitor-updater`).
- Phase 8: Admin panel, live announcements, bot-free Firestore Global/Country leaderboard, gift keys, and cosmetics.

## [1.0.0] — 2026-12-26
- Initial release of **BLOCK IN JAM** with tactile acrylic physics, reverse-solved campaign levels, audio, themes, and 6-language i18n.
