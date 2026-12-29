import { useEffect, useState } from 'react';
import {
  COUNTRY_LIST,
  DEFAULT_NICKNAME_KEY,
  fetchLeaderboard,
  getCountryInfo,
  isNicknameAllowed,
  isPlaceholderNickname,
  sanitizeNickname,
  type LeaderboardResult,
  type LeaderboardScope,
  type PlayerProfile,
} from '../core/LeaderboardService';
import {
  PROFILE_FRAME_CATALOG,
  getProfileFrameMeta,
  type ProfileFrameId,
} from '../core/CosmeticRegistry';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { useI18n } from '../i18n';
import { AccountLinkCard } from './AccountLinkCard';
import { LeaderboardLeagueTab } from './LeaderboardLeagueTab';
import type { PendingLeagueReward } from '../core/leagues/leagueService';

interface LeaderboardModalProps {
  theme: ThemeDefinition;
  profile: PlayerProfile;
  activeFrameId: ProfileFrameId;
  ownedFrames: ProfileFrameId[];
  endlessHighScore: number;
  onSaveProfile: (next: PlayerProfile, frameId: ProfileFrameId) => void;
  onClaimLeagueReward?: (reward: PendingLeagueReward) => void;
  onAccountDataChanged?: () => void;
  onClose: () => void;
}

function AvatarBadge({
  nickname,
  frameId,
  size = 36,
}: {
  nickname: string;
  frameId: ProfileFrameId;
  size?: number;
}) {
  const frame = getProfileFrameMeta(frameId);
  const initial = (nickname.trim()[0] ?? 'P').toUpperCase();
  return (
    <div
      className={frame.animatedClass}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        border: frame.border,
        boxShadow: frame.shadow,
        backgroundColor: '#1E293B',
        color: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: Math.round(size * 0.42),
        fontWeight: 900,
        position: 'relative',
        flexShrink: 0,
      }}
    >
      {initial}
      {frame.badge && (
        <span
          style={{
            position: 'absolute',
            top: -8,
            fontSize: 11,
            lineHeight: 1,
          }}
        >
          {frame.badge}
        </span>
      )}
    </div>
  );
}

