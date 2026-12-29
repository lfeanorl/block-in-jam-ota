import { useState, type FormEvent } from 'react';
import {
  COUNTRY_LIST,
  detectDefaultCountryCode,
  isNicknameAllowed,
  sanitizeNickname,
  type PlayerProfile,
} from '../core/LeaderboardService';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { useI18n } from '../i18n';

interface NicknameModalProps {
  theme: ThemeDefinition;
  initialCountryCode: string;
  onSave: (profile: PlayerProfile) => void;
  onClose?: () => void;
}

export function NicknameModal({
  theme,
  initialCountryCode,
  onSave,
  onClose,
}: NicknameModalProps) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState(
    COUNTRY_LIST.some((c) => c.code === initialCountryCode)
      ? initialCountryCode
      : detectDefaultCountryCode()
  );

  const trimmed = sanitizeNickname(name);
  const isTooShort = trimmed.length > 0 && trimmed.length < 3;
  const isBlocked = trimmed.length >= 3 && !isNicknameAllowed(trimmed);
  const isValid = isNicknameAllowed(trimmed);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    onSave({ nickname: trimmed, countryCode, hasCustomNickname: true });
  };

  return (
    <div
      className="modal-backdrop"
      onClick={() => onClose?.()}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(4, 8, 18, 0.78)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
        zIndex: 175,
      }}
    >
      <form
        className="modal-card"
        data-testid="nickname-modal"
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 356,
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 54px rgba(0,0,0,0.44)`,
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          position: 'relative',
        }}
      >
        {onClose && (
          <button
            type="button"
            className="tactile-btn"
            data-testid="nickname-close-btn"
            onClick={onClose}
            aria-label={t('common.close')}
            style={{
              position: 'absolute',
              top: 12,
              right: 12,
              width: 32,
              height: 32,
              borderRadius: 10,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              fontSize: 18,
              fontWeight: 800,
              color: theme.text.primary,
              lineHeight: 1,
            }}
          >
            ×
          </button>
        )}
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 30, lineHeight: 1, marginBottom: 6 }}>🎮</div>
          <h2 style={{ fontSize: 20, fontWeight: 900, color: theme.text.primary }}>
            {t('nickname.title')}
          </h2>
          <p style={{ fontSize: 12, fontWeight: 600, color: theme.text.secondary, marginTop: 4 }}>
            {t('nickname.subtitle')}
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: theme.text.secondary }}>
              {t('nickname.placeholder')}
            </span>
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 800,
                color: isValid ? theme.text.success : theme.text.muted,
              }}
            >
              {trimmed.length}/16
            </span>
          </div>
          <input
            type="text"
            autoFocus
            maxLength={16}
            value={name}
            data-testid="nickname-input"
            onChange={(e) => setName(e.target.value)}
            placeholder={t('nickname.placeholder')}
            style={{
              width: '100%',
              height: 44,
              paddingInline: 12,
              borderRadius: 12,
              border: `1.5px solid ${
                trimmed.length > 0 && !isValid ? theme.text.danger : theme.surface.panelBorder
              }`,
              backgroundColor: theme.shell.cardTop,
              color: theme.text.primary,
              fontSize: 14,
              fontWeight: 800,
              outline: 'none',
            }}
          />
          {isTooShort && (
            <span style={{ fontSize: 10.5, fontWeight: 700, color: theme.text.danger }}>
              {t('nickname.minLenError')}
            </span>
          )}
          {isBlocked && (
            <span style={{ fontSize: 10.5, fontWeight: 700, color: theme.text.danger }}>
              {t('nickname.invalidError')}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 800, color: theme.text.secondary }}>
            {t('nickname.countryLabel')}
          </span>
          <div
            className="level-grid-scroll"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 6,
              maxHeight: 152,
              overflowY: 'auto',
              paddingRight: 2,
            }}
          >
            {COUNTRY_LIST.map((c) => {
              const active = countryCode === c.code;
              return (
                <button
                  key={c.code}
                  type="button"
                  data-nickname-country={c.code}
                  onClick={() => setCountryCode(c.code)}
                  className="tactile-btn"
                  style={{
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: active ? theme.text.accent : theme.surface.button,
                    border: `1.5px solid ${active ? theme.text.accent : theme.surface.panelBorder}`,
                    color: active ? '#FFFFFF' : theme.text.primary,
                    fontSize: 11,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                  }}
                >
                  <span style={{ fontSize: 14 }}>{c.flag}</span>
                  <span>{c.code}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="tactile-btn"
          data-testid="nickname-save-btn"
          disabled={!isValid}
          style={{
            width: '100%',
            height: 46,
            marginTop: 4,
            borderRadius: 14,
            background: isValid
              ? `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`
              : theme.surface.buttonDisabled,
            boxShadow: isValid ? `0 4px 0 ${theme.shell.primaryCtaLip}` : 'none',
            color: isValid ? theme.shell.primaryCtaText : theme.text.muted,
            fontSize: 14,
            fontWeight: 900,
            cursor: isValid ? 'pointer' : 'not-allowed',
          }}
        >
          {t('nickname.saveBtn')}
        </button>
      </form>
    </div>
  );
}
