import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../audio/SoundEngine';
import { ENABLE_EXPERIMENTAL_MODES } from '../../config/featureFlags';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { getModeBestScore, type EndlessModeId } from '../../core/endlessModes/modeCommon';
import { useI18n } from '../../i18n';

interface EndlessHubModalProps {
  theme: ThemeDefinition;
  classicBestScore: number;
  onSelectMode: (mode: 'classic' | 'color_exit' | 'color_clash' | 'vault_marathon') => void;
  onClose: () => void;
}

interface HubCardSpec {
  id: EndlessModeId;
  testId: string;
  icon: string;
  accent: string;
  titleKey: string;
  descKey: string;
  best: number;
  available: boolean;
}

export function EndlessHubModal({
  theme,
  classicBestScore,
  onSelectMode,
  onClose,
}: EndlessHubModalProps) {
  const { t, lang } = useI18n();
  const [lockedToast, setLockedToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showLockedToast = (msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setLockedToast(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setLockedToast(null);
      toastTimerRef.current = null;
    }, 2200);
  };

  const cards: HubCardSpec[] = [
    {
      id: 'classic',
      testId: 'hub-mode-classic',
      icon: '▦',
      accent: theme.blocks.cobalt.face,
      titleKey: 'hub.classic.title',
      descKey: 'hub.classic.desc',
      best: classicBestScore,
      available: true,
    },
    {
      id: 'color_exit',
      testId: 'hub-mode-color-exit',
      icon: '🚪',
      accent: theme.blocks.cyan.face,
      titleKey: 'hub.colorExit.title',
      descKey: 'hub.colorExit.desc',
      best: getModeBestScore('color_exit'),
      available: ENABLE_EXPERIMENTAL_MODES,
    },
    {
      id: 'color_clash',
      testId: 'hub-mode-color-clash',
      icon: '💥',
      accent: theme.blocks.coral.face,
      titleKey: 'hub.colorClash.title',
      descKey: 'hub.colorClash.desc',
      best: getModeBestScore('color_clash'),
      available: ENABLE_EXPERIMENTAL_MODES,
    },
    {
      id: 'vault_marathon',
      testId: 'hub-mode-marathon',
      icon: '⏱',
      accent: theme.blocks.amber.face,
      titleKey: 'hub.marathon.title',
      descKey: 'hub.marathon.desc',
      best: getModeBestScore('vault_marathon'),
      available: ENABLE_EXPERIMENTAL_MODES,
    },
  ];

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: theme.isDark ? 'rgba(4,8,18,0.8)' : 'rgba(22,26,34,0.62)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        zIndex: 135,
      }}
    >
      <div
        className="modal-card"
        data-testid="endless-hub-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 382,
          maxHeight: '90dvh',
          overflowY: 'auto',
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 52px rgba(0,0,0,0.42)`,
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 900, color: theme.text.primary }}>
              ♾ {t('hub.title')}
            </h2>
            <p style={{ fontSize: 11, fontWeight: 700, color: theme.text.secondary, marginTop: 1 }}>
              {t('hub.subtitle')}
            </p>
          </div>
          <button
            type="button"
            className="tactile-btn"
            data-testid="hub-close-btn"
            onClick={onClose}
            aria-label={t('common.close')}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              fontSize: 18,
              fontWeight: 800,
              color: theme.text.primary,
              flexShrink: 0,
            }}
          >
            ×
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {cards.map((card) => (
            <button
              key={card.id}
              type="button"
              className="tactile-btn"
              data-testid={card.testId}
              data-locked={card.available ? 'false' : 'true'}
              onClick={() => {
                if (!card.available) {
                  soundEngine.playBumpThud();
                  showLockedToast(t('hub.lockedSoon'));
                  return;
                }
                onSelectMode(card.id as 'classic' | 'color_exit' | 'color_clash' | 'vault_marathon');
              }}
              style={{
                width: '100%',
                padding: '11px 12px',
                borderRadius: 15,
                background: `linear-gradient(180deg, ${theme.shell.cardTop}, ${theme.shell.cardBg})`,
                border: `1.5px solid ${card.available ? card.accent : theme.surface.panelBorder}`,
                boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                textAlign: 'left',
                opacity: card.available ? 1 : 0.72,
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  backgroundColor: `${card.accent}24`,
                  border: `1.5px solid ${card.accent}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                  flexShrink: 0,
                  position: 'relative',
                }}
              >
                {card.icon}
                {!card.available && (
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      bottom: -4,
                      right: -4,
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      backgroundColor: theme.surface.modalCard,
                      border: `1px solid ${theme.surface.panelBorder}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 10,
                    }}
                  >
                    🔒
                  </span>
                )}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 900, color: theme.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t(card.titleKey)}
                </div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: theme.text.secondary, marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t(card.descKey)}
                </div>
                <div style={{ fontSize: 10, fontWeight: 800, color: card.available ? card.accent : theme.text.muted, marginTop: 2 }}>
                  {card.available ? t('hub.best', { score: card.best.toLocaleString(lang) }) : t('hub.lockedSoon')}
                </div>
              </div>

              <span
                style={{
                  padding: '5px 10px',
                  borderRadius: 999,
                  backgroundColor: card.available ? card.accent : theme.surface.button,
                  color: card.available ? '#FFFFFF' : theme.text.secondary,
                  fontSize: 10.5,
                  fontWeight: 900,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {card.available ? t('common.play') : `🔒 ${t('hub.comingSoon')}`}
              </span>
            </button>
          ))}
        </div>

        {lockedToast && (
          <div
            data-testid="hub-locked-toast"
            className="toast-pop"
            style={{
              padding: '8px 12px',
              borderRadius: 12,
              backgroundColor: theme.surface.button,
              border: `1.5px solid ${theme.surface.panelBorder}`,
              color: theme.text.primary,
              fontSize: 11.5,
              fontWeight: 800,
              textAlign: 'center',
            }}
          >
            🔒 {lockedToast}
          </div>
        )}
      </div>
    </div>
  );
}
