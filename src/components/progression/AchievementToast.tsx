import { useEffect, useState } from 'react';
import { soundEngine } from '../../audio/SoundEngine';
import {
  TIER_COLORS,
  achievementStore,
  type CareerAchievementDef,
} from '../../core/progression/achievements';
import type { ThemeDefinition } from '../../core/ThemeConfig';
import { useI18n } from '../../i18n';
import { AchievementMedallion, CoinIcon, GemIcon, TrophyCupIcon } from '../art/UiIllustrationKit';

interface AchievementToastProps {
  theme: ThemeDefinition;
}

export function AchievementToast({ theme }: AchievementToastProps) {
  const { t } = useI18n();
  const [queue, setQueue] = useState<CareerAchievementDef[]>([]);
  const active = queue[0] ?? null;

  useEffect(() => {
    return achievementStore.subscribeUnlocks((def) => {
      setQueue((prev) => (prev.some((x) => x.id === def.id) ? prev : [...prev, def]));
    });
  }, []);

  useEffect(() => {
    if (!active) return;
    soundEngine.playAchievementUnlock();
    const timer = window.setTimeout(() => {
      setQueue((prev) => prev.slice(1));
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [active]);

  if (!active) return null;
  const tier = TIER_COLORS[active.tier];

  return (
    <div
      key={active.id}
      data-testid="achievement-toast"
      className="ach-toast-slide"
      style={{
        position: 'fixed',
        top: 'max(14px, env(safe-area-inset-top))',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 210,
        pointerEvents: 'none',
        width: 'calc(100% - 28px)',
        maxWidth: 356,
        padding: '10px 13px',
        borderRadius: 16,
        backgroundColor: theme.isDark ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.97)',
        border: `2px solid ${tier.border}`,
        boxShadow: `0 10px 28px rgba(0,0,0,0.34), 0 0 18px ${tier.bg}`,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <AchievementMedallion tier={active.tier} category={active.category} unlocked size={40} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 9.8,
            fontWeight: 900,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: theme.isDark ? tier.border : tier.text,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <TrophyCupIcon size={12} /> {t('ach.toastUnlocked')}
        </div>
        <div
          style={{
            fontSize: 13.5,
            fontWeight: 900,
            color: theme.text.primary,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {t(`ach.${active.id}.t`)}
        </div>
      </div>
      <div
        style={{
          fontSize: 10.5,
          fontWeight: 900,
          color: theme.text.accent,
          whiteSpace: 'nowrap',
          flexShrink: 0,
          textAlign: 'right',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 2,
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>+{active.coins} <CoinIcon size={11} /></div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>+{active.gems} <GemIcon size={11} /></div>
      </div>
    </div>
  );
}