export function LeaderboardModal({
  theme,
  profile,
  activeFrameId,
  ownedFrames,
  endlessHighScore,
  onSaveProfile,
  onClaimLeagueReward,
  onAccountDataChanged,
  onClose,
}: LeaderboardModalProps) {
  const { t, lang } = useI18n();
  const [scope, setScope] = useState<LeaderboardScope | 'league'>('global');
  const [data, setData] = useState<LeaderboardResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile.nickname);
  const [draftCountry, setDraftCountry] = useState(profile.countryCode);
  const [draftFrame, setDraftFrame] = useState<ProfileFrameId>(activeFrameId);
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    if (scope === 'league') return undefined;
    let alive = true;
    setLoading(true);
    fetchLeaderboard(scope, profile, activeFrameId, endlessHighScore).then((res) => {
      if (alive) {
        setData(res);
        setLoading(false);
      }
    });
    return () => {
      alive = false;
    };
  }, [scope, profile, activeFrameId, endlessHighScore]);

  const country = getCountryInfo(profile.countryCode);
  const displayNick = isPlaceholderNickname(profile.nickname)
    ? t(DEFAULT_NICKNAME_KEY)
    : profile.nickname.trim();

  const handleOpenEdit = () => {
    setDraftName(isPlaceholderNickname(profile.nickname) ? '' : profile.nickname);
    setDraftCountry(profile.countryCode);
    setDraftFrame(activeFrameId);
    setNameError(null);
    setEditing((v) => !v);
  };

  const handleSave = () => {
    const cleaned = sanitizeNickname(draftName);
    if (cleaned.length > 0 && !isNicknameAllowed(cleaned)) {
      setNameError(cleaned.length < 3 ? t('nickname.minLenError') : t('nickname.invalidError'));
      return;
    }
    setNameError(null);
    onSaveProfile(
      {
        nickname: cleaned || t(DEFAULT_NICKNAME_KEY),
        countryCode: draftCountry,
        hasCustomNickname: Boolean(cleaned),
      },
      draftFrame
    );
    setEditing(false);
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: theme.isDark ? 'rgba(4, 8, 18, 0.78)' : 'rgba(22, 26, 34, 0.6)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        zIndex: 130,
      }}
    >
      <div
        className="modal-card"
        data-testid="leaderboard-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          width: '100%',
          maxWidth: 380,
          height: '86dvh',
          borderRadius: 24,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(0,0,0,0.42)`,
          isolation: 'isolate',
          padding: 15,
          display: 'flex',
          flexDirection: 'column',
          gap: 9,
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 900, color: theme.text.primary }}>
              {t('lb.title')}
            </h2>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: theme.text.secondary }}>
              {t('lb.sub')}
            </span>
          </div>
          <button
            type="button"
            className="tactile-btn"
            data-testid="leaderboard-close-btn"
            onClick={onClose}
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

        {/* Profile Summary & Edit Button */}
        <div
          style={{
            padding: '8px 10px',
            borderRadius: 13,
            backgroundColor: theme.shell.cardTop,
            border: `1px solid ${theme.surface.panelBorder}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
            <AvatarBadge nickname={displayNick} frameId={activeFrameId} size={34} />
            <div style={{ minWidth: 0 }}>
              <div
                data-testid="leaderboard-profile-name"
                style={{
                  fontSize: 13,
                  fontWeight: 900,
                  color: theme.text.primary,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {country.flag} {displayNick}
              </div>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: theme.text.secondary }}>
                {t('lb.best', { score: endlessHighScore.toLocaleString(lang) })}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="tactile-btn"
            data-testid="leaderboard-edit-profile-btn"
            onClick={handleOpenEdit}
            style={{
              height: 30,
              paddingInline: 9,
              borderRadius: 9,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              fontSize: 10.5,
              fontWeight: 800,
              color: theme.text.primary,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            {editing ? t('common.close') : t('lb.editProfile')}
          </button>
        </div>

        {/* Inline Edit Profile Drawer */}
        {editing && (
          <div
            data-testid="leaderboard-profile-editor"
            style={{
              padding: 11,
              borderRadius: 13,
              backgroundColor: theme.surface.panel,
              border: `1px solid ${theme.surface.panelBorder}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                maxLength={16}
                value={draftName}
                data-testid="profile-name-input"
                onChange={(e) => setDraftName(e.target.value)}
                placeholder={t('lb.nickPlaceholder')}
                style={{
                  flex: 1,
                  height: 34,
                  paddingInline: 9,
                  borderRadius: 9,
                  border: `1px solid ${theme.surface.panelBorder}`,
                  backgroundColor: theme.shell.cardTop,
                  color: theme.text.primary,
                  fontSize: 12,
                  fontWeight: 700,
                  outline: 'none',
                }}
              />
              <select
                value={draftCountry}
                data-testid="profile-country-select"
                onChange={(e) => setDraftCountry(e.target.value)}
                style={{
                  height: 34,
                  paddingInline: 6,
                  borderRadius: 9,
                  border: `1px solid ${theme.surface.panelBorder}`,
                  backgroundColor: theme.shell.cardTop,
                  color: theme.text.primary,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {COUNTRY_LIST.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {t(`country.${c.code}`)}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
              {PROFILE_FRAME_CATALOG.filter((f) => ownedFrames.includes(f.id)).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  data-profile-frame-pick={f.id}
                  onClick={() => setDraftFrame(f.id)}
                  style={{
                    padding: '4px 7px',
                    borderRadius: 9,
                    backgroundColor: draftFrame === f.id ? theme.text.accent : theme.shell.cardTop,
                    color: draftFrame === f.id ? '#FFFFFF' : theme.text.primary,
                    fontSize: 9.5,
                    fontWeight: 800,
                    whiteSpace: 'nowrap',
                    border: `1px solid ${draftFrame === f.id ? theme.text.accent : theme.surface.panelBorder}`,
                  }}
                >
                  {t(`frame.${f.id}.name`)}
                </button>
              ))}
            </div>

            {nameError && (
              <span style={{ fontSize: 10.5, fontWeight: 700, color: theme.text.danger }}>
                {nameError}
              </span>
            )}

            <button
              type="button"
              className="tactile-btn"
              data-testid="profile-save-btn"
              onClick={handleSave}
              style={{
                width: '100%',
                height: 34,
                borderRadius: 10,
                background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
                color: theme.shell.primaryCtaText,
                fontSize: 12,
                fontWeight: 900,
              }}
            >
              {t('common.save')}
            </button>

            <AccountLinkCard theme={theme} compact onDataChanged={onAccountDataChanged} />
          </div>
        )}

        {/* Scope Tabs: Global / Country / Weekly League */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 4,
            backgroundColor: theme.surface.button,
            padding: 3,
            borderRadius: 11,
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            data-testid="leaderboard-tab-global"
            onClick={() => setScope('global')}
            style={{
              height: 32,
              borderRadius: 8,
              backgroundColor: scope === 'global' ? theme.shell.cardBg : 'transparent',
              color: scope === 'global' ? theme.text.primary : theme.text.secondary,
              fontSize: 10.5,
              fontWeight: 800,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              paddingInline: 4,
            }}
          >
            {t('lb.globalTab')}
          </button>
          <button
            type="button"
            data-testid="leaderboard-tab-country"
            onClick={() => setScope('country')}
            style={{
              height: 32,
              borderRadius: 8,
              backgroundColor: scope === 'country' ? theme.shell.cardBg : 'transparent',
              color: scope === 'country' ? theme.text.primary : theme.text.secondary,
              fontSize: 10.5,
              fontWeight: 800,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              paddingInline: 4,
            }}
          >
            {t('lb.countryTab', { flag: country.flag, country: t(`country.${country.code}`) })}
          </button>
          <button
            type="button"
            data-testid="leaderboard-tab-league"
            onClick={() => setScope('league')}
            style={{
              height: 32,
              borderRadius: 8,
              backgroundColor: scope === 'league' ? theme.shell.cardBg : 'transparent',
              color: scope === 'league' ? theme.text.primary : theme.text.secondary,
              fontSize: 10.5,
              fontWeight: 800,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              paddingInline: 4,
            }}
          >
            {t('league.tab')}
          </button>
        </div>

        {/* Weekly League Tab */}
        {scope === 'league' ? (
          <LeaderboardLeagueTab
            theme={theme}
            profile={profile}
            activeFrameId={activeFrameId}
            onClaimReward={(reward) => onClaimLeagueReward?.(reward)}
          />
        ) : (
        <>
        {/* Scrollable Top 100 List */}
        <div
          className="level-grid-scroll"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
            paddingRight: 2,
          }}
        >
          {loading ? (
            <div style={{ padding: '32px 14px', textAlign: 'center', fontSize: 12.5, fontWeight: 700, color: theme.text.secondary }}>
              {t('lb.loading')}
            </div>
          ) : data?.error ? (
            <div
              data-testid="leaderboard-empty"
              style={{
                padding: '30px 14px',
                borderRadius: 16,
                backgroundColor: theme.shell.cardTop,
                border: `1px solid ${theme.surface.panelBorder}`,
                textAlign: 'center',
                fontSize: 12,
                fontWeight: 700,
                color: theme.text.secondary,
              }}
            >
              <div style={{ fontSize: 28, marginBottom: 8 }}>🌐</div>
              {t('lb.error')}
            </div>
          ) : !data || data.entries.length === 0 ? (
            <div
              data-testid="leaderboard-empty"
              style={{
                padding: '32px 16px',
                borderRadius: 16,
                backgroundColor: theme.shell.cardTop,
                border: `1px solid ${theme.surface.panelBorder}`,
                textAlign: 'center',
                fontSize: 12.5,
                fontWeight: 700,
                color: theme.text.secondary,
                lineHeight: 1.45,
              }}
            >
              <div style={{ fontSize: 30, marginBottom: 8 }}>🏆</div>
              {t('lb.empty')}
            </div>
          ) : (
            data.entries.map((entry) => {
            const medal =
              entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : null;
            const isTop3 = entry.rank <= 3;

            return (
              <div
                key={`${scope}-${entry.uid ?? entry.rank}`}
                data-lb-row={entry.rank}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 9px',
                  borderRadius: 12,
                  backgroundColor: entry.isCurrentPlayer
                    ? theme.isDark
                      ? 'rgba(240,93,35,0.22)'
                      : '#FFF2EB'
                    : isTop3
                      ? theme.isDark
                        ? 'rgba(245,166,35,0.12)'
                        : '#FFFBEB'
                      : theme.shell.cardTop,
                  border: entry.isCurrentPlayer
                    ? `1.5px solid ${theme.text.accent}`
                    : isTop3
                      ? `1px solid ${theme.mechanics.starFilled}`
                      : `1px solid ${theme.surface.panelBorder}`,
                }}
              >
                <div
                  style={{
                    width: 28,
                    textAlign: 'center',
                    fontSize: medal ? 15 : 11.5,
                    fontWeight: 900,
                    color: theme.text.secondary,
                    flexShrink: 0,
                  }}
                >
                  {medal ?? `#${entry.rank}`}
                </div>

                <AvatarBadge nickname={entry.nickname} frameId={entry.frameId} size={30} />

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: theme.text.primary,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {entry.countryFlag} {entry.nickname}
                  </div>
                </div>

                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 900,
                    color: theme.text.accent,
                    flexShrink: 0,
                  }}
                >
                  {entry.score.toLocaleString(lang)}
                </div>
              </div>
            );
          })
          )}
        </div>

        {/* Sticky Bottom "Your Rank" Bar when outside Top 100 */}
        {data && !loading && !data.isInTop100 && (
          <div
            data-testid="leaderboard-sticky-me"
            style={{
              padding: '9px 11px',
              borderRadius: 14,
              background: theme.isDark
                ? 'linear-gradient(135deg, rgba(240,93,35,0.28), rgba(14,165,183,0.18))'
                : 'linear-gradient(135deg, #FFF2EB, #E6FAFD)',
              border: `2px solid ${theme.text.accent}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <span
                data-testid="leaderboard-my-rank"
                style={{
                  fontSize: 11.5,
                  fontWeight: 900,
                  color: theme.text.accent,
                  whiteSpace: 'nowrap',
                }}
              >
                {data.playerEntry.rank > 0 && data.playerEntry.rank <= 100
                  ? `#${data.playerEntry.rank.toLocaleString(lang)}`
                  : t('lb.rankOver100')}
              </span>
              <AvatarBadge nickname={displayNick} frameId={activeFrameId} size={30} />
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 11.5,
                    fontWeight: 900,
                    color: theme.text.primary,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {country.flag} {displayNick}
                </div>
                {data.pointsToTop100 > 0 && (
                  <div
                    data-testid="leaderboard-points-to-100"
                    style={{ fontSize: 9.5, fontWeight: 800, color: theme.text.secondary }}
                  >
                    {t('lb.toTop100', { pts: data.pointsToTop100.toLocaleString(lang) })}
                  </div>
                )}
              </div>
            </div>
            <div
              style={{
                fontSize: 12.5,
                fontWeight: 900,
                color: theme.text.primary,
                flexShrink: 0,
              }}
            >
              {endlessHighScore.toLocaleString(lang)}
            </div>
          </div>
        )}
        </>
        )}
      </div>
    </div>
  );
}
