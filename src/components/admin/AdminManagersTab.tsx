import { useEffect, useState } from 'react';
import { getAdminFirebaseAuth } from '../../services/firebaseService';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import {
  addAdmin,
  listAdmins,
  removeAdmin,
  type AdminRecord,
} from '../../services/adminService';
import { useI18n } from '../../i18n';

export function AdminManagersTab({ theme }: { theme: ThemeDefinition }) {
  const { t } = useI18n();
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  const handleCopyEmail = async (addr: string) => {
    try {
      await navigator.clipboard.writeText(addr);
      setCopiedEmail(addr);
      window.setTimeout(() => setCopiedEmail((c) => (c === addr ? null : c)), 1400);
    } catch {
      // Ignore
    }
  };

  const load = async () => {
    try {
      setAdmins(await listAdmins());
    } catch {
      setStatus(t('admin.err.generic'));
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || busy) return;
    setBusy(true);
    setStatus(null);
    try {
      await addAdmin(email);
      setEmail('');
      setStatus(t('admin.adminAdded'));
      await load();
    } catch {
      setStatus(t('admin.err.generic'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ padding: 10, borderRadius: 12, backgroundColor: theme.isDark ? 'rgba(245,166,35,0.16)' : '#FFFBEB', border: `1px solid ${theme.mechanics.starFilled}` }}>
        <div style={{ fontSize: 10, fontWeight: 900, color: theme.mechanics.coinGold }}>{t('admin.founder')}</div>
        <div style={{ fontSize: 12, fontWeight: 800, color: theme.text.primary, wordBreak: 'break-all' }}>{getAdminFirebaseAuth()?.currentUser?.email ?? 'custom-claim: founder'}</div>
      </div>

      <form onSubmit={handleAdd} style={{ display: 'flex', gap: 6 }}>
        <input
          type="email"
          required
          placeholder={t('admin.email')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{
            flex: 1,
            height: 36,
            paddingInline: 10,
            borderRadius: 10,
            border: `1px solid ${theme.surface.panelBorder}`,
            backgroundColor: theme.shell.cardTop,
            color: theme.text.primary,
            fontSize: 12,
            fontWeight: 700,
            outline: 'none',
          }}
        />
        <button
          type="submit"
          className="tactile-btn"
          disabled={busy}
          style={{
            height: 36,
            paddingInline: 12,
            borderRadius: 10,
            background: theme.mechanics.ledActive,
            color: '#FFFFFF',
            fontSize: 11.5,
            fontWeight: 900,
            whiteSpace: 'nowrap',
          }}
        >
          {t('admin.addAdmin')}
        </button>
      </form>
      {status && <div style={{ fontSize: 11, fontWeight: 800, color: theme.text.success, textAlign: 'center' }}>{status}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {admins.map((a) => (
          <div key={a.email} style={{ padding: '9px 11px', borderRadius: 12, backgroundColor: theme.shell.cardTop, border: `1px solid ${theme.surface.panelBorder}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 800, color: theme.text.primary, wordBreak: 'break-all', flex: 1 }}>{a.email}</span>
            <button
              type="button"
              className="tactile-btn"
              onClick={() => void handleCopyEmail(a.email)}
              style={{
                height: 28,
                paddingInline: 8,
                borderRadius: 8,
                backgroundColor: theme.surface.button,
                border: `1px solid ${theme.surface.panelBorder}`,
                color: theme.text.primary,
                fontSize: 10,
                fontWeight: 900,
                flexShrink: 0,
              }}
            >
              {copiedEmail === a.email ? t('admin.copied') : t('admin.copy')}
            </button>
            <button
              type="button"
              className="tactile-btn"
              onClick={() => void removeAdmin(a.email).then(load)}
              style={{
                height: 28,
                paddingInline: 9,
                borderRadius: 8,
                backgroundColor: '#FEECEC',
                border: '1px solid #F3B6B8',
                color: '#B91C1C',
                fontSize: 10.5,
                fontWeight: 900,
                flexShrink: 0,
              }}
            >
              {t('admin.remove')}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
