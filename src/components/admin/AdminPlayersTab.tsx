import { useEffect, useMemo, useState } from 'react';
import { getCountryInfo } from '../../core/LeaderboardService';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import {
  deleteLeaderboardPlayerAdmin,
  listLeaderboardPlayersAdmin,
  resetLeaderboardScoreAdmin,
  type AdminPlayerRecord,
} from '../../services/adminStatsService';
import { useI18n } from '../../i18n';

export function AdminPlayersTab({ theme }: { theme: ThemeDefinition }) {
  const { t, lang } = useI18n();
  const [players, setPlayers] = useState<AdminPlayerRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setPlayers(await listLeaderboardPlayersAdmin(200));
    } catch {
      setStatus(t('admin.err.generic'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return players;
    return players.filter(
      (p) => p.name.toLowerCase().includes(q) || p.country.toLowerCase().includes(q)
    );
  }, [players, search]);

  const handleReset = async (uid: string) => {
    setBusyUid(uid);
    setStatus(null);
    try {
      await resetLeaderboardScoreAdmin(uid);
      setPlayers((prev) => prev.map((p) => (p.uid === uid ? { ...p, score: 0 } : p)));
      setStatus(t('admin.scoreResetDone'));
    } catch {
      setStatus(t('admin.err.generic'));
    } finally {
      setBusyUid(null);
    }
  };

  const handleDelete = async (uid: string) => {
    setBusyUid(uid);
    setStatus(null);
    try {
      await deleteLeaderboardPlayerAdmin(uid);
      setPlayers((prev) => prev.filter((p) => p.uid !== uid));
      setStatus(t('admin.playerDeleted'));
    } catch {
      setStatus(t('admin.err.generic'));
    } finally {
      setBusyUid(null);
    }
  };

  const fmtTime = (ms: number) => {
    try {
      return new Intl.DateTimeFormat(lang, {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ms));
    } catch {
      return '';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
      <div style={{ display: 'flex', gap: 6 }}>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('admin.searchPlayer')}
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
          type="button"
          className="tactile-btn"
          onClick={() => void load()}
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            backgroundColor: theme.surface.button,
            border: `1px solid ${theme.surface.panelBorder}`,
            fontSize: 14,
          }}
          aria-label={t('admin.refresh')}
        >
          🔄
        </button>
      </div>

      {status && (
        <div style={{ fontSize: 11, fontWeight: 800, color: theme.text.accent, textAlign: 'center' }}>
          {status}
        </div>
      )}

      {loading ? (
        <div style={{ padding: 20, textAlign: 'center', fontSize: 12, fontWeight: 700, color: theme.text.secondary }}>
          {t('lb.loading')}
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: 20, textAlign: 'center', fontSize: 12, fontWeight: 700, color: theme.text.secondary }}>
          {t('admin.noPlayers')}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {filtered.map((p, idx) => {
            const c = getCountryInfo(p.country);
            const isBusy = busyUid === p.uid;
            return (
              <div
                key={p.uid}
                style={{
                  padding: '9px 10px',
                  borderRadius: 12,
                  backgroundColor: theme.shell.cardTop,
                  border: `1px solid ${theme.surface.panelBorder}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 900, color: theme.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    #{idx + 1} {c.flag} {p.name}
                  </div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: theme.text.secondary, marginTop: 2 }}>
                    <span style={{ color: theme.text.accent, fontWeight: 900 }}>
                      {p.score.toLocaleString(lang)}
                    </span>{' '}
                    · {c.code} · {fmtTime(p.updatedAtMs)}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                  <button
                    type="button"
                    className="tactile-btn"
                    disabled={isBusy || p.score === 0}
                    onClick={() => void handleReset(p.uid)}
                    style={{
                      height: 28,
                      paddingInline: 8,
                      borderRadius: 8,
                      backgroundColor: theme.isDark ? 'rgba(245,158,11,0.2)' : '#FFFBEB',
                      border: '1px solid #F59E0B',
                      color: theme.isDark ? '#FCD34D' : '#B45309',
                      fontSize: 10,
                      fontWeight: 900,
                      opacity: p.score === 0 ? 0.45 : 1,
                    }}
                  >
                    {t('admin.resetScore')}
                  </button>
                  <button
                    type="button"
                    className="tactile-btn"
                    disabled={isBusy}
                    onClick={() => void handleDelete(p.uid)}
                    style={{
                      height: 28,
                      paddingInline: 8,
                      borderRadius: 8,
                      backgroundColor: '#FEECEC',
                      border: '1px solid #F3B6B8',
                      color: '#B91C1C',
                      fontSize: 10,
                      fontWeight: 900,
                    }}
                  >
                    {t('admin.delete')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
