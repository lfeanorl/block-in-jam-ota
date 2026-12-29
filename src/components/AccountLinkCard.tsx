import { useState } from 'react';
import type { ThemeDefinition } from '../core/ThemeConfig';
import {
  getAccountLinkStatus,
  getPlatformKind,
  linkPermanentAccount,
  type LinkProviderId,
} from '../services/accountAuthService';
import { applyChosenSaveBundle, type PlayerSaveBundle } from '../services/persistenceService';
import { useI18n } from '../i18n';

interface AccountLinkCardProps {
  theme: ThemeDefinition;
  compact?: boolean;
  onDataChanged?: () => void;
}

interface PendingConflict {
  provider: LinkProviderId;
  localBundle: PlayerSaveBundle;
  cloudBundle: PlayerSaveBundle;
}

export function AccountLinkCard({ theme, compact = false, onDataChanged }: AccountLinkCardProps) {
  const { t } = useI18n();
  const [status, setStatus] = useState(() => getAccountLinkStatus());
  const [busy, setBusy] = useState<LinkProviderId | 'resolve' | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [conflict, setConflict] = useState<PendingConflict | null>(null);

  const platform = getPlatformKind();
  const showGoogle = platform !== 'ios';
  const showApple = platform !== 'android';

  const handleLink = async (provider: LinkProviderId) => {
    if (busy) return;
    setBusy(provider);
    setFeedback(null);
    const res = await linkPermanentAccount(provider);
    setBusy(null);
    setStatus(getAccountLinkStatus());

    if (res.status === 'linked') {
      setConflict(null);
      setFeedback({ kind: 'ok', text: t('account.linkSuccess') });
      onDataChanged?.();
      return;
    }
    if (res.status === 'conflict') {
      setConflict({
        provider: res.provider,
        localBundle: res.localBundle,
        cloudBundle: res.cloudBundle,
      });
      return;
    }
    if (res.status === 'cancelled') return;

    const msgKey =
      res.code === 'plugin_missing'
        ? 'account.errPluginMissing'
        : res.code === 'network'
          ? 'account.errNetwork'
          : 'account.errGeneric';
    setFeedback({ kind: 'err', text: t(msgKey) });
  };

  const handleResolveConflict = async (mode: 'cloud' | 'local') => {
    if (!conflict || busy) return;
    setBusy('resolve');
    setFeedback(null);
    try {
      await applyChosenSaveBundle(
        mode,
        mode === 'cloud' ? conflict.cloudBundle : conflict.localBundle
      );
      setConflict(null);
      setStatus(getAccountLinkStatus());
      setFeedback({
        kind: 'ok',
        text: mode === 'cloud' ? t('account.cloudLoaded') : t('account.localKept'),
      });
      onDataChanged?.();
    } catch {
      setFeedback({ kind: 'err', text: t('account.errGeneric') });
    } finally {
      setBusy(null);
    }
  };

  const isLinked = !status.isAnonymous && status.providers.length > 0;

  return (
    <div
      data-testid="account-link-card"
      style={{
        padding: compact ? '9px 10px' : '11px 12px',
        borderRadius: 13,
        backgroundColor: theme.shell.cardTop,
        border: `1.5px solid ${isLinked ? theme.mechanics.ledActive : theme.surface.panelBorder}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 7,
        flexShrink: 0,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: compact ? 11.5 : 12.5, fontWeight: 900, color: theme.text.primary }}>
            {t('account.title')}
          </div>
          <div style={{ fontSize: compact ? 9.8 : 10.5, fontWeight: 600, color: theme.text.secondary, marginTop: 1 }}>
            {isLinked
              ? t('account.linkedStatus', { email: status.email ?? status.providers.join(', ') })
              : t('account.guestSub')}
          </div>
        </div>
        <span
          data-testid="account-link-badge"
          style={{
            padding: '2px 7px',
            borderRadius: 999,
            backgroundColor: isLinked
              ? theme.isDark
                ? 'rgba(16,185,129,0.22)'
                : '#ECFDF5'
              : theme.surface.button,
            color: isLinked ? theme.text.success : theme.text.secondary,
            border: `1px solid ${isLinked ? theme.mechanics.ledActive : theme.surface.panelBorder}`,
            fontSize: 9.5,
            fontWeight: 900,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {isLinked ? t('account.badgeLinked') : t('account.badgeGuest')}
        </span>
      </div>

      {conflict ? (
        <div
          data-testid="account-conflict-box"
          style={{
            padding: 9,
            borderRadius: 10,
            backgroundColor: theme.isDark ? 'rgba(245,166,35,0.14)' : '#FFFBEB',
            border: `1.5px solid ${theme.mechanics.starFilled}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
          }}
        >
          <p style={{ fontSize: 10.5, fontWeight: 800, color: theme.text.primary, lineHeight: 1.35 }}>
            {t('account.conflictMsg')}
          </p>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="tactile-btn"
              data-testid="account-use-cloud-btn"
              disabled={busy !== null}
              onClick={() => void handleResolveConflict('cloud')}
              style={{
                flex: 1,
                height: 32,
                borderRadius: 9,
                backgroundColor: theme.text.accent,
                color: '#FFFFFF',
                fontSize: 10.5,
                fontWeight: 900,
              }}
            >
              {t('account.useCloud')}
            </button>
            <button
              type="button"
              className="tactile-btn"
              data-testid="account-keep-local-btn"
              disabled={busy !== null}
              onClick={() => void handleResolveConflict('local')}
              style={{
                flex: 1,
                height: 32,
                borderRadius: 9,
                backgroundColor: theme.surface.button,
                border: `1px solid ${theme.surface.panelBorder}`,
                color: theme.text.primary,
                fontSize: 10.5,
                fontWeight: 800,
              }}
            >
              {t('account.keepLocal')}
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 6 }}>
          {showGoogle && (
            <button
              type="button"
              className="tactile-btn"
              data-testid="account-link-google-btn"
              disabled={busy !== null || status.providers.includes('google')}
              onClick={() => void handleLink('google')}
              style={{
                flex: 1,
                height: compact ? 32 : 36,
                borderRadius: 10,
                backgroundColor: status.providers.includes('google')
                  ? theme.surface.buttonDisabled
                  : theme.surface.button,
                border: `1px solid ${theme.surface.panelBorder}`,
                color: theme.text.primary,
                fontSize: 11,
                fontWeight: 900,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {status.providers.includes('google')
                ? `✓ ${t('account.google')}`
                : busy === 'google'
                  ? '…'
                  : t('account.linkGoogle')}
            </button>
          )}
          {showApple && (
            <button
              type="button"
              className="tactile-btn"
              data-testid="account-link-apple-btn"
              disabled={busy !== null || status.providers.includes('apple')}
              onClick={() => void handleLink('apple')}
              style={{
                flex: 1,
                height: compact ? 32 : 36,
                borderRadius: 10,
                backgroundColor: status.providers.includes('apple')
                  ? theme.surface.buttonDisabled
                  : '#111827',
                border: '1px solid #374151',
                color: '#FFFFFF',
                fontSize: 11,
                fontWeight: 900,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {status.providers.includes('apple')
                ? `✓ ${t('account.apple')}`
                : busy === 'apple'
                  ? '…'
                  : t('account.linkApple')}
            </button>
          )}
        </div>
      )}

      {feedback && (
        <span
          data-testid="account-link-feedback"
          style={{
            fontSize: 10,
            fontWeight: 800,
            color: feedback.kind === 'ok' ? theme.text.success : theme.text.danger,
          }}
        >
          {feedback.text}
        </span>
      )}
    </div>
  );
}
