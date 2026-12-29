import { useEffect, useState } from 'react';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import {
  fetchAdminOverviewStats,
  type AdminOverviewStats,
} from '../../services/adminStatsService';
import { APP_VERSION } from '../../utils/appVersion';
import { useI18n } from '../../i18n';

export function AdminOverviewTab({ theme }: { theme: ThemeDefinition }) {
  const { t } = useI18n();
  const [stats, setStats] = useState<AdminOverviewStats>({
    totalPlayers: 0,
    activeKeys: 0,
    totalKeyUses: 0,
    activeAnnouncements: 0,
    appVersion: APP_VERSION,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(false);
    try {
      setStats(await fetchAdminOverviewStats());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const cards = [
    { icon: '👥', label: t('admin.totalPlayers'), value: stats.totalPlayersCapped ? '100+' : stats.totalPlayers, accent: '#38BDF8' },
    { icon: '🔑', label: t('admin.activeKeys'), value: stats.activeKeys, accent: '#10B981' },
    { icon: '🎁', label: t('admin.totalKeyUses'), value: stats.totalKeyUses, accent: '#F59E0B' },
    { icon: '📢', label: t('admin.activeAnn'), value: stats.activeAnnouncements, accent: '#A855F7' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
        {cards.map((c) => (
          <div
            key={c.label}
            style={{
              padding: 12,
              borderRadius: 14,
              backgroundColor: theme.shell.cardTop,
              border: `1.5px solid ${theme.surface.panelBorder}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 18 }}>{c.icon}</span>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: c.accent,
                  boxShadow: `0 0 8px ${c.accent}`,
                }}
              />
            </div>
            <div style={{ fontSize: 22, fontWeight: 900, color: theme.text.primary, lineHeight: 1.1 }}>
              {loading ? '…' : c.value}
            </div>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: theme.text.secondary }}>
              {c.label}
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          padding: '12px 14px',
          borderRadius: 14,
          backgroundColor: theme.shell.cardTop,
          border: `1.5px solid ${theme.surface.panelBorder}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: theme.text.secondary }}>
            {t('admin.appVersion')}
          </div>
          <div style={{ fontSize: 16, fontWeight: 900, color: theme.text.accent }}>
            BLOCK IN JAM · v{stats.appVersion}
          </div>
        </div>
        <button
          type="button"
          className="tactile-btn"
          onClick={() => void load()}
          disabled={loading}
          style={{
            height: 34,
            paddingInline: 12,
            borderRadius: 10,
            backgroundColor: theme.surface.button,
            border: `1px solid ${theme.surface.panelBorder}`,
            fontSize: 11.5,
            fontWeight: 800,
            color: theme.text.primary,
          }}
        >
          🔄 {t('admin.refresh')}
        </button>
      </div>

      {error && (
        <div style={{ fontSize: 11, fontWeight: 800, color: theme.text.danger, textAlign: 'center' }}>
          {t('admin.err.generic')}
        </div>
      )}
    </div>
  );
}
