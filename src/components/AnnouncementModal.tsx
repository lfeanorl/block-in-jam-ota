import type { ThemeDefinition } from '../core/ThemeConfig';
import type { AnnouncementRecord } from '../services/firebaseService';
import { useI18n } from '../i18n';

interface AnnouncementModalProps {
  theme: ThemeDefinition;
  announcements: AnnouncementRecord[];
  seenIds: string[];
  onClaimOrMarkSeen: (ann: AnnouncementRecord) => void;
  onClose: () => void;
}

export function AnnouncementModal({
  theme,
  announcements,
  seenIds,
  onClaimOrMarkSeen,
  onClose,
}: AnnouncementModalProps) {
  const { t, lang } = useI18n();

  const formatDate = (ms: number) => {
    try {
      return new Intl.DateTimeFormat(lang, {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ms));
    } catch {
      return '';
    }
  };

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
        padding: 14,
        zIndex: 145,
      }}
    >
      <div
        className="modal-card"
        data-testid="announcement-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 368,
          maxHeight: '82dvh',
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(0,0,0,0.38)`,
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 900, color: theme.text.primary }}>
              🔔 {t('ann.title')}
            </h2>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: theme.text.secondary }}>
              {t('ann.sub')}
            </span>
          </div>
          <button
            type="button"
            className="tactile-btn"
            data-testid="announcement-close-btn"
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
            }}
          >
            ×
          </button>
        </div>

        <div
          className="level-grid-scroll"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 9,
            paddingRight: 2,
          }}
        >
          {announcements.length === 0 ? (
            <div
              data-testid="announcement-empty"
              style={{
                padding: '30px 16px',
                borderRadius: 16,
                backgroundColor: theme.shell.cardTop,
                border: `1px solid ${theme.surface.panelBorder}`,
                textAlign: 'center',
                fontSize: 12.5,
                fontWeight: 700,
                color: theme.text.secondary,
              }}
            >
              <div style={{ fontSize: 28, marginBottom: 8 }}>📭</div>
              {t('ann.empty')}
            </div>
          ) : (
            announcements.map((ann) => {
              const seen = seenIds.includes(ann.id);
              const hasReward = ann.rewardCoins > 0 || ann.rewardGems > 0;
              return (
                <article
                  key={ann.id}
                  data-announcement-id={ann.id}
                  style={{
                    padding: 12,
                    borderRadius: 15,
                    backgroundColor: seen
                      ? theme.shell.cardTop
                      : theme.isDark
                        ? 'rgba(240,93,35,0.16)'
                        : '#FFF4ED',
                    border: seen
                      ? `1px solid ${theme.surface.panelBorder}`
                      : `1.5px solid ${theme.text.accent}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 7,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 900, color: theme.text.primary, wordBreak: 'break-word' }}>
                      {ann.title}
                    </div>
                    {!seen && (
                      <span
                        style={{
                          fontSize: 9,
                          fontWeight: 900,
                          padding: '2px 6px',
                          borderRadius: 999,
                          backgroundColor: '#E5484D',
                          color: '#FFFFFF',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                        }}
                      >
                        {t('ann.newBadge')}
                      </span>
                    )}
                  </div>

                  <p style={{ fontSize: 12, fontWeight: 600, color: theme.text.secondary, lineHeight: 1.45, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {ann.message}
                  </p>

                  {hasReward && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {ann.rewardCoins > 0 && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 900,
                            padding: '3px 8px',
                            borderRadius: 8,
                            backgroundColor: theme.isDark ? 'rgba(245,166,35,0.2)' : '#FEF3C7',
                            color: theme.mechanics.coinGold,
                          }}
                        >
                          +{ann.rewardCoins} ●
                        </span>
                      )}
                      {ann.rewardGems > 0 && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 900,
                            padding: '3px 8px',
                            borderRadius: 8,
                            backgroundColor: theme.isDark ? 'rgba(14,165,183,0.22)' : '#E0F7FA',
                            color: '#0EA5B7',
                          }}
                        >
                          +{ann.rewardGems} 💎
                        </span>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 2 }}>
                    <span style={{ fontSize: 9.5, fontWeight: 700, color: theme.text.muted }}>
                      {formatDate(ann.createdAtMs)}
                    </span>

                    {!seen ? (
                      <button
                        type="button"
                        className="tactile-btn"
                        data-testid={`ann-claim-${ann.id}`}
                        onClick={() => onClaimOrMarkSeen(ann)}
                        style={{
                          height: 30,
                          paddingInline: 11,
                          borderRadius: 9,
                          background: hasReward
                            ? `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`
                            : theme.mechanics.ledActive,
                          color: '#FFFFFF',
                          fontSize: 11,
                          fontWeight: 900,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {hasReward ? t('ann.claimBtn') : t('ann.okBtn')}
                      </button>
                    ) : (
                      <span style={{ fontSize: 10, fontWeight: 800, color: theme.text.success }}>
                        {hasReward ? t('ann.claimed') : t('ann.read')}
                      </span>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
