import type { Direction, Market } from './types';
import { floorToStep, round, stepDecimals, toEur } from './money';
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
  /** lotti da chiudere a questo livello; null se i lotti non si possono dividere */
  closeLots: number | null;
  /** quota reale chiusa a questo livello (circa 0.2 / 0.3 / 0.5); null se non si divide */
  closeShare: number | null;
  /** € incassati chiudendo la quota a questo livello; null se non si divide */
  partialEur: number | null;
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
  /** true se i lotti si possono dividere in 3 chiusure parziali */
  canSplit: boolean;
  /** R:R del TP scritto dall'utente */
  rr: number | null;
  tpEur: number | null;
  warnings: Warning[];
}

export type LotOutcome = LotResult | { ok: false; issues: Issue[] };

export const TP_SHARES: [number, number, number] = [0.2, 0.3, 0.5];

/**
 * Divide i lotti in 3 chiusure (circa 20/30/50 %) usando solo multipli del passo del broker.
 * Le prime due si arrotondano per difetto, il resto va all'ultimo TP.
 * Se anche una sola parte sarebbe sotto il lotto minimo → null (non si può chiudere a parti).
 * Esempio con passo 0,01: 0,05 → 0,01 / 0,01 / 0,03; 0,04 → null.
 */
export function splitLots(lots: number, minLot: number, lotStep: number): [number, number, number] | null {
  if (!(lots > 0) || !(lotStep > 0)) return null;
  const units = Math.round(lots / lotStep);
  const u1 = Math.floor(units * TP_SHARES[0] + 1e-9);
  const u2 = Math.floor(units * TP_SHARES[1] + 1e-9);
  const u3 = units - u1 - u2;
  const dec = stepDecimals(lotStep);
  const parts = [u1, u2, u3].map((u) => round(u * lotStep, dec)) as [number, number, number];
  return parts.every((x) => x >= minLot - 1e-9) ? parts : null;
}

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

  const parts = tooWide ? null : splitLots(lots, m.minLot, m.lotStep);
  const tps: TpLevel[] = ([1, 2, 3] as const).map((r, idx) => {
    const fullEur = shownLots * lossPerLotEur * r;
    const closeLots = parts ? parts[idx] : null;
    return {
      r,
      price: round(entry + sign * distance * r, 10),
      fullEur,
      closeLots,
      closeShare: closeLots === null ? null : closeLots / lots,
      partialEur: closeLots === null ? null : closeLots * lossPerLotEur * r,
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
  if (!tooWide && !parts) {
    warnings.push({ level: 'yellow', key: 'warn.noSplit', params: { lots } });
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
    canSplit: parts !== null,
    rr,
    tpEur,
    warnings,
  };
}
