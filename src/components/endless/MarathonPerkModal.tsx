import type { ThemeDefinition } from '../../core/ThemeConfig';
import type { MarathonPerkId } from '../../core/endlessModes/vaultMarathonEngine';
import { useI18n } from '../../i18n';

interface MarathonPerkModalProps {
  theme: ThemeDefinition;
  choices: [MarathonPerkId, MarathonPerkId];
  onSelect: (perk: MarathonPerkId) => void;
}

const PERK_STYLE: Record<MarathonPerkId, { icon: string; accent: string }> = {
  instant_moves: { icon: '⚡', accent: '#0EA5B7' },
  bonus_per_vault: { icon: '➕', accent: '#10B981' },
  mult_boost: { icon: '✖', accent: '#F59E0B' },
  free_override: { icon: '🔨', accent: '#8B5CF6' },
};

export function MarathonPerkModal({
  theme,
  choices,
  onSelect,
}: MarathonPerkModalProps) {
  const { t } = useI18n();

  return (
    <div
      data-testid="marathon-perk-modal"
      className="modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="modal-card"
        style={{
          width: '100%',
          maxWidth: 356,
          borderRadius: 22,
          padding: '18px 16px',
          backgroundColor: theme.shell.cardBg,
          border: `1.5px solid ${theme.surface.panelBorder}`,
          boxShadow: '0 22px 44px rgba(0,0,0,0.34)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 18, fontWeight: 900, color: theme.text.primary }}>
            {t('marathon.perkTitle')}
          </div>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: theme.text.secondary, marginTop: 3 }}>
            {t('marathon.perkSub')}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {choices.map((perk) => {
            const st = PERK_STYLE[perk];
            return (
              <button
                key={perk}
                type="button"
                data-testid={`marathon-perk-card-${perk}`}
                className="tactile-btn"
                onClick={() => onSelect(perk)}
                style={{
                  borderRadius: 16,
                  padding: '14px 10px',
                  backgroundColor: theme.isDark ? 'rgba(15,23,42,0.72)' : '#F8FAFC',
                  border: `2px solid ${st.accent}`,
                  boxShadow: `0 4px 0 ${st.accent}AA, 0 8px 18px rgba(0,0,0,0.12)`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: 6,
                }}
              >
                <span
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: `${st.accent}22`,
                    border: `1.5px solid ${st.accent}`,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                  }}
                >
                  {st.icon}
                </span>
                <span style={{ fontSize: 13, fontWeight: 900, color: theme.text.primary, lineHeight: 1.2 }}>
                  {t(`marathon.perk.${perk}.t`)}
                </span>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: theme.text.secondary, lineHeight: 1.25 }}>
                  {t(`marathon.perk.${perk}.d`)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
