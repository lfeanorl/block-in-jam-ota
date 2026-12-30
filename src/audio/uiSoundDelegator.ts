import { soundEngine } from './SoundEngine';

const IGNORED_BOARD_SELECTOR =
  '[data-testid="campaign-board-stage"], [data-testid="ct-board-frame"], [data-testid="endless-board"], [data-no-ui-sound="true"]';

const BACK_PATTERN = /(close|back|cancel|exit|dismiss|forfeit|finish|pause|later|[-_]home([-_]|$))/i;
const CONFIRM_PATTERN = /(play|next|start|submit|save|claim|buy|unlock|confirm|retry|restart|continue|resume|redeem|download)/i;

/**
 * Single capture-phase click delegator for consistent UI audio across all screens & modals.
 * Skips disabled controls, board interaction layers, and elements marked `data-no-ui-sound="true"`.
 */
export function installUiSoundDelegator(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const onClick = (ev: MouseEvent) => {
    const target = ev.target;
    if (!(target instanceof Element)) return;
    if (target.closest(IGNORED_BOARD_SELECTOR)) return;

    const btn = target.closest('button, [role="button"]') as HTMLElement | null;
    if (!btn) return;
    if (btn instanceof HTMLButtonElement && btn.disabled) return;
    if (btn.getAttribute('aria-disabled') === 'true') return;
    if (btn.dataset.noUiSound === 'true') return;

    const explicit = btn.dataset.uiSound;
    if (explicit === 'confirm') {
      soundEngine.playUiConfirm();
      return;
    }
    if (explicit === 'back') {
      soundEngine.playUiBack();
      return;
    }
    if (explicit === 'click') {
      soundEngine.playUiClick();
      return;
    }

    const testId = btn.dataset.testid ?? '';
    if (BACK_PATTERN.test(testId)) {
      soundEngine.playUiBack();
      return;
    }
    if (CONFIRM_PATTERN.test(testId) || (btn instanceof HTMLButtonElement && btn.type === 'submit')) {
      soundEngine.playUiConfirm();
      return;
    }
    soundEngine.playUiClick();
  };

  document.addEventListener('click', onClick, true);
  return () => {
    document.removeEventListener('click', onClick, true);
  };
}
