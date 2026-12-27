import { useEffect, useState } from 'react';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import {
  createAnnouncement,
  deleteAnnouncement,
  listAnnouncementsAdmin,
} from '../../services/adminService';
import type { AnnouncementRecord } from '../../services/firebaseService';
import { useI18n } from '../../i18n';

export function AdminAnnouncementsTab({ theme }: { theme: ThemeDefinition }) {
  const { t } = useI18n();
  const [items, setItems] = useState<AnnouncementRecord[]>([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [coins, setCoins] = useState(0);
  const [gems, setGems] = useState(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const load = async () => {
    try {
      setItems(await listAnnouncementsAdmin());
    } catch {
      setStatus(t('admin.err.generic'));
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim() || busy) return;
    setBusy(true);
    setStatus(null);
    try {
      await createAnnouncement({
        title,
        message,
        rewardCoins: coins,
        rewardGems: gems,
      });
      setTitle('');
      setMessage('');
      setCoins(0);
      setGems(0);
      setStatus(t('admin.sent'));
      await load();
    } catch {
      setStatus(t('admin.err.generic'));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAnnouncement(id);
      setItems((prev) => prev.filter((x) => x.id !== id));
    } catch {
      setStatus(t('admin.err.generic'));
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '8px 10px',
    borderRadius: 10,
    border: `1px solid ${theme.surface.panelBorder}`,
    backgroundColor: theme.shell.cardTop,
    color: theme.text.primary,
    fontSize: 12,
    fontWeight: 700,
    boxSizing: 'border-box',
    outline: 'none',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 7, padding: 11, borderRadius: 14, backgroundColor: theme.surface.panel, border: `1px solid ${theme.surface.panelBorder}` }}>
        <input
          type="text"
          maxLength={120}
          placeholder={t('admin.annTitle')}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={inputStyle}
        />
        <textarea
          rows={3}
          maxLength={1000}
          placeholder={t('admin.annMsg')}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }}
        />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <label style={{ fontSize: 10, fontWeight: 800, color: theme.text.secondary, display: 'flex', flexDirection: 'column', gap: 3 }}>
            ● {t('admin.coins')}
            <input type="number" min={0} max={1000000} value={coins} onChange={(e) => setCoins(Number(e.target.value) || 0)} style={inputStyle} />
          </label>
          <label style={{ fontSize: 10, fontWeight: 800, color: theme.text.secondary, display: 'flex', flexDirection: 'column', gap: 3 }}>
            💎 {t('admin.gems')}
            <input type="number" min={0} max={100000} value={gems} onChange={(e) => setGems(Number(e.target.value) || 0)} style={inputStyle} />
          </label>
        </div>
        <button
          type="submit"
          className="tactile-btn"
          disabled={busy || !title.trim() || !message.trim()}
          style={{
            height: 38,
            borderRadius: 11,
            background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
            color: theme.shell.primaryCtaText,
            fontSize: 12,
            fontWeight: 900,
          }}
        >
          {busy ? '...' : t('admin.sendAll')}
        </button>
        {status && <div style={{ fontSize: 11, fontWeight: 800, color: theme.text.success, textAlign: 'center' }}>{status}</div>}
      </form>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {items.map((a) => (
          <div key={a.id} style={{ padding: 10, borderRadius: 12, backgroundColor: theme.shell.cardTop, border: `1px solid ${theme.surface.panelBorder}`, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 900, color: theme.text.primary, wordBreak: 'break-word' }}>{a.title}</div>
              <div style={{ fontSize: 11, color: theme.text.secondary, marginTop: 2, wordBreak: 'break-word' }}>{a.message}</div>
              {(a.rewardCoins > 0 || a.rewardGems > 0) && (
                <div style={{ fontSize: 10, fontWeight: 900, color: theme.text.accent, marginTop: 4 }}>
                  {a.rewardCoins > 0 ? `+${a.rewardCoins} ● ` : ''}
                  {a.rewardGems > 0 ? `+${a.rewardGems} 💎` : ''}
                </div>
              )}
            </div>
            <button
              type="button"
              className="tactile-btn"
              onClick={() => void handleDelete(a.id)}
              style={{
                height: 28,
                paddingInline: 8,
                borderRadius: 8,
                backgroundColor: '#FEECEC',
                border: '1px solid #F3B6B8',
                color: '#B91C1C',
                fontSize: 10.5,
                fontWeight: 900,
                flexShrink: 0,
              }}
            >
              {t('admin.delete')}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
