import { useState } from 'react';
import { soundEngine } from '../audio/SoundEngine';
import type { GameSettings } from '../core/SettingsStore';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { SUPPORTED_LANGS, useI18n } from '../i18n';
import { ENABLE_ADMIN_PANEL } from '../config/featureFlags';
import { checkForOtaUpdate, isOtaEnabledRuntime, type OtaUpdateInfo } from '../services/otaUpdater';
import { APP_VERSION } from '../utils/appVersion';
import { useEasySecretAdminTrigger } from '../utils/secretAdminTrigger';
import { AccountLinkCard } from './AccountLinkCard';

interface SettingsModalProps {
  settings: GameSettings;
  theme: ThemeDefinition;
  onUpdate: (partial: Partial<GameSettings>) => void;
  onResetProgress: () => void;
  onDeleteAccount: () => Promise<{ ok: true } | { ok: false; error: 'requires_recent_login' | 'generic' }>;
  onRestorePurchases: () => Promise<boolean>;
  onAccountDataChanged?: () => void;
  onOpenRedeemKey: () => void;
  onOpenLegalDoc: (doc: 'privacy' | 'terms') => void;
  onUpdateAvailable: (update: OtaUpdateInfo) => void;
  onSecretAdminTrigger: () => void;
  onClose: () => void;
}

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  testId: string;
  theme: ThemeDefinition;
  onToggle: () => void;
}

/**
 * Physical sliding hardware switch with embedded Emerald LED when ON.
 */
function ToggleRow({
  label,
  description,
  checked,
  testId,
  theme,
  onToggle,
}: ToggleRowProps) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '11px 0',
        borderBottom: `1px solid ${theme.surface.panelBorder}`,
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 800, color: theme.text.primary }}>
          {label}
        </div>
        <div style={{ fontSize: 11.5, color: theme.text.secondary, marginTop: 2 }}>
          {description}
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        data-testid={testId}
        onClick={onToggle}
        style={{
          width: 54,
          height: 30,
          borderRadius: 999,
          backgroundColor: checked
            ? theme.isDark
              ? 'rgba(16,185,129,0.22)'
              : '#E3EFE9'
            : theme.board.cavityBg,
          border: `1.5px solid ${checked ? theme.shell.toggleOn : theme.surface.panelBorder}`,
          boxShadow: 'inset 0 2px 4px rgba(35,38,43,0.14)',
          padding: 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: checked ? 'flex-end' : 'flex-start',
          flexShrink: 0,
          transition: 'background-color 160ms ease, border-color 160ms ease',
        }}
      >
        <span
          style={{
            width: 22,
            height: 22,
            borderRadius: '50%',
            background: 'linear-gradient(180deg, #FFFFFF, #ECE9E1)',
            boxShadow: '0 2px 3px rgba(35,38,43,0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              backgroundColor: checked ? theme.mechanics.ledActive : '#B5B0A4',
              boxShadow: checked ? `0 0 6px ${theme.mechanics.ledActive}` : 'none',
            }}
          />
        </span>
      </button>
    </div>
  );
}

