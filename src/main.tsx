import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { hydrateFromIndexedDb } from './services/persistenceService';
import { economyStore } from './core/EconomyStore';
import { dailyStore } from './core/DailyChallenge';
import { settingsStore } from './core/SettingsStore';
import { reloadLanguageFromStorage } from './i18n';
import { App } from './App';

async function bootstrap() {
  try {
    const restored = await hydrateFromIndexedDb();
    if (restored) {
      economyStore.reloadFromStorage();
      dailyStore.reloadFromStorage();
      settingsStore.reloadFromStorage();
      reloadLanguageFromStorage();
    }
  } catch {
    // Never block app startup if persistence hydration fails
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

void bootstrap();
