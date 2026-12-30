import { useEffect, useState } from 'react';
import { APP_VERSION } from '../utils/appVersion';
import { useEasySecretAdminTrigger } from '../utils/secretAdminTrigger';
import type { ThemeDefinition } from '../core/ThemeConfig';
import {
  getCurrentAdminSession,
  signInAdmin,
  signOutAdmin,
  type AdminSession,
} from '../services/adminService';
import { useI18n } from '../i18n';
import { AdminOverviewTab } from './admin/AdminOverviewTab';
import { AdminPlayersTab } from './admin/AdminPlayersTab';
import { AdminAnnouncementsTab } from './admin/AdminAnnouncementsTab';
import { AdminKeysTab } from './admin/AdminKeysTab';
import { AdminManagersTab } from './admin/AdminManagersTab';

type AdminTab = 'overview' | 'players' | 'announcements' | 'keys' | 'admins';

export function useSecretTapTrigger(
  onTrigger: () => void,
  requiredTaps = 3,
  windowMs = 15000
): () => void {
  const { onClick } = useEasySecretAdminTrigger(onTrigger);
  void requiredTaps;
  void windowMs;
  return onClick;
}

interface AdminPanelModalProps {
  theme: ThemeDefinition;
  unlockAllLevels?: boolean;
  onToggleUnlockAllLevels?: (next: boolean) => void;
  onClose: () => void;
}

