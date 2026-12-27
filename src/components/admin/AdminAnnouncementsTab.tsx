import { useEffect, useMemo, useState } from 'react';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import {
  createAnnouncement,
  deleteAnnouncement,
  listAnnouncementsAdmin,
} from '../../services/adminService';
import { setAnnouncementActiveAdmin } from '../../services/adminStatsService';
import type { AnnouncementRecord } from '../../services/firebaseService';
import { useI18n } from '../../i18n';

export function AdminAnnouncementsTab({ theme }: { theme: ThemeDefinition }) {
  const { t } = useI18n();
  const [items, setItems] = useState<AnnouncementRecord[]>([]);
  const [filter, setFilter] = useState<'all' | 'active' | 'passive'>('all');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [coins, setCoins] = useState(0);
  const [gems, setGems] = useState(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const filteredItems = useMemo(
    () =>
      items.filter((a) =>
        filter === 'all' ? true : filter === 'active' ? a.active : !a.active
      ),
    [items, filter]
  );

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

      <div style={{ display: 'flex', gap: 5 }}>
        {(['all', 'active', 'passive'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            style={{
              flex: 1,
              height: 28,
              borderRadius: 9,
              backgroundColor: filter === f ? theme.text.accent : theme.surface.button,
              color: filter === f ? '#FFFFFF' : theme.text.secondary,
              fontSize: 10.5,
              fontWeight: 800,
              border: `1px solid ${filter === f ? theme.text.accent : theme.surface.panelBorder}`,
            }}
          >
            {f === 'all'
              ? t('admin.filterAll')
              : f === 'active'
                ? t('admin.filterActive')
                : t('admin.filterPassive')}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {filteredItems.map((a) => (
          <div key={a.id} style={{ padding: 10, borderRadius: 12, backgroundColor: theme.shell.cardTop, border: `1px solid ${a.active ? theme.surface.panelBorder : theme.text.danger}`, opacity: a.active ? 1 : 0.72, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12.5, fontWeight: 900, color: theme.text.primary, wordBreak: 'break-word' }}>{a.title}</span>
                <span style={{ fontSize: 9, fontWeight: 900, padding: '1px 6px', borderRadius: 99, backgroundColor: a.active ? 'rgba(16,185,129,0.2)' : 'rgba(148,163,184,0.24)', color: a.active ? theme.text.success : theme.text.secondary }}>
                  {a.active ? t('admin.activeBadge') : t('admin.passiveBadge')}
                </span>
              </div>
              <div style={{ fontSize: 11, color: theme.text.secondary, marginTop: 2, wordBreak: 'break-word' }}>{a.message}</div>
              {(a.rewardCoins > 0 || a.rewardGems > 0) && (
                <div style={{ fontSize: 10, fontWeight: 900, color: theme.text.accent, marginTop: 4 }}>
                  {a.rewardCoins > 0 ? `+${a.rewardCoins} ● ` : ''}
                  {a.rewardGems > 0 ? `+${a.rewardGems} 💎` : ''}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flexShrink: 0 }}>
              <button
                type="button"
                className="tactile-btn"
                onClick={() =>
                  void setAnnouncementActiveAdmin(a.id, !a.active)
                    .then(() =>
                      setItems((prev) =>
                        prev.map((x) => (x.id === a.id ? { ...x, active: !a.active } : x))
                      )
                    )
                    .catch(() => setStatus(t('admin.err.generic')))
                }
                style={{
                  height: 25,
                  paddingInline: 8,
                  borderRadius: 7,
                  backgroundColor: theme.surface.button,
                  border: `1px solid ${theme.surface.panelBorder}`,
                  color: theme.text.primary,
                  fontSize: 9.5,
                  fontWeight: 900,
                }}
              >
                {a.active ? t('admin.deactivate') : t('admin.activate')}
              </button>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => void handleDelete(a.id)}
                style={{
                  height: 25,
                  paddingInline: 8,
                  borderRadius: 7,
                  backgroundColor: '#FEECEC',
                  border: '1px solid #F3B6B8',
                  color: '#B91C1C',
                  fontSize: 9.5,
                  fontWeight: 900,
                }}
              >
                {t('admin.delete')}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
