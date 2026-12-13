import { describe, expect, it } from 'vitest';
import { activeFilters, closeTrade, EMPTY_FILTER, filterTrades, monthsOf, reopenTrade, validateLots } from '../../src/core/journal';
import type { Trade } from '../../src/core/types';

let n = 0;
const tr = (p: Partial<Trade>): Trade => ({
  id: String(++n), openedAt: '2026-12-14T09:00:00Z', closedAt: null, marketId: 'gold', marketName: 'ORO', timeframe: '15m',
  direction: 'BUY', entry: 3721, stop: 3711, tp: null, lots: 0.01, pointValue: 100, currency: 'USD', eurusd: 1.05,
  exit: null, resultEur: null, resultR: null, status: 'open', rulesRespected: true, forceReason: null, emotion: null,
  note: '', imageId: null, ...p,
});

describe('diario — chiusura', () => {
  const t = tr({});
  it('dal prezzo di uscita: +2R', () => {
    const r = closeTrade(t, { mode: 'exit', exit: 3741 }, new Date('2026-12-14T11:00:00Z'));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.trade.resultR).toBe(2);
      expect(r.trade.resultEur).toBeCloseTo(19.0476, 3); // 20 × 100 × 0,01 / 1,05
      expect(r.trade.status).toBe('closed');
      expect(r.trade.closedAt).toBe('2026-12-14T11:00:00.000Z');
    }
  });
  it('dal risultato in €: R automatico', () => {
    const r = closeTrade(t, { mode: 'result', resultEur: -9.5238 }, new Date());
    if (r.ok) expect(r.trade.resultR).toBeCloseTo(-1, 3);
    else throw new Error();
  });
  it('uscita mancante → errore', () => {
    const r = closeTrade(t, { mode: 'exit', exit: null }, new Date());
    expect(r.ok).toBe(false);
  });
  it('riapre un trade chiuso', () => {
    const r = closeTrade(t, { mode: 'exit', exit: 3741 }, new Date());
    if (!r.ok) throw new Error();
    const o = reopenTrade(r.trade);
    expect(o.status).toBe('open');
    expect(o.resultEur).toBeNull();
  });
});

describe('diario — filtri', () => {
  const ts = [
    tr({ id: 'a', status: 'closed', resultEur: 10, marketId: 'gold', openedAt: '2026-11-03T10:00:00Z' }),
    tr({ id: 'b', status: 'closed', resultEur: -5, marketId: 'silver', timeframe: '1H', rulesRespected: false }),
    tr({ id: 'c', status: 'open' }),
  ];
  const ids = (f: Partial<typeof EMPTY_FILTER>) => filterTrades(ts, { ...EMPTY_FILTER, ...f }).map((t) => t.id);
  it('nessun filtro → tutti', () => expect(ids({})).toEqual(['a', 'b', 'c']));
  it('mercato', () => expect(ids({ marketId: 'silver' })).toEqual(['b']));
  it('timeframe', () => expect(ids({ timeframe: '1H' })).toEqual(['b']));
  it('mese', () => expect(ids({ month: '2026-11' })).toEqual(['a']));
  it('vincenti / perdenti / aperti', () => {
    expect(ids({ outcome: 'win' })).toEqual(['a']);
    expect(ids({ outcome: 'loss' })).toEqual(['b']);
    expect(ids({ outcome: 'open' })).toEqual(['c']);
  });
  it('regole sì / no', () => expect(ids({ rules: false })).toEqual(['b']));
  it('conta i filtri attivi', () => expect(activeFilters({ ...EMPTY_FILTER, month: '2026-11', rules: true })).toBe(2));
  it('mesi del diario', () => expect(monthsOf(ts)).toEqual(['2026-12', '2026-11']));
});

describe('diario — lotti', () => {
  it('multipli del passo', () => {
    expect(validateLots(0.02, 0.01)).toBeNull();
    expect(validateLots(0.015, 0.01)?.key).toBe('err.lotStep');
    expect(validateLots(0, 0.01)?.key).toBe('err.positive');
  });
});
