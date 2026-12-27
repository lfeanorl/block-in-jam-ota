import { useState } from 'react';
import type { ThemeDefinition } from '../core/ThemeConfig';
import type { OtaApplyResult, OtaUpdateInfo } from '../services/otaUpdater';
import { useI18n } from '../i18n';

interface OtaUpdateModalProps {
  update: OtaUpdateInfo;
  theme: ThemeDefinition;
  onConfirmDownload: () => Promise<OtaApplyResult>;
  onLater: () => void;
}

export function OtaUpdateModal({
  update,
  theme,
  onConfirmDownload,
  onLater,
}: OtaUpdateModalProps) {
  const { t } = useI18n();
  const [downloading, setDownloading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    setErrorText(null);
    const res = await onConfirmDownload();
    if (!res.ok) {
      const offline =
        res.isOffline || (typeof navigator !== 'undefined' && navigator.onLine === false);
      setErrorText(offline ? t('ota.downloadFailed') : res.errorMessage);
      setDownloading(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={downloading ? undefined : onLater}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        zIndex: 140,
      }}
    >
      <div
        className="modal-card"
        data-testid="ota-update-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 340,
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          padding: 22,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          textAlign: 'center',
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(0,0,0,0.34)`,
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 16,
            background: `linear-gradient(145deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 24,
            boxShadow: `0 4px 0 ${theme.shell.primaryCtaLip}`,
          }}
          aria-hidden="true"
        >
          ⬇️
        </div>

        <h2 style={{ fontSize: 19, fontWeight: 900, color: theme.text.primary }}>
          {t('ota.title')}
        </h2>

        <span
          style={{
            padding: '3px 10px',
            borderRadius: 999,
            backgroundColor: theme.isDark ? 'rgba(14,165,183,0.22)' : '#E6FAFD',
            border: '1px solid #0EA5B7',
            color: '#0EA5B7',
            fontSize: 12,
            fontWeight: 900,
          }}
        >
          v{update.version}
        </span>

        <p style={{ fontSize: 13, lineHeight: 1.45, color: theme.text.secondary }}>
          {t('ota.desc', { version: update.version })}
        </p>

        {errorText && (
          <div
            data-testid="ota-error-banner"
            style={{
              width: '100%',
              padding: '8px 10px',
              borderRadius: 10,
              backgroundColor: '#FEECEC',
              border: `1.5px solid ${theme.text.danger}`,
              color: '#9F1D22',
              fontSize: 12,
              fontWeight: 800,
              wordBreak: 'break-word',
            }}
          >
            {errorText}
          </div>
        )}

        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
          <button
            type="button"
            className="tactile-btn"
            data-testid="ota-download-btn"
            disabled={downloading}
            onClick={() => void handleDownload()}
            style={{
              width: '100%',
              height: 46,
              borderRadius: 14,
              background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
              boxShadow: `0 4px 0 ${theme.shell.primaryCtaLip}`,
              color: theme.shell.primaryCtaText,
              fontSize: 14.5,
              fontWeight: 900,
              opacity: downloading ? 0.72 : 1,
            }}
          >
            {downloading ? t('ota.downloading') : t('ota.downloadNow')}
          </button>

          <button
            type="button"
            className="tactile-btn"
            data-testid="ota-later-btn"
            disabled={downloading}
            onClick={onLater}
            style={{
              width: '100%',
              height: 40,
              borderRadius: 12,
              backgroundColor: theme.surface.button,
              border: `1.5px solid ${theme.surface.panelBorder}`,
              color: theme.text.secondary,
              fontSize: 13.5,
              fontWeight: 800,
              opacity: downloading ? 0.5 : 1,
            }}
          >
            {t('ota.later')}
          </button>
        </div>
      </div>
    </div>
  );
}
