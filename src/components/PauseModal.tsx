import type { ThemeDefinition } from '../core/ThemeConfig';
import { useI18n } from '../i18n';

interface PauseModalProps {
  levelId: number;
  theme: ThemeDefinition;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onOpenLevels: () => void;
  onGoHome: () => void;
}

export function PauseModal({
  levelId,
  theme,
  onResume,
  onRestart,
  onOpenSettings,
  onOpenLevels,
  onGoHome,
}: PauseModalProps) {
  const { t } = useI18n();
  const secondaryStyle = {
    width: '100%',
    height: 45,
    borderRadius: 13,
    background: `linear-gradient(180deg, ${theme.shell.secondaryCtaTop}, ${theme.shell.secondaryCtaBg})`,
    border: `1px solid ${theme.shell.cardBorder}`,
    boxShadow: `0 3px 0 ${theme.shell.cardLip}`,
    color: theme.text.primary,
    fontSize: 14,
    fontWeight: 800,
  };

  return (
    <div
      className="modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        zIndex: 105,
      }}
    >
      <div
        className="modal-card"
        data-testid="pause-modal"
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 332,
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          padding: 24,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(35,38,43,0.28)`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 11,
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 4 }}>
          <h2 style={{ fontSize: 23, fontWeight: 900, color: theme.text.primary }}>
            {t('pause.title')}
          </h2>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: theme.text.secondary }}>
            {t('pause.level', { id: levelId })}
          </span>
        </div>

        <button
          type="button"
          className="tactile-btn"
          data-testid="pause-resume-btn"
          onClick={onResume}
          style={{
            width: '100%',
            height: 50,
            borderRadius: 14,
            background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
            color: theme.shell.primaryCtaText,
            fontSize: 15.5,
            fontWeight: 900,
            boxShadow: `0 4px 0 ${theme.shell.primaryCtaLip}, 0 10px 20px rgba(240,93,35,0.24)`,
          }}
        >
          {t('pause.resume')}
        </button>

        <button type="button" className="tactile-btn" data-testid="pause-restart-btn" onClick={onRestart} style={secondaryStyle}>
          {t('pause.restart')}
        </button>

        <button type="button" className="tactile-btn" data-testid="pause-settings-btn" onClick={onOpenSettings} style={secondaryStyle}>
          {t('pause.settings')}
        </button>

        <button type="button" className="tactile-btn" data-testid="pause-levels-btn" onClick={onOpenLevels} style={secondaryStyle}>
          {t('pause.levels')}
        </button>

        <button
          type="button"
          className="tactile-btn"
          data-testid="pause-home-btn"
          onClick={onGoHome}
          style={{
            width: '100%',
            height: 42,
            borderRadius: 12,
            backgroundColor: theme.surface.button,
            border: `1px solid ${theme.surface.panelBorder}`,
            color: theme.text.secondary,
            fontSize: 13.5,
            fontWeight: 800,
            marginTop: 2,
          }}
        >
          {t('pause.home')}
        </button>
      </div>
    </div>
  );
}
