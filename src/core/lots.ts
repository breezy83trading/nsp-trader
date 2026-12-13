import type { Direction, Market } from './types';
import { floorToStep, round, toEur } from './money';
import { validatePrices, type Issue } from './validate';

export interface LotInput {
  balance: number;
  riskPct: number;
  eurusd: number;
  maxLots: number;
  market: Market;
  direction: Direction;
  entry: number | null;
  stop: number | null;
  tp: number | null;
}

export interface TpLevel {
  r: 1 | 2 | 3;
  price: number;
  /** guadagno € dell'intera posizione se tutto chiudesse qui */
  fullEur: number;
  /** quota da chiudere a questo livello (0.2 / 0.3 / 0.5) */
  closeShare: number;
  /** € incassati chiudendo la quota a questo livello */
  partialEur: number;
}

export interface Warning {
  level: 'red' | 'yellow';
  key: string;
  params?: Record<string, string | number>;
}

export interface LotResult {
  ok: true;
  distance: number;
  riskEur: number;
  lossPerLotCcy: number;
  lossPerLotEur: number;
  rawLots: number;
  /** lotti consigliati, arrotondati per difetto al passo. 0 se sotto il minimo */
  lots: number;
  tooWide: boolean;
  /** lotti usati per mostrare rischio e TP (= minLot se tooWide) */
  shownLots: number;
  actualRiskEur: number;
  actualRiskPct: number;
  tps: TpLevel[];
  /** R:R del TP scritto dall'utente */
  rr: number | null;
  tpEur: number | null;
  warnings: Warning[];
}

export type LotOutcome = LotResult | { ok: false; issues: Issue[] };

export const TP_SHARES: [number, number, number] = [0.2, 0.3, 0.5];

export function calcLots(i: LotInput): LotOutcome {
  const issues = validatePrices(i.direction, i.entry, i.stop, i.tp);
  if (!(i.balance > 0)) issues.push({ field: 'balance', key: 'err.balance' });
  if (!(i.riskPct > 0)) issues.push({ field: 'riskPct', key: 'err.riskPct' });
  if (!(i.eurusd > 0)) issues.push({ field: 'eurusd', key: 'err.eurusd' });
  if (issues.length) return { ok: false, issues };

  const entry = i.entry!;
  const stop = i.stop!;
  const m = i.market;
  const sign = i.direction === 'BUY' ? 1 : -1;

  const distance = round(Math.abs(entry - stop), 10);
  const riskEur = (i.balance * i.riskPct) / 100;
  const lossPerLotCcy = distance * m.pointValue;
  const lossPerLotEur = toEur(lossPerLotCcy, m.currency, i.eurusd);
  const rawLots = riskEur / lossPerLotEur;
  const floored = floorToStep(rawLots, m.lotStep);
  const tooWide = floored < m.minLot;
  const lots = tooWide ? 0 : floored;
  const shownLots = tooWide ? m.minLot : lots;
  const actualRiskEur = shownLots * lossPerLotEur;
  const actualRiskPct = (actualRiskEur / i.balance) * 100;

  const tps: TpLevel[] = ([1, 2, 3] as const).map((r, idx) => {
    const fullEur = shownLots * lossPerLotEur * r;
    return {
      r,
      price: round(entry + sign * distance * r, 10),
      fullEur,
      closeShare: TP_SHARES[idx],
      partialEur: fullEur * TP_SHARES[idx],
    };
  });

  let rr: number | null = null;
  let tpEur: number | null = null;
  if (i.tp !== null) {
    rr = Math.abs(i.tp - entry) / distance;
    tpEur = shownLots * lossPerLotEur * rr;
  }

  const warnings: Warning[] = [];
  if (tooWide) {
    warnings.push({
      level: 'red',
      key: 'warn.tooWide',
      params: { lots: m.minLot, eur: round(actualRiskEur, 2), pct: round(actualRiskPct, 2) },
    });
  }
  if (m.spread > 0 && distance < 3 * m.spread) {
    warnings.push({ level: 'red', key: 'warn.stopTight', params: { spread: m.spread } });
  }
  if (shownLots > i.maxLots + 1e-9) {
    warnings.push({ level: 'red', key: 'warn.overMaxLots', params: { max: i.maxLots } });
  }
  if (rr !== null && rr < 1.5) {
    warnings.push({ level: 'yellow', key: 'warn.lowRR', params: { rr: round(rr, 2) } });
  }

  return {
    ok: true,
    distance,
    riskEur,
    lossPerLotCcy,
    lossPerLotEur,
    rawLots,
    lots,
    tooWide,
    shownLots,
    actualRiskEur,
    actualRiskPct,
    tps,
    rr,
    tpEur,
    warnings,
  };
}
