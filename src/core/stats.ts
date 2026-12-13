import type { Trade } from './types';
import { romeDayKey, romeMonthKey, romeParts, romeWeekKey } from './time';

export interface Stats {
  count: number;
  wins: number;
  losses: number;
  winRate: number | null;
  totalEur: number;
  totalR: number;
  avgR: number | null;
  /** null = nessuna perdita e nessun guadagno; Infinity = solo guadagni */
  profitFactor: number | null;
  maxDrawdownEur: number;
  maxDrawdownPct: number;
  maxLossStreak: number;
  lowSample: boolean;
}

const closed = (ts: Trade[]) =>
  ts
    .filter((t) => t.status === 'closed' && t.resultEur !== null)
    .sort((a, b) => (a.closedAt ?? a.openedAt).localeCompare(b.closedAt ?? b.openedAt));

export function computeStats(trades: Trade[], startBalance: number): Stats {
  const c = closed(trades);
  const count = c.length;
  const wins = c.filter((t) => t.resultEur! > 0).length;
  const losses = c.filter((t) => t.resultEur! < 0).length;
  const totalEur = c.reduce((s, t) => s + t.resultEur!, 0);
  const totalR = c.reduce((s, t) => s + (t.resultR ?? 0), 0);
  const grossWin = c.filter((t) => t.resultEur! > 0).reduce((s, t) => s + t.resultEur!, 0);
  const grossLoss = -c.filter((t) => t.resultEur! < 0).reduce((s, t) => s + t.resultEur!, 0);
  const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : null;

  let equity = startBalance;
  let peak = startBalance;
  let maxDrawdownEur = 0;
  let maxDrawdownPct = 0;
  let streak = 0;
  let maxLossStreak = 0;
  for (const t of c) {
    equity += t.resultEur!;
    if (equity > peak) peak = equity;
    const dd = peak - equity;
    if (dd > maxDrawdownEur) {
      maxDrawdownEur = dd;
      maxDrawdownPct = peak > 0 ? (dd / peak) * 100 : 0;
    }
    streak = t.resultEur! < 0 ? streak + 1 : 0;
    if (streak > maxLossStreak) maxLossStreak = streak;
  }

  return {
    count,
    wins,
    losses,
    winRate: count ? (wins / count) * 100 : null,
    totalEur,
    totalR,
    avgR: count ? totalR / count : null,
    profitFactor,
    maxDrawdownEur,
    maxDrawdownPct,
    maxLossStreak,
    lowSample: count < 20,
  };
}

/** Curva del conto: un punto per ogni trade chiuso. */
export function equityCurve(trades: Trade[], startBalance: number): { at: string; value: number }[] {
  let eq = startBalance;
  return closed(trades).map((t) => ({ at: t.closedAt ?? t.openedAt, value: (eq += t.resultEur!) }));
}

/** Risultato per giorno (Roma). */
export function pnlByDay(trades: Trade[]): { day: string; eur: number }[] {
  const map = new Map<string, number>();
  for (const t of closed(trades)) {
    const d = romeDayKey(new Date(t.closedAt ?? t.openedAt));
    map.set(d, (map.get(d) ?? 0) + t.resultEur!);
  }
  return [...map].sort(([a], [b]) => a.localeCompare(b)).map(([day, eur]) => ({ day, eur }));
}

/** Raggruppa per una chiave e calcola risultato, numero e % vincenti. */
export function groupBy(trades: Trade[], keyOf: (t: Trade) => string | null) {
  const map = new Map<string, Trade[]>();
  for (const t of closed(trades)) {
    const k = keyOf(t);
    if (k === null) continue;
    map.set(k, [...(map.get(k) ?? []), t]);
  }
  return [...map].map(([key, ts]) => ({
    key,
    count: ts.length,
    eur: ts.reduce((s, t) => s + t.resultEur!, 0),
    winRate: (ts.filter((t) => t.resultEur! > 0).length / ts.length) * 100,
  }));
}

/** Fascia oraria di 4 ore (Roma): "08–12". */
export function hourBand(iso: string): string {
  const h = romeParts(new Date(iso)).hh;
  const s = Math.floor(h / 4) * 4;
  return `${String(s).padStart(2, '0')}–${String(s + 4).padStart(2, '0')}`;
}

/** "Dove guadagni di più": mercato + timeframe + fascia oraria, ordinato per risultato. */
export function bestCombos(trades: Trade[]) {
  return groupBy(trades, (t) => `${t.marketName}|${t.timeframe}|${hourBand(t.openedAt)}`).sort((a, b) => b.eur - a.eur);
}

// ---------------- Periodo e filtri ----------------

export type Period = 'week' | 'month' | 'all';

export interface StatsFilter {
  period: Period;
  marketId: string | null;
  timeframe: string | null;
}

/** Il trade conta nel periodo in base al giorno di chiusura (ora di Roma). */
export function filterForStats(trades: Trade[], f: StatsFilter, now: Date): Trade[] {
  const wk = romeWeekKey(now);
  const mo = romeMonthKey(now);
  return trades.filter((t) => {
    if (f.marketId && t.marketId !== f.marketId) return false;
    if (f.timeframe && t.timeframe !== f.timeframe) return false;
    const d = new Date(t.closedAt ?? t.openedAt);
    if (f.period === 'week' && romeWeekKey(d) !== wk) return false;
    if (f.period === 'month' && romeMonthKey(d) !== mo) return false;
    return true;
  });
}

/**
 * Saldo da cui parte la curva: l'ultimo saldo registrato prima del primo trade chiuso,
 * altrimenti il primo saldo della storia, altrimenti il saldo attuale.
 */
export function startBalanceFor(trades: Trade[], history: { at: string; value: number }[], current: number): number {
  const c = closed(trades);
  if (!c.length || !history.length) return current;
  const first = c[0].closedAt ?? c[0].openedAt;
  const sorted = [...history].sort((a, b) => a.at.localeCompare(b.at));
  const before = sorted.filter((h) => h.at <= first);
  return (before.length ? before[before.length - 1] : sorted[0]).value;
}
