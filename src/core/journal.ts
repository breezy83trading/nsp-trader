import type { Timeframe, Trade } from './types';
import { romeMonthKey } from './time';
import { resultFromExit, rFromResult } from './trade';
import { isPositiveNumber, type Issue } from './validate';

export interface JournalFilter {
  marketId: string | null;
  timeframe: Timeframe | null;
  /** "YYYY-MM" ora di Roma */
  month: string | null;
  outcome: 'win' | 'loss' | 'open' | null;
  rules: boolean | null;
}

export const EMPTY_FILTER: JournalFilter = { marketId: null, timeframe: null, month: null, outcome: null, rules: null };

export function activeFilters(f: JournalFilter): number {
  return Object.values(f).filter((v) => v !== null).length;
}

export function filterTrades(ts: Trade[], f: JournalFilter): Trade[] {
  return ts.filter((t) => {
    if (f.marketId && t.marketId !== f.marketId) return false;
    if (f.timeframe && t.timeframe !== f.timeframe) return false;
    if (f.month && romeMonthKey(new Date(t.openedAt)) !== f.month) return false;
    if (f.rules !== null && t.rulesRespected !== f.rules) return false;
    if (f.outcome === 'open' && t.status !== 'open') return false;
    if (f.outcome === 'win' && !(t.status === 'closed' && (t.resultEur ?? 0) > 0)) return false;
    if (f.outcome === 'loss' && !(t.status === 'closed' && (t.resultEur ?? 0) < 0)) return false;
    return true;
  });
}

/** Mesi presenti nel diario, dal più recente. */
export function monthsOf(ts: Trade[]): string[] {
  return [...new Set(ts.map((t) => romeMonthKey(new Date(t.openedAt))))].sort().reverse();
}

export type CloseInput = { mode: 'exit'; exit: number | null } | { mode: 'result'; resultEur: number | null };

/** Chiude un trade dal prezzo di uscita oppure dal risultato in € (R calcolato da solo). */
export function closeTrade(t: Trade, input: CloseInput, at: Date): { ok: true; trade: Trade } | { ok: false; issue: Issue } {
  if (input.mode === 'exit') {
    if (!isPositiveNumber(input.exit)) return { ok: false, issue: { field: 'exit', key: 'err.exitRequired' } };
    const r = resultFromExit(t, input.exit);
    return {
      ok: true,
      trade: { ...t, status: 'closed', closedAt: at.toISOString(), exit: input.exit, resultEur: r.resultEur, resultR: r.resultR },
    };
  }
  if (input.resultEur === null || !Number.isFinite(input.resultEur)) return { ok: false, issue: { field: 'result', key: 'err.number' } };
  return {
    ok: true,
    trade: { ...t, status: 'closed', closedAt: at.toISOString(), exit: null, resultEur: input.resultEur, resultR: rFromResult(t, input.resultEur) },
  };
}

/** Riapre un trade chiuso per errore. */
export function reopenTrade(t: Trade): Trade {
  return { ...t, status: 'open', closedAt: null, exit: null, resultEur: null, resultR: null };
}

/** Lotti: devono essere > 0 e multipli del passo del mercato. */
export function validateLots(lots: number | null, step: number): Issue | null {
  if (!isPositiveNumber(lots)) return { field: 'lots', key: 'err.positive' };
  const k = lots / step;
  if (Math.abs(k - Math.round(k)) > 1e-6) return { field: 'lots', key: 'err.lotStep', params: { step } };
  return null;
}
