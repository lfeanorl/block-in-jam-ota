# AGENTS.md — Block In Jam Rules

Keep token usage minimal and protect player data across every session.

## Navigation Rules
1. **Read `PROJECT_MAP.md` first** on every new task.
2. Do NOT scan or read unrelated source files. Open only the exact files named for the task.
3. Keep files small and focused. Prefer creating a new module/component (target **<250 lines**) instead of piling features into large files.

## Hard Constraints (Do Not Break)
- **Player saves:** NEVER rename, wipe, or change schemas for any `localStorage` key listed in `PROJECT_MAP.md`.
- **Core math & physics:** Do NOT modify `src/core/GridEngine.ts` collision/drag physics or `src/core/LevelGenerator.ts` reverse-solver logic unless explicitly instructed.
- **OTA & Mobile:** Do NOT alter `vite.config.ts` (`version.json`), `public/sw.js`, `src/services/otaUpdater.ts`, `.github/workflows/deploy.yml`, or `capacitor.config.ts` unless explicitly requested.
- **i18n:** When adding UI strings, update all 6 locale files (`src/i18n/locales/{tr,en,de,es,fr,pt}.ts`) keeping full key parity and concise mobile labels.
- **No leftover branding:** Use `BLOCK IN JAM` (never `PACK IN`) for new UI/comments; never rename legacy `pack_in_*` storage keys.

## Workflow & Verification
- Batch related file reads and edits in parallel.
- Do not refactor clean files under 300 lines unless the task requires changing them.
- Avoid `console.log` spam in `src/`.
- After finishing all edits for a task, run **once** at the end:
  - `npx tsc --noEmit`
  - `npm run build`
- If modifying UI or flows, verify on **390×844** mobile portrait viewport with **0 JS console errors**.