export function SettingsModal({
  settings,
  theme,
  onUpdate,
  onResetProgress,
  onDeleteAccount,
  onRestorePurchases,
  onAccountDataChanged,
  onOpenRedeemKey,
  onOpenLegalDoc,
  onUpdateAvailable,
  onSecretAdminTrigger,
  onClose,
}: SettingsModalProps) {
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0);
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreMsg, setRestoreMsg] = useState<string | null>(null);
  const [otaStatus, setOtaStatus] = useState<'idle' | 'checking' | 'up-to-date' | 'offline'>('idle');
  const { lang, setLang, t } = useI18n();
  const secretTrigger = useEasySecretAdminTrigger(onSecretAdminTrigger, ENABLE_ADMIN_PANEL);

  const handleManualUpdateCheck = async () => {
    if (!isOtaEnabledRuntime() || otaStatus === 'checking') return;
    setOtaStatus('checking');
    const result = await checkForOtaUpdate();
    if (result.status === 'available') {
      setOtaStatus('idle');
      onUpdateAvailable(result.update);
      return;
    }
    setOtaStatus(result.status);
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        zIndex: 110,
      }}
    >
      <div
        className="modal-card"
        data-testid="settings-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 380,
          maxHeight: '88dvh',
          overflowY: 'auto',
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          padding: 22,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(35,38,43,0.28)`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 6,
          }}
        >
          <h2 style={{ fontSize: 20, fontWeight: 900, color: theme.text.primary }}>
            {t('settings.title')}
          </h2>
          <button
            type="button"
            className="tactile-btn"
            data-testid="settings-close-btn"
            onClick={onClose}
            aria-label={t('common.close')}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              boxShadow: `0 2px 0 ${theme.shell.cardLip}`,
              color: theme.text.primary,
              fontSize: 18,
              fontWeight: 800,
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>

        {/* 3x2 Tactile Language Selector */}
        <div
          style={{
            padding: '6px 0 11px',
            borderBottom: `1px solid ${theme.surface.panelBorder}`,
          }}
        >
          <div style={{ fontSize: 12.5, fontWeight: 800, color: theme.text.secondary, marginBottom: 7 }}>
            {t('settings.language')}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            {SUPPORTED_LANGS.map((l) => {
              const active = lang === l.code;
              return (
                <button
                  key={l.code}
                  type="button"
                  className="tactile-btn"
                  data-lang-btn={l.code}
                  onClick={() => setLang(l.code)}
                  style={{
                    height: 34,
                    paddingInline: 4,
                    borderRadius: 10,
                    backgroundColor: active ? theme.text.accent : theme.surface.button,
                    border: `1.5px solid ${active ? theme.text.accent : theme.surface.panelBorder}`,
                    color: active ? theme.shell.primaryCtaText : theme.text.primary,
                    fontSize: 11,
                    fontWeight: active ? 900 : 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  <span>{l.flag}</span>
                  <span>{l.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <ToggleRow
          label={t('settings.sfx')}
          description={t('settings.sfxDesc')}
          checked={settings.sfxEnabled}
          testId="setting-sfx-toggle"
          theme={theme}
          onToggle={() => {
            const next = !settings.sfxEnabled;
            onUpdate({ sfxEnabled: next });
            if (next) window.setTimeout(() => soundEngine.playUiClick(), 20);
          }}
        />

        <div
          style={{
            padding: '10px 0 12px',
            borderBottom: `1px solid ${theme.surface.panelBorder}`,
            opacity: settings.sfxEnabled ? 1 : 0.45,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 12.5,
              fontWeight: 800,
              color: theme.text.secondary,
              marginBottom: 8,
            }}
          >
            <span>{t('settings.volume')}</span>
            <span data-testid="setting-sfx-volume-label" style={{ color: theme.text.primary }}>
              {settings.sfxVolume}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={settings.sfxVolume}
            data-testid="setting-sfx-volume"
            onChange={(e) => onUpdate({ sfxVolume: Number(e.target.value) })}
            onPointerUp={() => { if (settings.sfxEnabled && settings.sfxVolume > 0) soundEngine.playUiClick(); }}
            onKeyUp={() => { if (settings.sfxEnabled && settings.sfxVolume > 0) soundEngine.playUiClick(); }}
            style={{
              width: '100%',
              accentColor: theme.shell.sliderFill,
              cursor: 'pointer',
            }}
          />
        </div>

        <div style={{ opacity: settings.sfxEnabled ? 1 : 0.45 }}>
          <ToggleRow
            label={t('settings.uiSounds')}
            description={t('settings.uiSoundsDesc')}
            checked={settings.sfxEnabled && settings.uiSoundsEnabled}
            testId="setting-ui-sounds-toggle"
            theme={theme}
            onToggle={() => {
              if (!settings.sfxEnabled) return;
              const next = !settings.uiSoundsEnabled;
              onUpdate({ uiSoundsEnabled: next });
              if (next) window.setTimeout(() => soundEngine.playUiConfirm(), 25);
            }}
          />
        </div>

        <ToggleRow
          label={t('settings.haptics')}
          description={t('settings.hapticsDesc')}
          checked={settings.hapticsEnabled}
          testId="setting-haptics-toggle"
          theme={theme}
          onToggle={() => onUpdate({ hapticsEnabled: !settings.hapticsEnabled })}
        />

        <ToggleRow
          label={t('settings.ghost')}
          description={t('settings.ghostDesc')}
          checked={settings.ghostFootprint}
          testId="setting-ghost-toggle"
          theme={theme}
          onToggle={() => onUpdate({ ghostFootprint: !settings.ghostFootprint })}
        />

        <ToggleRow
          label={t('settings.tap')}
          description={t('settings.tapDesc')}
          checked={settings.tapToEnter}
          testId="setting-tap-toggle"
          theme={theme}
          onToggle={() => onUpdate({ tapToEnter: !settings.tapToEnter })}
        />

        <ToggleRow
          label={t('settings.ambient')}
          description={t('settings.ambientDesc')}
          checked={settings.animatedBackground}
          testId="setting-ambient-toggle"
          theme={theme}
          onToggle={() => onUpdate({ animatedBackground: !settings.animatedBackground })}
        />

        <ToggleRow
          label={t('settings.analytics')}
          description={t('settings.analyticsDesc')}
          checked={settings.analyticsEnabled}
          testId="setting-analytics-toggle"
          theme={theme}
          onToggle={() => onUpdate({ analyticsEnabled: !settings.analyticsEnabled })}
        />

        {/* Manual OTA Update Check Button */}
        {isOtaEnabledRuntime() && (
          <div style={{ paddingTop: 12 }}>
            <button
              type="button"
              className="tactile-btn"
              data-testid="settings-check-update-btn"
              disabled={otaStatus === 'checking'}
              onClick={() => void handleManualUpdateCheck()}
              style={{
                width: '100%',
                height: 44,
                borderRadius: 13,
                backgroundColor: theme.surface.button,
                border: `1.5px solid ${theme.surface.panelBorder}`,
                boxShadow: `0 2.5px 0 ${theme.shell.cardLip}`,
                color: theme.text.primary,
                fontSize: 13,
                fontWeight: 800,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                opacity: otaStatus === 'checking' ? 0.72 : 1,
              }}
            >
              🔄 {otaStatus === 'checking' ? t('ota.checking') : t('ota.checkBtn')}
            </button>
            {(otaStatus === 'up-to-date' || otaStatus === 'offline') && (
              <p
                data-testid="settings-ota-status"
                style={{
                  marginTop: 6,
                  textAlign: 'center',
                  fontSize: 11.5,
                  fontWeight: 800,
                  color: otaStatus === 'up-to-date' ? theme.text.success : theme.text.secondary,
                }}
              >
                {otaStatus === 'up-to-date' ? t('ota.upToDate') : t('ota.offline')}
              </p>
            )}
          </div>
        )}

        {/* Permanent Account Link Card */}
        <div style={{ paddingTop: 10 }}>
          <AccountLinkCard theme={theme} onDataChanged={onAccountDataChanged} />
        </div>

        {/* Restore Purchases (App Store / Play Store requirement) */}
        <div style={{ paddingTop: 8 }}>
          <button
            type="button"
            className="tactile-btn"
            data-testid="settings-restore-purchases-btn"
            disabled={restoreBusy}
            onClick={() => {
              void (async () => {
                setRestoreBusy(true);
                setRestoreMsg(null);
                const ok = await onRestorePurchases();
                setRestoreBusy(false);
                setRestoreMsg(ok ? t('shop.restoreOk') : t('shop.restoreNone'));
              })();
            }}
            style={{
              width: '100%',
              height: 40,
              borderRadius: 12,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              color: theme.text.primary,
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            {restoreBusy ? '…' : t('shop.restoreBtn')}
          </button>
          {restoreMsg && (
            <p
              data-testid="settings-restore-status"
              style={{ marginTop: 5, textAlign: 'center', fontSize: 11, fontWeight: 800, color: theme.text.secondary }}
            >
              {restoreMsg}
            </p>
          )}
        </div>

        {/* Redeem Gift Key Button */}
        <div style={{ paddingTop: 10 }}>
          <button
            type="button"
            className="tactile-btn"
            data-testid="settings-redeem-key-btn"
            onClick={onOpenRedeemKey}
            style={{
              width: '100%',
              height: 44,
              borderRadius: 13,
              background: theme.isDark
                ? 'linear-gradient(135deg, rgba(14,165,183,0.24), rgba(245,166,35,0.2))'
                : 'linear-gradient(135deg, #E6FAFD, #FFF8E1)',
              border: '1.5px solid #0EA5B7',
              color: theme.text.primary,
              fontSize: 13,
              fontWeight: 900,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            🎁 {t('redeem.openBtn')}
          </button>
        </div>

        {/* Double-Confirmed Reset Progress */}
        <div style={{ paddingTop: 10 }}>
          {resetStep === 0 && (
            <button
              type="button"
              className="tactile-btn"
              data-testid="setting-reset-btn"
              onClick={() => setResetStep(1)}
              style={{
                width: '100%',
                height: 44,
                borderRadius: 13,
                backgroundColor: '#FEECEC',
                border: '1.5px solid #F3B6B8',
                boxShadow: '0 2.5px 0 #E5A3A6',
                color: '#B91C1C',
                fontSize: 13.5,
                fontWeight: 800,
              }}
            >
              {t('settings.reset')}
            </button>
          )}
          {resetStep === 1 && (
            <div
              data-testid="setting-reset-confirm"
              style={{
                padding: 12,
                borderRadius: 13,
                backgroundColor: '#FEF3C7',
                border: '1.5px solid #F59E0B',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <p
                style={{
                  fontSize: 12.5,
                  color: '#92400E',
                  textAlign: 'center',
                  lineHeight: 1.4,
                  fontWeight: 700,
                }}
              >
                {t('settings.resetConfirm')}
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={() => setResetStep(0)}
                  style={{
                    flex: 1,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: theme.shell.cardBg,
                    border: `1px solid ${theme.surface.panelBorder}`,
                    boxShadow: `0 2px 0 ${theme.shell.cardLip}`,
                    color: theme.text.primary,
                    fontSize: 13,
                    fontWeight: 800,
                  }}
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  className="tactile-btn"
                  data-testid="setting-reset-next-btn"
                  onClick={() => setResetStep(2)}
                  style={{
                    flex: 1,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: '#D97706',
                    boxShadow: '0 2px 0 #92400E',
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 800,
                  }}
                >
                  {t('settings.resetContinue')}
                </button>
              </div>
            </div>
          )}
          {resetStep === 2 && (
            <div
              data-testid="setting-reset-confirm-final"
              style={{
                padding: 12,
                borderRadius: 13,
                backgroundColor: '#FEECEC',
                border: `1.5px solid ${theme.text.danger}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <p
                style={{
                  fontSize: 12.5,
                  color: '#8E1D21',
                  textAlign: 'center',
                  lineHeight: 1.4,
                  fontWeight: 800,
                }}
              >
                {t('settings.resetFinalConfirm')}
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={() => setResetStep(0)}
                  style={{
                    flex: 1,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: theme.shell.cardBg,
                    border: `1px solid ${theme.surface.panelBorder}`,
                    boxShadow: `0 2px 0 ${theme.shell.cardLip}`,
                    color: theme.text.primary,
                    fontSize: 13,
                    fontWeight: 800,
                  }}
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  className="tactile-btn"
                  data-testid="setting-reset-yes-btn"
                  onClick={() => {
                    onResetProgress();
                    setResetStep(0);
                    onClose();
                  }}
                  style={{
                    flex: 1,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: theme.text.danger,
                    boxShadow: '0 2px 0 #A9272B',
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 800,
                  }}
                >
                  {t('settings.resetYes')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Double-Confirmed Account Deletion (Store Compliance) */}
        <div style={{ paddingTop: 8 }}>
          {deleteStep === 0 && (
            <button
              type="button"
              className="tactile-btn"
              data-testid="setting-delete-account-btn"
              onClick={() => {
                setDeleteError(null);
                setDeleteStep(1);
              }}
              style={{
                width: '100%',
                height: 40,
                borderRadius: 12,
                backgroundColor: 'transparent',
                border: `1px solid ${theme.text.danger}`,
                color: theme.text.danger,
                fontSize: 12.5,
                fontWeight: 800,
              }}
            >
              {t('account.deleteBtn')}
            </button>
          )}
          {deleteStep === 1 && (
            <div
              data-testid="setting-delete-confirm"
              style={{
                padding: 11,
                borderRadius: 12,
                backgroundColor: '#FEF3C7',
                border: '1.5px solid #F59E0B',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <p style={{ fontSize: 12, color: '#92400E', textAlign: 'center', fontWeight: 700, lineHeight: 1.35 }}>
                {t('account.deleteConfirm1')}
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={() => setDeleteStep(0)}
                  style={{
                    flex: 1,
                    height: 34,
                    borderRadius: 9,
                    backgroundColor: theme.shell.cardBg,
                    border: `1px solid ${theme.surface.panelBorder}`,
                    color: theme.text.primary,
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  className="tactile-btn"
                  data-testid="setting-delete-next-btn"
                  onClick={() => setDeleteStep(2)}
                  style={{
                    flex: 1,
                    height: 34,
                    borderRadius: 9,
                    backgroundColor: '#D97706',
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  {t('settings.resetContinue')}
                </button>
              </div>
            </div>
          )}
          {deleteStep === 2 && (
            <div
              data-testid="setting-delete-confirm-final"
              style={{
                padding: 11,
                borderRadius: 12,
                backgroundColor: '#FEECEC',
                border: `1.5px solid ${theme.text.danger}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <p style={{ fontSize: 12, color: '#8E1D21', textAlign: 'center', fontWeight: 800, lineHeight: 1.35 }}>
                {t('account.deleteConfirm2')}
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="tactile-btn"
                  disabled={deleteBusy}
                  onClick={() => setDeleteStep(0)}
                  style={{
                    flex: 1,
                    height: 34,
                    borderRadius: 9,
                    backgroundColor: theme.shell.cardBg,
                    border: `1px solid ${theme.surface.panelBorder}`,
                    color: theme.text.primary,
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  className="tactile-btn"
                  data-testid="setting-delete-yes-btn"
                  disabled={deleteBusy}
                  onClick={() => {
                    void (async () => {
                      setDeleteBusy(true);
                      setDeleteError(null);
                      const res = await onDeleteAccount();
                      setDeleteBusy(false);
                      if (res.ok) {
                        setDeleteStep(0);
                        onClose();
                      } else {
                        setDeleteError(
                          res.error === 'requires_recent_login'
                            ? t('account.deleteReauth')
                            : t('account.errGeneric')
                        );
                      }
                    })();
                  }}
                  style={{
                    flex: 1,
                    height: 34,
                    borderRadius: 9,
                    backgroundColor: theme.text.danger,
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 900,
                  }}
                >
                  {deleteBusy ? '…' : t('account.deleteYes')}
                </button>
              </div>
              {deleteError && (
                <p style={{ fontSize: 11, fontWeight: 800, color: '#8E1D21', textAlign: 'center' }}>
                  {deleteError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Legal Links (Store Compliance) */}
        <div style={{ paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: theme.text.secondary, textAlign: 'center' }}>
            {t('settings.legalTitle')}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="tactile-btn"
              data-testid="settings-privacy-link"
              onClick={() => {
                soundEngine.playModalOpen();
                onOpenLegalDoc('privacy');
              }}
              style={{
                flex: 1,
                height: 34,
                borderRadius: 10,
                backgroundColor: theme.surface.button,
                border: `1px solid ${theme.surface.panelBorder}`,
                color: theme.text.primary,
                fontSize: 10.5,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                paddingInline: 6,
              }}
            >
              {t('settings.privacyPolicy')}
            </button>
            <button
              type="button"
              className="tactile-btn"
              data-testid="settings-terms-link"
              onClick={() => {
                soundEngine.playModalOpen();
                onOpenLegalDoc('terms');
              }}
              style={{
                flex: 1,
                height: 34,
                borderRadius: 10,
                backgroundColor: theme.surface.button,
                border: `1px solid ${theme.surface.panelBorder}`,
                color: theme.text.primary,
                fontSize: 10.5,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                paddingInline: 6,
              }}
            >
              {t('settings.termsOfService')}
            </button>
          </div>
        </div>

        <p
          data-testid="settings-version-footer"
          {...(ENABLE_ADMIN_PANEL ? secretTrigger : {})}
          style={{
            marginTop: 12,
            textAlign: 'center',
            fontSize: 11.5,
            fontWeight: 700,
            color: theme.shell.studioMuted,
            userSelect: 'none',
            WebkitUserSelect: 'none',
            padding: '8px 12px',
            touchAction: 'manipulation',
          }}
        >
          FEANOR GAMES · v{APP_VERSION}
        </p>
      </div>
    </div>
  );
}
