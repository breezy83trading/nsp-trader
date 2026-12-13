import { signal } from '@preact/signals';
import type { Direction, Timeframe } from '../../core/types';

export type GuideView =
  | { kind: 'home' }
  | { kind: 'lesson'; id: string }
  | { kind: 'anim' }
  | { kind: 'editor' }
  | { kind: 'edit'; id: string | null };

export const guideView = signal<GuideView>({ kind: 'home' });
export const guideFilter = signal<{ marketId: string | null; timeframe: Timeframe | null }>({ marketId: null, timeframe: null });
/** direzione dei grafici didattici (BUY o SELL specchiato) */
export const chartDir = signal<Direction>('BUY');
/** editor sbloccato per questa sessione (si richiude chiudendo l'app) */
export const editorUnlocked = signal(false);

export function openGuide(v: GuideView) {
  guideView.value = v;
  window.scrollTo({ top: 0 });
}
