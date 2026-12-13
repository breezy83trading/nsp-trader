import type { DayStatus } from './rules';
import type { TimeWindow } from './types';

/** Domande predefinite (scritte a mano). "@q1" = testo tradotto, altrimenti testo scritto dall'utente. */
export const DEFAULT_QUESTIONS = ['@q1', '@q2', '@q3', '@q4'];

export function questionsOf(saved: string[] | undefined): string[] {
  const q = (saved ?? []).map((s) => s.trim()).filter(Boolean);
  return q.length ? q : DEFAULT_QUESTIONS;
}

export type Answer = boolean | null;

export interface AutoChecks {
  /** finestra vietata in cui cade l'ora attuale, oppure null */
  forbidden: TimeWindow | null;
  /** weekend: mercato chiuso */
  closed?: boolean;
  day: DayStatus;
}

export type Verdict =
  | { kind: 'pending'; done: number; total: number; missing: number }
  | { kind: 'go'; done: number; total: number }
  | { kind: 'no'; done: number; total: number; noIndexes: number[] }
  | { kind: 'blocked'; done: number; total: number; reasons: { key: string; params?: Record<string, string | number> }[]; noIndexes: number[] };

/**
 * Risultato della checklist.
 * - limiti di oggi superati o orario vietato → "blocked" (si può forzare solo scrivendo un motivo)
 * - anche un NO manuale → "no"
 * - tutte SÌ → "go"
 */
export function verdict(answers: Answer[], auto: AutoChecks): Verdict {
  const timeOk = auto.forbidden === null && !auto.closed;
  const limitsOk = auto.day.allowed;
  const total = answers.length + 2;
  const done = answers.filter((a) => a === true).length + Number(timeOk) + Number(limitsOk);
  const noIndexes = answers.flatMap((a, i) => (a === false ? [i] : []));

  if (!timeOk || !limitsOk) {
    const reasons = [...auto.day.blocks];
    if (auto.closed) reasons.unshift({ key: 'block.marketClosed' });
    else if (auto.forbidden) reasons.unshift({ key: 'block.forbiddenTime', params: { start: auto.forbidden.start, end: auto.forbidden.end } });
    return { kind: 'blocked', done, total, reasons, noIndexes };
  }
  if (noIndexes.length) return { kind: 'no', done, total, noIndexes };
  const missing = answers.filter((a) => a === null).length;
  if (missing) return { kind: 'pending', done, total, missing };
  return { kind: 'go', done, total };
}

/** Il motivo per forzare deve essere scritto davvero (almeno 10 caratteri). */
export function isValidForceReason(s: string): boolean {
  return s.trim().length >= 10;
}
