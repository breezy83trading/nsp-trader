import { describe, expect, it } from 'vitest';
import { bestCombos, computeStats, equityCurve, filterForStats, groupBy, pnlByDay, startBalanceFor } from '../../src/core/stats';
import type { Trade } from '../../src/core/types';

let n = 0;
const tr = (closedAt: string, eur: number, p: Partial<Trade> = {}): Trade => ({
  id: String(++n), openedAt: closedAt, closedAt, marketId: 'gold', marketName: 'ORO', timeframe: '15m', direction: 'BUY',
  entry: 3721, stop: 3711, tp: null, lots: 0.01, pointValue: 100, currency: 'USD', eurusd: 1.05, exit: null,
  resultEur: eur, resultR: eur / 9.5238, status: 'closed', rulesRespected: true, forceReason: null, emotion: null, note: '', imageId: null, ...p,
});

// lunedì 14/12/2026 = settimana 51
const ts = [
  tr('2026-11-20T09:00:00Z', 20),
  tr('2026-12-07T09:00:00Z', -10, { rulesRespected: false, emotion: 'rush' }),
  tr('2026-12-14T09:00:00Z', 15, { marketId: 'silver', marketName: 'ARGENTO', timeframe: '1H', emotion: 'calm' }),
  tr('2026-12-14T15:00:00Z', -5, { emotion: 'calm' }),
  { ...tr('2026-12-15T09:00:00Z', 0), status: 'open' as const, resultEur: null, closedAt: null },
];
const now = new Date('2026-12-15T12:00:00Z');

describe('statistiche — periodo e filtri', () => {
  it('settimana corrente (Roma)', () => expect(filterForStats(ts, { period: 'week', marketId: null, timeframe: null }, now).length).toBe(3));
  it('mese corrente', () => expect(filterForStats(ts, { period: 'month', marketId: null, timeframe: null }, now).length).toBe(4));
  it('tutto + mercato', () => expect(filterForStats(ts, { period: 'all', marketId: 'silver', timeframe: null }, now).length).toBe(1));
  it('timeframe', () => expect(filterForStats(ts, { period: 'all', marketId: null, timeframe: '15m' }, now).length).toBe(4));
});

describe('statistiche — numeri', () => {
  const s = computeStats(ts, 1000);
  it('conta solo i chiusi', () => expect(s.count).toBe(4));
  it('risultato e % vincenti', () => {
    expect(s.totalEur).toBe(20);
    expect(s.winRate).toBe(50);
  });
  it('profit factor 35/15', () => expect(s.profitFactor).toBeCloseTo(2.3333, 3));
  it('drawdown dal picco 1020 → 1010', () => {
    expect(s.maxDrawdownEur).toBe(10);
    expect(s.maxDrawdownPct).toBeCloseTo(0.98, 2);
  });
  it('pochi dati sotto 20', () => expect(s.lowSample).toBe(true));
  it('nessun dato → null', () => {
    const e = computeStats([], 1000);
    expect(e.winRate).toBeNull();
    expect(e.profitFactor).toBeNull();
  });
  it('curva e giorni', () => {
    expect(equityCurve(ts, 1000).map((p) => p.value)).toEqual([1020, 1010, 1025, 1020]);
    expect(pnlByDay(ts).find((d) => d.day === '2026-12-14')?.eur).toBe(10);
  });
  it('regole sì/no ed emozioni', () => {
    expect(groupBy(ts, (t) => String(t.rulesRespected)).find((g) => g.key === 'false')?.eur).toBe(-10);
    expect(groupBy(ts, (t) => t.emotion).find((g) => g.key === 'calm')?.count).toBe(2);
  });
  it('dove guadagni di più', () => {
    const b = bestCombos(ts);
    expect(b.map((x) => [x.key, x.eur])).toEqual([['ARGENTO|1H|08–12', 15], ['ORO|15m|08–12', 10], ['ORO|15m|16–20', -5]]);
  });
  it('saldo di partenza dalla storia', () => {
    const h = [{ at: '2026-10-01T00:00:00Z', value: 995 }, { at: '2026-12-01T00:00:00Z', value: 1200 }];
    expect(startBalanceFor(ts, h, 1300)).toBe(995);
    expect(startBalanceFor([], h, 1300)).toBe(1300);
  });
});
