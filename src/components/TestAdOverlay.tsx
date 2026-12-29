import { useCallback, useEffect, useRef, useState } from 'react';
import type { ThemeDefinition } from '../core/ThemeConfig';
import {
  registerTestAdPresenter,
  type TestAdRequest,
  type TestAdResult,
} from '../services/adService';
import { clearBoardInteractions } from '../utils/backButtonGuard';
import { soundEngine } from '../audio/SoundEngine';
import { useI18n } from '../i18n';

interface TestAdOverlayProps {
  theme: ThemeDefinition;
}

interface ActiveSession {
  req: TestAdRequest;
  resolve: (res: TestAdResult) => void;
  startedAtMs: number;
}

export function TestAdOverlay({ theme }: TestAdOverlayProps) {
  const { t } = useI18n();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [confirmEarlyClose, setConfirmEarlyClose] = useState(false);

  const sessionRef = useRef<ActiveSession | null>(null);
  const tickRef = useRef<number | null>(null);

  const clearTick = useCallback(() => {
    if (tickRef.current !== null) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
  }, []);

  const finishSession = useCallback(
    (completed: boolean) => {
      clearTick();
      clearBoardInteractions();
      const active = sessionRef.current;
      sessionRef.current = null;
      setSession(null);
      setElapsedMs(0);
      setConfirmEarlyClose(false);
      if (active) {
        active.resolve({ completed });
      }
    },
    [clearTick]
  );

  useEffect(() => {
    const unregister = registerTestAdPresenter((req) => {
      clearTick();
      clearBoardInteractions();
      if (sessionRef.current) {
        sessionRef.current.resolve({ completed: false });
      }
      return new Promise<TestAdResult>((resolve) => {
        const next: ActiveSession = { req, resolve, startedAtMs: Date.now() };
        sessionRef.current = next;
        setElapsedMs(0);
        setConfirmEarlyClose(false);
        setSession(next);
        tickRef.current = window.setInterval(() => {
          const cur = sessionRef.current;
          if (!cur) return;
          const nextElapsed = Date.now() - cur.startedAtMs;
          const totalMs = cur.req.durationSec * 1000;
          if (nextElapsed >= totalMs) {
            setElapsedMs(totalMs);
            clearTick();
          } else {
            setElapsedMs(nextElapsed);
          }
        }, 100);
      });
    });

    return () => {
      unregister();
      clearTick();
      clearBoardInteractions();
      if (sessionRef.current) {
        const active = sessionRef.current;
        sessionRef.current = null;
        active.resolve({ completed: false });
      }
    };
  }, [clearTick]);

  if (!session) return null;

  const isRewarded = session.req.kind === 'rewarded';
  const durationMs = Math.max(1000, session.req.durationSec * 1000);
  const progressPct = Math.min(100, Math.round((elapsedMs / durationMs) * 100));
  const secondsLeft = Math.max(0, Math.ceil((durationMs - elapsedMs) / 1000));
  const ready = secondsLeft === 0;

  return (
    <div
      data-testid="test-ad-overlay"
      data-ad-kind={session.req.kind}
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 250,
        background: 'linear-gradient(165deg, #0B1220 0%, #16213A 55%, #0D1829 100%)',
        color: '#F8FAFC',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        paddingTop: 'max(16px, env(safe-area-inset-top))',
        paddingBottom: 'max(20px, env(safe-area-inset-bottom))',
        paddingLeft: 'max(18px, env(safe-area-inset-left))',
        paddingRight: 'max(18px, env(safe-area-inset-right))',
      }}
    >
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <span
          style={{
            padding: '5px 11px',
            borderRadius: 999,
            backgroundColor: isRewarded ? 'rgba(16,185,129,0.22)' : 'rgba(245,158,11,0.22)',
            border: `1.5px solid ${isRewarded ? '#10B981' : '#F59E0B'}`,
            color: isRewarded ? '#6EE7B7' : '#FCD34D',
            fontSize: 11,
            fontWeight: 900,
            letterSpacing: '0.03em',
          }}
        >
          {isRewarded ? t('ad.testRewardedBadge') : t('ad.testInterstitialBadge')}
        </span>

        {isRewarded ? (
          <button
            type="button"
            className="tactile-btn"
            data-testid="test-ad-early-close-btn"
            aria-label={t('common.close')}
            onClick={() => {
              soundEngine.playUiClick();
              if (ready) {
                soundEngine.playWinChord();
                finishSession(true);
              } else {
                setConfirmEarlyClose(true);
              }
            }}
            style={{
              width: 36,
              height: 36,
              borderRadius: 999,
              backgroundColor: 'rgba(255,255,255,0.14)',
              border: '1px solid rgba(255,255,255,0.28)',
              color: '#FFFFFF',
              fontSize: 19,
              fontWeight: 800,
              lineHeight: 1,
            }}
          >
            ×
          </button>
        ) : (
          <button
            type="button"
            className="tactile-btn"
            data-testid="test-ad-skip-btn"
            disabled={!ready}
            onClick={() => {
              if (!ready) return;
              soundEngine.playUiClick();
              finishSession(true);
            }}
            style={{
              height: 34,
              paddingInline: 12,
              borderRadius: 999,
              backgroundColor: ready ? '#F8FAFC' : 'rgba(255,255,255,0.14)',
              color: ready ? '#0F172A' : 'rgba(248,250,252,0.75)',
              border: '1px solid rgba(255,255,255,0.25)',
              fontSize: 11.5,
              fontWeight: 900,
              whiteSpace: 'nowrap',
            }}
          >
            {ready ? t('ad.skipClose') : t('ad.skipIn', { s: secondsLeft })}
          </button>
        )}
      </div>

      {/* Center Ad Preview Card */}
      <div
        style={{
          width: '100%',
          maxWidth: 360,
          alignSelf: 'center',
          padding: '28px 22px',
          borderRadius: 24,
          background: 'rgba(255,255,255,0.06)',
          border: '1.5px solid rgba(255,255,255,0.14)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <div
          style={{
            width: 68,
            height: 68,
            borderRadius: 20,
            background: isRewarded
              ? 'linear-gradient(145deg, #10B981, #059669)'
              : 'linear-gradient(145deg, #F59E0B, #D97706)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 30,
            boxShadow: '0 10px 24px rgba(0,0,0,0.3)',
          }}
        >
          {isRewarded ? '▶' : '★'}
        </div>

        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: '#FFFFFF' }}>
          {t('ad.testTitle')}
        </h2>

        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.45, color: 'rgba(226,232,240,0.88)' }}>
          {isRewarded ? t('ad.testDescRewarded') : t('ad.testDescInterstitial')}
        </p>

        {/* Progress Bar */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
          <div
            style={{
              width: '100%',
              height: 10,
              borderRadius: 999,
              backgroundColor: 'rgba(255,255,255,0.14)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: '100%',
                borderRadius: 999,
                background: isRewarded
                  ? 'linear-gradient(90deg, #34D399, #10B981)'
                  : 'linear-gradient(90deg, #FCD34D, #F59E0B)',
                transition: 'width 100ms linear',
              }}
            />
          </div>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#E2E8F0' }}>
            {ready
              ? isRewarded
                ? t('ad.claimAndClose')
                : t('ad.skipClose')
              : isRewarded
                ? t('ad.rewardIn', { s: secondsLeft })
                : t('ad.skipIn', { s: secondsLeft })}
          </div>
        </div>

        {confirmEarlyClose && isRewarded && !ready && (
          <div
            data-testid="test-ad-early-warn"
            style={{
              width: '100%',
              marginTop: 6,
              padding: 12,
              borderRadius: 14,
              backgroundColor: 'rgba(239,68,68,0.18)',
              border: '1.5px solid rgba(248,113,113,0.65)',
              display: 'flex',
              flexDirection: 'column',
              gap: 9,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 800, color: '#FECACA', lineHeight: 1.35 }}>
              {t('ad.earlyCloseWarn')}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => {
                  soundEngine.playUiClick();
                  setConfirmEarlyClose(false);
                }}
                style={{
                  flex: 1,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: '#10B981',
                  color: '#FFFFFF',
                  fontSize: 11.5,
                  fontWeight: 900,
                }}
              >
                {t('ad.keepWatching')}
              </button>
              <button
                type="button"
                className="tactile-btn"
                data-testid="test-ad-confirm-forfeit-btn"
                onClick={() => {
                  soundEngine.playUiClick();
                  finishSession(false);
                }}
                style={{
                  flex: 1,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontSize: 11.5,
                  fontWeight: 900,
                }}
              >
                {t('ad.closeWithoutReward')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Action */}
      <div style={{ width: '100%', maxWidth: 360, alignSelf: 'center' }}>
        {isRewarded ? (
          <button
            type="button"
            className="tactile-btn"
            data-testid="test-ad-claim-close-btn"
            disabled={!ready}
            onClick={() => {
              if (!ready) return;
              soundEngine.playWinChord();
              finishSession(true);
            }}
            style={{
              width: '100%',
              height: 48,
              borderRadius: 14,
              background: ready
                ? 'linear-gradient(180deg, #34D399, #10B981)'
                : 'rgba(255,255,255,0.12)',
              color: ready ? '#052E16' : 'rgba(248,250,252,0.65)',
              fontSize: 14,
              fontWeight: 900,
              boxShadow: ready ? '0 4px 0 #047857' : 'none',
            }}
          >
            {ready ? t('ad.claimAndClose') : t('ad.rewardIn', { s: secondsLeft })}
          </button>
        ) : (
          <div style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, color: theme.text.muted }}>
            FEANOR GAMES · Test Ad Preview
          </div>
        )}
      </div>
    </div>
  );
}