export function AdminPanelModal({
  theme,
  unlockAllLevels = false,
  onToggleUnlockAllLevels,
  onClose,
}: AdminPanelModalProps) {
  const { t } = useI18n();
  const [session, setSession] = useState<AdminSession | null>(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<AdminTab>('overview');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void getCurrentAdminSession().then((s) => {
      if (!alive) return;
      setSession(s);
      setChecking(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !email.trim() || !password) return;
    setBusy(true);
    setErrorKey(null);
    setErrorDetail(null);
    const res = await signInAdmin(email, password);
    setBusy(false);
    if (!res.ok) {
      setErrorKey(`admin.err.${res.error}`);
      setErrorDetail(res.error === 'generic' && res.detail ? res.detail : null);
      return;
    }
    setPassword('');
    setSession(res.session);
  };

  const handleSignOut = async () => {
    setBusy(true);
    await signOutAdmin();
    setBusy(false);
    setSession(null);
    onClose();
  };

  const isAuthView = !session;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(4, 8, 18, 0.82)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        zIndex: 180,
      }}
    >
      <div
        className="modal-card"
        data-testid={isAuthView ? 'admin-login-modal' : 'admin-panel-modal'}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: isAuthView ? 350 : 386,
          height: isAuthView ? 'auto' : '86dvh',
          maxHeight: '90dvh',
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 54px rgba(0,0,0,0.48)`,
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexShrink: 0 }}>
          <div style={{ minWidth: 0 }}>
            <h2 style={{ fontSize: 17.5, fontWeight: 900, color: theme.text.primary }}>
              🛡️ {isAuthView ? t('admin.loginTitle') : t('admin.panelTitle')}
            </h2>
            {session && (
              <div style={{ fontSize: 10, fontWeight: 700, color: theme.text.secondary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {session.email} {session.isFounder ? `· ${t('admin.founder')}` : ''} · v{APP_VERSION}
              </div>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {session && (
              <button
                type="button"
                className="tactile-btn"
                onClick={handleSignOut}
                disabled={busy}
                style={{
                  height: 30,
                  paddingInline: 9,
                  borderRadius: 9,
                  backgroundColor: '#FEECEC',
                  border: '1px solid #F3B6B8',
                  color: '#B91C1C',
                  fontSize: 10.5,
                  fontWeight: 900,
                }}
              >
                {t('admin.signOut')}
              </button>
            )}
            <button
              type="button"
              className="tactile-btn"
              data-testid="admin-close-btn"
              onClick={onClose}
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                backgroundColor: theme.surface.button,
                border: `1px solid ${theme.surface.panelBorder}`,
                fontSize: 18,
                fontWeight: 800,
                color: theme.text.primary,
              }}
            >
              ×
            </button>
          </div>
        </div>

        {checking ? (
          <div style={{ padding: 24, textAlign: 'center', fontSize: 12.5, fontWeight: 700, color: theme.text.secondary }}>
            {t('lb.loading')}
          </div>
        ) : isAuthView ? (
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              data-testid="admin-email-input"
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('admin.email')}
              style={{
                height: 42,
                paddingInline: 11,
                borderRadius: 11,
                border: `1px solid ${theme.surface.panelBorder}`,
                backgroundColor: theme.shell.cardTop,
                color: theme.text.primary,
                fontSize: 13,
                fontWeight: 700,
                outline: 'none',
              }}
            />
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              data-testid="admin-password-input"
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('admin.password')}
              style={{
                height: 42,
                paddingInline: 11,
                borderRadius: 11,
                border: `1px solid ${theme.surface.panelBorder}`,
                backgroundColor: theme.shell.cardTop,
                color: theme.text.primary,
                fontSize: 13,
                fontWeight: 700,
                outline: 'none',
              }}
            />
            {errorKey && (
              <div
                data-testid="admin-login-error"
                style={{
                  padding: '7px 10px',
                  borderRadius: 9,
                  backgroundColor: theme.isDark ? 'rgba(229,72,77,0.2)' : '#FEECEC',
                  border: `1px solid ${theme.text.danger}`,
                  color: theme.isDark ? '#FCA5A5' : '#B91C1C',
                  fontSize: 11.5,
                  fontWeight: 800,
                  textAlign: 'center',
                }}
              >
                {t(errorKey)}
                {errorDetail ? ` (${errorDetail})` : ''}
              </div>
            )}
            <button
              type="submit"
              className="tactile-btn"
              data-testid="admin-login-submit"
              disabled={busy}
              style={{
                height: 42,
                borderRadius: 12,
                background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
                color: theme.shell.primaryCtaText,
                fontSize: 13,
                fontWeight: 900,
              }}
            >
              {busy ? '...' : t('admin.loginBtn')}
            </button>
          </form>
        ) : (
          <>
            {!session.emailVerified && (
              <div
                data-testid="admin-email-unverified-warn"
                style={{
                  padding: '7px 10px',
                  borderRadius: 10,
                  backgroundColor: theme.isDark ? 'rgba(245,158,11,0.2)' : '#FEF3C7',
                  border: '1.5px solid #F59E0B',
                  color: theme.isDark ? '#FDE68A' : '#92400E',
                  fontSize: 11,
                  fontWeight: 800,
                  lineHeight: 1.35,
                  flexShrink: 0,
                }}
              >
                ⚠️ {t('admin.warn.emailUnverified')}
              </div>
            )}

            {/* Admin-Only Local Test Switch (never visible to normal players, defaults false) */}
            {onToggleUnlockAllLevels && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '8px 11px',
                  borderRadius: 11,
                  backgroundColor: unlockAllLevels
                    ? theme.isDark ? 'rgba(245,158,11,0.2)' : '#FEF3C7'
                    : theme.surface.button,
                  border: `1.5px solid ${unlockAllLevels ? '#F59E0B' : theme.surface.panelBorder}`,
                  flexShrink: 0,
                }}
              >
                <span style={{ fontSize: 11.5, fontWeight: 900, color: theme.text.primary }}>
                  🔓 {t('admin.unlockAllLevels')}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={unlockAllLevels}
                  data-testid="admin-unlock-all-toggle"
                  onClick={() => onToggleUnlockAllLevels(!unlockAllLevels)}
                  style={{
                    width: 44,
                    height: 24,
                    borderRadius: 999,
                    backgroundColor: unlockAllLevels ? '#10B981' : theme.board.cavityBg,
                    padding: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: unlockAllLevels ? 'flex-end' : 'flex-start',
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      backgroundColor: '#FFFFFF',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
                    }}
                  />
                </button>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                gap: 4,
                backgroundColor: theme.surface.button,
                padding: 3,
                borderRadius: 11,
                flexShrink: 0,
                overflowX: 'auto',
              }}
            >
              {[
                { id: 'overview' as const, label: t('admin.tabOverview') },
                { id: 'players' as const, label: t('admin.tabPlayers') },
                { id: 'announcements' as const, label: t('admin.tabAnn') },
                { id: 'keys' as const, label: t('admin.tabKeys') },
                ...(session.isFounder ? [{ id: 'admins' as const, label: t('admin.tabAdmins') }] : []),
              ].map((tb) => (
                <button
                  key={tb.id}
                  type="button"
                  data-testid={`admin-tab-${tb.id}`}
                  onClick={() => setTab(tb.id)}
                  style={{
                    flex: '1 0 auto',
                    height: 31,
                    paddingInline: 8,
                    borderRadius: 8,
                    backgroundColor: tab === tb.id ? theme.shell.cardBg : 'transparent',
                    color: tab === tb.id ? theme.text.primary : theme.text.secondary,
                    fontSize: 10.5,
                    fontWeight: tab === tb.id ? 900 : 700,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {tb.label}
                </button>
              ))}
            </div>

            <div className="level-grid-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: 2 }}>
              {tab === 'overview' && <AdminOverviewTab theme={theme} />}
              {tab === 'players' && <AdminPlayersTab theme={theme} />}
              {tab === 'announcements' && <AdminAnnouncementsTab theme={theme} />}
              {tab === 'keys' && <AdminKeysTab theme={theme} />}
              {tab === 'admins' && session.isFounder && <AdminManagersTab theme={theme} />}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
