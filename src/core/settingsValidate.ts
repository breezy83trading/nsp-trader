import type { Market, Rules, TimeWindow } from './types';
import type { Issue } from './validate';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateBalance(v: number | null): Issue | null {
  if (v === null || !Number.isFinite(v)) return { field: 'balance', key: 'err.number' };
  if (v <= 0) return { field: 'balance', key: 'err.balance' };
  return null;
}

export function validateRisk(v: number | null): Issue | null {
  if (v === null || !Number.isFinite(v)) return { field: 'riskPct', key: 'err.number' };
  if (v <= 0) return { field: 'riskPct', key: 'err.riskPct' };
  if (v > 100) return { field: 'riskPct', key: 'err.max', params: { max: 100 } };
  return null;
}

export function validateRate(v: number | null): Issue | null {
  if (v === null || !Number.isFinite(v)) return { field: 'eurusd', key: 'err.number' };
  if (v <= 0) return { field: 'eurusd', key: 'err.eurusd' };
  if (v < 0.5 || v > 2) return { field: 'eurusd', key: 'err.rateRange' };
  return null;
}

export function validateWindow(w: TimeWindow): Issue | null {
  if (!HHMM.test(w.start) || !HHMM.test(w.end)) return { field: 'window', key: 'err.time' };
  if (w.start === w.end) return { field: 'window', key: 'err.windowEmpty' };
  return null;
}

export function validateRules(r: Rules): Issue[] {
  const out: Issue[] = [];
  if (!Number.isInteger(r.maxTradesPerDay) || r.maxTradesPerDay < 1) out.push({ field: 'maxTradesPerDay', key: 'err.intMin1' });
  for (const f of ['maxDailyLossPct', 'maxWeeklyLossPct'] as const) {
    if (!(r[f] > 0) || r[f] > 100) out.push({ field: f, key: 'err.pctRange' });
  }
  if (!(r.maxLots > 0)) out.push({ field: 'maxLots', key: 'err.positive' });
  if (!Number.isInteger(r.newsBufferMin) || r.newsBufferMin < 0 || r.newsBufferMin > 240) out.push({ field: 'newsBufferMin', key: 'err.minutes' });
  r.forbiddenWindows.forEach((w, i) => {
    const e = validateWindow(w);
    if (e) out.push({ ...e, field: `window${i}` });
  });
  return out;
}

export type MarketDraft = Omit<Market, 'id'> & { id?: string };

export function validateMarket(m: MarketDraft, existing: Market[]): Issue[] {
  const out: Issue[] = [];
  const name = m.name.trim();
  if (!name) out.push({ field: 'name', key: 'err.nameRequired' });
  else if (existing.some((x) => x.id !== m.id && x.name.trim().toLowerCase() === name.toLowerCase()))
    out.push({ field: 'name', key: 'err.nameTaken' });
  if (!(m.pointValue > 0)) out.push({ field: 'pointValue', key: 'err.positive' });
  if (!(m.minLot > 0)) out.push({ field: 'minLot', key: 'err.positive' });
  if (!(m.lotStep > 0)) out.push({ field: 'lotStep', key: 'err.positive' });
  else if (m.minLot > 0) {
    const k = m.minLot / m.lotStep;
    if (Math.abs(k - Math.round(k)) > 1e-6) out.push({ field: 'minLot', key: 'err.minLotStep' });
  }
  if (!(m.spread >= 0)) out.push({ field: 'spread', key: 'err.nonNegative' });
  return out;
}
