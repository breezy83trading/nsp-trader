import { signal } from '@preact/signals';
import type { Direction, Timeframe } from '../../core/types';

/** Dati scritti nel calcolatore: restano anche se cambi scheda. */
export interface LotsDraft {
  marketId: string | null;
  timeframe: Timeframe | null;
  direction: Direction;
  entry: string;
  stop: string;
  tp: string;
  /** arriva dalla Checklist: true = tutti SÌ, false = regole forzate, null = checklist non fatta */
  checklistOk: boolean | null;
  forceReason: string | null;
}

export const emptyDraft = (): LotsDraft => ({
  marketId: null,
  timeframe: null,
  direction: 'BUY',
  entry: '',
  stop: '',
  tp: '',
  checklistOk: null,
  forceReason: null,
});

export const lotsDraft = signal<LotsDraft>(emptyDraft());

export function patchDraft(p: Partial<LotsDraft>) {
  lotsDraft.value = { ...lotsDraft.value, ...p };
}
