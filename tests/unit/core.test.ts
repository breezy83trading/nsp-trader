import { describe, expect, it } from 'vitest';
import { higherTimeframe } from '../../src/core/timeframes';
import { dayStatus, inWindow } from '../../src/core/rules';
import { computeStats } from '../../src/core/stats';
import { resultFromExit, rFromResult } from '../../src/core/trade';
import type { Rules, Trade } from '../../src/core/types';

const rules: Rules = {
  maxTradesPerDay: 3,
  stopAfterLoss: true,
  maxDailyLossPct: 3,
  maxWeeklyLossPct: 6,
  maxLots: 0.02,
  forbiddenWindows: [{ start: '22:00', end: '23:00' }],
  newsBufferMin: 30,
};

let n = 0;
const trade = (p: Partial<Trade>): Trade => ({
  id: String(++n),
  openedAt: '2026-12-14T09:00:00.000Z',
  closedAt: '2026-12-14T10:00:00.000Z',
  marketId: 'gold',
  marketName: 'ORO',
  timeframe: '15m',
  direction: 'BUY',
  entry: 3721,
  stop: 3705,
  tp: null,
  lots: 0.01,
  pointValue: 100,
  currency: 'USD',
  eurusd: 1.05,
  exit: null,
  resultEur: null,
  resultR: null,
  status: 'closed',
  rulesRespected: true,
  forceReason: null,
  emotion: null,
  note: '',
  imageId: null,
  ...p,
});

describe('timeframe superiore', () => {
  it.each([
    ['1m', '5m'], ['3m', '15m'], ['5m', '15m'], ['15m', '1H'], ['30m', '4H'],
    ['1H', '4H'], ['4H', 'D'], ['D', 'W'], ['W', null],
  ] as const)('%s → %s', (a, b) => expect(higherTimeframe(a)).toBe(b));
});

describe('calcolo R', () => {
  const t = trade({});
  it('uscita a 3737 = +1R ≈ 15,24 €', () => {
    const r = resultFromExit(t, 3737);
    expect(r.resultR).toBe(1);
    expect(r.resultEur).toBeCloseTo(15.238, 3);
  });
  it('uscita allo stop = −1R', () => expect(resultFromExit(t, 3705).resultR).toBe(-1));
  it('SELL: prezzo sale = perdita', () => {
    const s = trade({ direction: 'SELL', entry: 3705, stop: 3721 });
    expect(resultFromExit(s, 3713).resultR).toBe(-0.5);
  });
  it('dal risultato € → R', () => expect(rFromResult(t, 30.4762)).toBeCloseTo(2, 3));
});

describe('ore vietate (ora di Roma)', () => {
  const w = { start: '22:00', end: '23:00' };
  it('22:30 Roma in inverno (21:30 UTC) è vietato', () => expect(inWindow(new Date('2026-12-14T21:30:00Z'), w)).toBe(true));
  it('23:00 Roma non è vietato', () => expect(inWindow(new Date('2026-12-14T22:00:00Z'), w)).toBe(false));
  it('in estate 22:30 Roma = 20:30 UTC', () => expect(inWindow(new Date('2026-07-14T20:30:00Z'), w)).toBe(true));
  it('finestra a cavallo della mezzanotte', () =>
    expect(inWindow(new Date('2026-12-14T23:30:00Z'), { start: '23:00', end: '01:00' })).toBe(true));
});

describe('limiti giornalieri', () => {
  const now = new Date('2026-12-14T15:00:00Z');
  it('nessun trade → consentito', () => expect(dayStatus([], rules, 995, now).allowed).toBe(true));
  it('3 trade → bloccato', () => {
    const ts = [1, 2, 3].map(() => trade({ resultEur: 5 }));
    const s = dayStatus(ts, rules, 995, now);
    expect(s.allowed).toBe(false);
    expect(s.blocks.map((b) => b.key)).toContain('block.maxTrades');
  });
  it('1 perdita → stop per la giornata', () => {
    const s = dayStatus([trade({ resultEur: -2 })], rules, 995, now);
    expect(s.blocks.map((b) => b.key)).toEqual(['block.afterLoss']);
  });
  it('perdita giornaliera ≥ 3 % blocca anche senza "stop dopo 1 perdita"', () => {
    const s = dayStatus([trade({ resultEur: -29.85 })], { ...rules, stopAfterLoss: false }, 995, now);
    expect(s.blocks.map((b) => b.key)).toContain('block.dailyLoss');
  });
  it('perdita settimanale ≥ 6 %', () => {
    const monday = trade({ openedAt: '2026-12-14T08:00:00Z', closedAt: '2026-12-14T08:30:00Z', resultEur: -60 });
    const s = dayStatus([monday], { ...rules, stopAfterLoss: false, maxDailyLossPct: 100 }, 995, new Date('2026-12-16T10:00:00Z'));
    expect(s.blocks.map((b) => b.key)).toEqual(['block.weeklyLoss']);
  });
  it('trade di ieri non contano per oggi', () => {
    const y = trade({ openedAt: '2026-12-13T10:00:00Z', resultEur: -5 });
    expect(dayStatus([y], rules, 995, now).tradesToday).toBe(0);
  });
});

describe('statistiche', () => {
  const ts = [
    trade({ closedAt: '2026-12-01T10:00:00Z', resultEur: 30, resultR: 2 }),
    trade({ closedAt: '2026-12-02T10:00:00Z', resultEur: -15, resultR: -1 }),
    trade({ closedAt: '2026-12-03T10:00:00Z', resultEur: -15, resultR: -1 }),
    trade({ closedAt: '2026-12-04T10:00:00Z', resultEur: 45, resultR: 3 }),
    trade({ status: 'open', resultEur: null }),
  ];
  const s = computeStats(ts, 1000);
  it('conta solo i chiusi', () => expect(s.count).toBe(4));
  it('% vincenti 50', () => expect(s.winRate).toBe(50));
  it('profit factor 75/30 = 2,5', () => expect(s.profitFactor).toBe(2.5));
  it('R totale 3, medio 0,75', () => {
    expect(s.totalR).toBe(3);
    expect(s.avgR).toBe(0.75);
  });
  it('drawdown 30 € dal picco 1030 (2,91 %)', () => {
    expect(s.maxDrawdownEur).toBe(30);
    expect(s.maxDrawdownPct).toBeCloseTo(2.9126, 3);
  });
  it('serie massima di perdite 2', () => expect(s.maxLossStreak).toBe(2));
  it('pochi dati', () => expect(s.lowSample).toBe(true));
  it('nessun dato → null', () => {
    const e = computeStats([], 1000);
    expect(e.winRate).toBeNull();
    expect(e.profitFactor).toBeNull();
  });
});
