import { useState } from 'react';
import type { ThemeDefinition } from '../core/ThemeConfig';
import {
  normalizeGiftCode,
  redeemGiftKey,
  type GiftRewardPayload,
} from '../services/adminService';
import { useI18n } from '../i18n';

interface RedeemKeyModalProps {
  theme: ThemeDefinition;
  onApplyReward: (reward: GiftRewardPayload) => void;
  onClose: () => void;
}

export function RedeemKeyModal({
  theme,
  onApplyReward,
  onClose,
}: RedeemKeyModalProps) {
  const { t } = useI18n();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [reward, setReward] = useState<GiftRewardPayload | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const clean = normalizeGiftCode(code);
    if (clean.length < 4) {
      setErrorKey('redeem.err.invalid_code');
      return;
    }
    setBusy(true);
    setErrorKey(null);
    const res = await redeemGiftKey(clean);
    setBusy(false);

    if (!res.ok) {
      setErrorKey(`redeem.err.${res.error}`);
      return;
    }

    onApplyReward(res.reward);
    setReward(res.reward);
    setCode('');
  };

  const rewardLines: string[] = [];
  if (reward) {
    if (reward.coins > 0) rewardLines.push(`+${reward.coins} ●`);
    if (reward.gems > 0) rewardLines.push(`+${reward.gems} 💎`);
    if ((reward.boosters.undo ?? 0) > 0) rewardLines.push(`+${reward.boosters.undo} ↩`);
    if ((reward.boosters.hold ?? 0) > 0) rewardLines.push(`+${reward.boosters.hold} 🧲`);
    if ((reward.boosters.override ?? 0) > 0) rewardLines.push(`+${reward.boosters.override} ⚡`);
    if ((reward.boosters.hint ?? 0) > 0) rewardLines.push(`+${reward.boosters.hint} 💡`);
    if (reward.themeId) rewardLines.push(`🎨 ${t(`theme.${reward.themeId}.name`)}`);
  }

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 150,
      }}
    >
      <div
        className="modal-card"
        data-testid="redeem-key-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 356,
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(0,0,0,0.38)`,
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <h2 style={{ fontSize: 17.5, fontWeight: 900, color: theme.text.primary }}>
            🎁 {t('redeem.title')}
          </h2>
          <button
            type="button"
            className="tactile-btn"
            data-testid="redeem-key-close-btn"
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

        <p style={{ fontSize: 12, fontWeight: 600, color: theme.text.secondary, lineHeight: 1.4 }}>
          {t('redeem.desc')}
        </p>

        {reward ? (
          <div
            data-testid="redeem-key-success"
            style={{
              padding: 16,
              borderRadius: 16,
              backgroundColor: theme.isDark ? 'rgba(16,185,129,0.2)' : '#E5F7EF',
              border: `1.5px solid ${theme.mechanics.ledActive}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 32 }}>🎉</div>
            <div style={{ fontSize: 14, fontWeight: 900, color: theme.text.success }}>
              {t('redeem.success')}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
              {rewardLines.map((line) => (
                <span
                  key={line}
                  style={{
                    padding: '4px 9px',
                    borderRadius: 9,
                    backgroundColor: theme.shell.cardBg,
                    border: `1px solid ${theme.mechanics.ledActive}`,
                    color: theme.text.primary,
                    fontSize: 12,
                    fontWeight: 900,
                  }}
                >
                  {line}
                </span>
              ))}
            </div>
            <button
              type="button"
              className="tactile-btn"
              onClick={onClose}
              style={{
                width: '100%',
                height: 40,
                borderRadius: 12,
                background: theme.mechanics.ledActive,
                color: '#FFFFFF',
                fontSize: 13,
                fontWeight: 900,
              }}
            >
              {t('ann.okBtn')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              type="text"
              value={code}
              maxLength={32}
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              data-testid="redeem-key-input"
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                if (errorKey) setErrorKey(null);
              }}
              placeholder={t('redeem.placeholder')}
              style={{
                width: '100%',
                height: 44,
                paddingInline: 12,
                borderRadius: 12,
                border: `1.5px solid ${errorKey ? theme.text.danger : theme.surface.panelBorder}`,
                backgroundColor: theme.shell.cardTop,
                color: theme.text.primary,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontSize: 14,
                fontWeight: 900,
                letterSpacing: '0.06em',
                textAlign: 'center',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />

            {errorKey && (
              <div
                data-testid="redeem-key-error"
                style={{
                  padding: '8px 10px',
                  borderRadius: 10,
                  backgroundColor: theme.isDark ? 'rgba(229,72,77,0.2)' : '#FEECEC',
                  border: `1px solid ${theme.text.danger}`,
                  color: theme.isDark ? '#FCA5A5' : '#B91C1C',
                  fontSize: 11.5,
                  fontWeight: 800,
                  textAlign: 'center',
                }}
              >
                {t(errorKey)}
              </div>
            )}

            <button
              type="submit"
              className="tactile-btn"
              data-testid="redeem-key-submit"
              disabled={busy || !code.trim()}
              style={{
                width: '100%',
                height: 44,
                borderRadius: 13,
                background:
                  busy || !code.trim()
                    ? theme.surface.buttonDisabled
                    : `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
                color:
                  busy || !code.trim() ? theme.text.muted : theme.shell.primaryCtaText,
                fontSize: 13.5,
                fontWeight: 900,
              }}
            >
              {busy ? t('redeem.checking') : t('redeem.submit')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
