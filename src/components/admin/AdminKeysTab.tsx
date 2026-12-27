import { useEffect, useMemo, useState } from 'react';
import { THEME_CATALOG, type ThemeDefinition, type ThemeId } from '../../core/ThemeConfig';
import {
  createGiftKey,
  generateGiftCode,
  listGiftKeys,
  normalizeGiftCode,
  revokeGiftKey,
  type GiftKeyRecord,
} from '../../services/adminService';
import { useI18n } from '../../i18n';

const LIMIT_OPTIONS = [1, 10, 100, 0] as const;

export function AdminKeysTab({ theme }: { theme: ThemeDefinition }) {
  const { t } = useI18n();
  const [keys, setKeys] = useState<GiftKeyRecord[]>([]);
  const [filter, setFilter] = useState<'all' | 'active' | 'passive'>('all');
  const [code, setCode] = useState(() => generateGiftCode());
  const [coins, setCoins] = useState(100);
  const [gems, setGems] = useState(0);
  const [undo, setUndo] = useState(0);
  const [hold, setHold] = useState(0);
  const [override, setOverride] = useState(0);
  const [hint, setHint] = useState(0);
  const [themeId, setThemeId] = useState<string>('');
  const [maxUses, setMaxUses] = useState<number>(1);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const load = async () => {
    try {
      setKeys(await listGiftKeys());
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
    if (busy) return;
    setBusy(true);
    setStatus(null);
    try {
      await createGiftKey({
        code,
        maxUses,
        rewardCoins: coins,
        rewardGems: gems,
        rewardBoosters: { undo, hold, override, hint },
        rewardThemeId: (themeId || null) as ThemeId | null,
      });
      setStatus(t('admin.keyCreated'));
      setCode(generateGiftCode());
      await load();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setStatus(msg === 'duplicate_code' ? t('admin.err.duplicate') : t('admin.err.generic'));
    } finally {
      setBusy(false);
    }
  };

  const filteredKeys = useMemo(
    () =>
      keys.filter((k) =>
        filter === 'all' ? true : filter === 'active' ? k.active : !k.active
      ),
    [keys, filter]
  );

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedCode(value);
      window.setTimeout(() => setCopiedCode((c) => (c === value ? null : c)), 1500);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    height: 32,
    paddingInline: 8,
    borderRadius: 9,
    border: `1px solid ${theme.surface.panelBorder}`,
    backgroundColor: theme.shell.cardTop,
    color: theme.text.primary,
    fontSize: 11.5,
    fontWeight: 700,
    boxSizing: 'border-box',
    outline: 'none',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 7, padding: 11, borderRadius: 14, backgroundColor: theme.surface.panel, border: `1px solid ${theme.surface.panelBorder}` }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <input
            type="text"
            value={code}
            maxLength={32}
            onChange={(e) => setCode(normalizeGiftCode(e.target.value))}
            placeholder="FEANOR2026"
            style={{ ...inputStyle, fontFamily: 'ui-monospace, monospace', fontWeight: 900 }}
          />
          <button
            type="button"
            className="tactile-btn"
            onClick={() => setCode(generateGiftCode())}
            style={{ height: 32, paddingInline: 9, borderRadius: 9, backgroundColor: theme.surface.button, border: `1px solid ${theme.surface.panelBorder}`, fontSize: 10.5, fontWeight: 900, color: theme.text.primary, whiteSpace: 'nowrap' }}
          >
            🎲 {t('admin.random')}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
          <label style={{ fontSize: 9.5, fontWeight: 800, color: theme.text.secondary }}>● {t('admin.coins')}<input type="number" min={0} value={coins} onChange={(e) => setCoins(Number(e.target.value) || 0)} style={inputStyle} /></label>
          <label style={{ fontSize: 9.5, fontWeight: 800, color: theme.text.secondary }}>💎 {t('admin.gems')}<input type="number" min={0} value={gems} onChange={(e) => setGems(Number(e.target.value) || 0)} style={inputStyle} /></label>
          <label style={{ fontSize: 9.5, fontWeight: 800, color: theme.text.secondary }}>↩ Undo<input type="number" min={0} value={undo} onChange={(e) => setUndo(Number(e.target.value) || 0)} style={inputStyle} /></label>
          <label style={{ fontSize: 9.5, fontWeight: 800, color: theme.text.secondary }}>🧲 Hold<input type="number" min={0} value={hold} onChange={(e) => setHold(Number(e.target.value) || 0)} style={inputStyle} /></label>
          <label style={{ fontSize: 9.5, fontWeight: 800, color: theme.text.secondary }}>⚡ Break<input type="number" min={0} value={override} onChange={(e) => setOverride(Number(e.target.value) || 0)} style={inputStyle} /></label>
          <label style={{ fontSize: 9.5, fontWeight: 800, color: theme.text.secondary }}>💡 Hint<input type="number" min={0} value={hint} onChange={(e) => setHint(Number(e.target.value) || 0)} style={inputStyle} /></label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 6 }}>
          <select value={themeId} onChange={(e) => setThemeId(e.target.value)} style={inputStyle}>
            <option value="">{t('admin.noTheme')}</option>
            {THEME_CATALOG.map((th) => (
              <option key={th.id} value={th.id}>🎨 {th.name}</option>
            ))}
          </select>
          <select value={maxUses} onChange={(e) => setMaxUses(Number(e.target.value))} style={inputStyle}>
            {LIMIT_OPTIONS.map((lim) => (
              <option key={lim} value={lim}>
                {lim === 0 ? t('admin.unlimited') : `${t('admin.limit')}: ${lim}`}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="tactile-btn"
          disabled={busy || code.length < 4}
          style={{
            height: 36,
            borderRadius: 10,
            background: `linear-gradient(180deg, ${theme.shell.primaryCtaStart}, ${theme.shell.primaryCtaEnd})`,
            color: theme.shell.primaryCtaText,
            fontSize: 12,
            fontWeight: 900,
          }}
        >
          {busy ? '...' : t('admin.createKey')}
        </button>
        {status && <div style={{ fontSize: 11, fontWeight: 800, color: theme.text.accent, textAlign: 'center' }}>{status}</div>}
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
        {filteredKeys.map((k) => {
          const summary = [
            k.rewardCoins > 0 ? `${k.rewardCoins}●` : '',
            k.rewardGems > 0 ? `${k.rewardGems}💎` : '',
            k.rewardBoosters.undo > 0 ? `${k.rewardBoosters.undo}↩` : '',
            k.rewardBoosters.hold > 0 ? `${k.rewardBoosters.hold}🧲` : '',
            k.rewardBoosters.override > 0 ? `${k.rewardBoosters.override}⚡` : '',
            k.rewardBoosters.hint > 0 ? `${k.rewardBoosters.hint}💡` : '',
            k.rewardThemeId ? `🎨` : '',
          ].filter(Boolean).join(' ');

          return (
            <div key={k.code} style={{ padding: 9, borderRadius: 12, backgroundColor: theme.shell.cardTop, border: `1px solid ${k.active ? theme.surface.panelBorder : theme.text.danger}`, opacity: k.active ? 1 : 0.62, display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12.5, fontWeight: 900, color: theme.text.primary }}>
                    {k.code}
                  </span>
                  <span style={{ fontSize: 8.5, fontWeight: 900, padding: '1px 5px', borderRadius: 99, backgroundColor: k.active ? 'rgba(16,185,129,0.2)' : 'rgba(229,72,77,0.18)', color: k.active ? theme.text.success : theme.text.danger }}>
                    {k.active ? t('admin.activeBadge') : t('admin.passiveBadge')}
                  </span>
                </div>
                <span style={{ fontSize: 10.5, fontWeight: 900, color: theme.text.accent }}>
                  {k.usedCount}/{k.maxUses === 0 ? '∞' : k.maxUses}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: theme.text.secondary }}>{summary || '—'}</span>
                <div style={{ display: 'flex', gap: 5 }}>
                  <button
                    type="button"
                    className="tactile-btn"
                    onClick={() => void handleCopy(k.code)}
                    style={{ height: 25, paddingInline: 8, borderRadius: 7, backgroundColor: theme.surface.button, border: `1px solid ${theme.surface.panelBorder}`, color: theme.text.primary, fontSize: 10, fontWeight: 900 }}
                  >
                    {copiedCode === k.code ? t('admin.copied') : t('admin.copy')}
                  </button>
                  {k.active && (
                    <button
                      type="button"
                      className="tactile-btn"
                      onClick={() => void revokeGiftKey(k.code).then(load)}
                      style={{ height: 25, paddingInline: 8, borderRadius: 7, backgroundColor: '#FEECEC', border: '1px solid #F3B6B8', color: '#B91C1C', fontSize: 10, fontWeight: 900 }}
                    >
                      {t('admin.revoke')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
