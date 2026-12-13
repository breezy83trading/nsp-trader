import { describe, expect, it } from 'vitest';
import { calcLots, splitLots, type LotInput, type LotResult } from '../../src/core/lots';
import { DEFAULT_MARKETS } from '../../src/core/markets';
import { floorToStep, round } from '../../src/core/money';
import type { Market } from '../../src/core/types';

const gold = DEFAULT_MARKETS[0];
const silver = DEFAULT_MARKETS[1];

const base: LotInput = {
  balance: 995,
  riskPct: 1.5,
  eurusd: 1.05,
  maxLots: 0.02,
  market: gold,
  direction: 'BUY',
  entry: 3721,
  stop: 3705,
  tp: null,
};

const ok = (i: LotInput): LotResult => {
  const r = calcLots(i);
  if (!r.ok) throw new Error('atteso ok: ' + JSON.stringify(r.issues));
  return r;
};

describe('calcolo lotti — esempio obbligatorio ORO', () => {
  const r = ok(base);
  it('distanza 16 $', () => expect(r.distance).toBe(16));
  it('1 lotto perde 1.600 $', () => expect(r.lossPerLotCcy).toBe(1600));
  it('= 1.523,81 €', () => expect(round(r.lossPerLotEur, 2)).toBe(1523.81));
  it('rischio 14,93 €', () => expect(round(r.riskEur, 2)).toBe(14.93));
  it('lotti 0,0098', () => expect(round(r.rawLots, 4)).toBe(0.0098));
  it('sotto il minimo → 0 lotti e avviso con 15,24 € (1,53 %)', () => {
    expect(r.tooWide).toBe(true);
    expect(r.lots).toBe(0);
    const w = r.warnings.find((x) => x.key === 'warn.tooWide');
    expect(w?.level).toBe('red');
    expect(w?.params).toEqual({ lots: 0.01, eur: 15.24, pct: 1.53 });
  });
});

describe('calcolo lotti — altri casi', () => {
  it('arrotonda per difetto (mai per eccesso)', () => {
    // 0,0299 → 0,02 ; 0,03 esatto resta 0,03
    expect(floorToStep(0.0299, 0.01)).toBe(0.02);
    expect(floorToStep(0.03, 0.01)).toBe(0.03);
    expect(floorToStep(0.07, 0.01)).toBe(0.07); // 0.07/0.01 = 7.000000000000001
    const r = ok({ ...base, balance: 10000, stop: 3711 }); // rischio 150 €, 1 lotto 952,38 € → 0,1575
    expect(r.lots).toBe(0.15);
    expect(r.actualRiskEur).toBeLessThanOrEqual(r.riskEur);
  });

  it('argento: 1 $ × 1 lotto = 5000 $', () => {
    const r = ok({ ...base, balance: 10000, market: silver, entry: 30, stop: 29.8 });
    expect(r.lossPerLotCcy).toBeCloseTo(1000, 9);
    // 150 € / (1000/1.05 €) = 0,1575 → 0,15
    expect(r.lots).toBe(0.15);
  });

  it('mercato aggiunto in EUR (nessuna conversione)', () => {
    const dax: Market = { id: 'dax', name: 'DAX', pointValue: 25, currency: 'EUR', minLot: 0.1, lotStep: 0.1, spread: 1 };
    const r = ok({ ...base, balance: 5000, riskPct: 1, market: dax, entry: 20000, stop: 19980 });
    expect(r.lossPerLotEur).toBe(500);
    expect(r.lots).toBe(0.1);
  });

  it('SELL: TP sotto l’entrata', () => {
    const r = ok({ ...base, balance: 10000, direction: 'SELL', entry: 3705, stop: 3721 });
    expect(r.tps.map((t) => t.price)).toEqual([3689, 3673, 3657]);
  });

  it('TP 1R/2R/3R', () => {
    const r = ok({ ...base, balance: 10000, stop: 3711 });
    expect(r.tps.map((t) => t.price)).toEqual([3731, 3741, 3751]);
    expect(round(r.tps[0].fullEur, 2)).toBe(round(r.actualRiskEur, 2));
  });

  it('chiusure parziali solo se i lotti si dividono', () => {
    expect(splitLots(0.01, 0.01, 0.01)).toBeNull();
    expect(splitLots(0.04, 0.01, 0.01)).toBeNull();
    expect(splitLots(0.05, 0.01, 0.01)).toEqual([0.01, 0.01, 0.03]);
    expect(splitLots(0.1, 0.01, 0.01)).toEqual([0.02, 0.03, 0.05]);
    expect(splitLots(0.15, 0.01, 0.01)).toEqual([0.03, 0.04, 0.08]);
    expect(splitLots(1, 0.1, 0.1)).toEqual([0.2, 0.3, 0.5]);
    expect(splitLots(0.4, 0.1, 0.1)).toBeNull();
  });

  it('0,01 lotti: guadagno intero per ogni TP e avviso', () => {
    const r = ok({ ...base, stop: 3711 }); // saldo 995, 1,5 % → 0,01
    expect(r.lots).toBe(0.01);
    expect(r.canSplit).toBe(false);
    expect(r.tps.every((t) => t.closeLots === null && t.partialEur === null)).toBe(true);
    expect(r.tps.map((t) => round(t.fullEur, 2))).toEqual([9.52, 19.05, 28.57]);
    expect(r.warnings.some((w) => w.key === 'warn.noSplit')).toBe(true);
  });

  it('0,10 lotti: chiusure 0,02 / 0,03 / 0,05', () => {
    const r = ok({ ...base, balance: 6500, stop: 3711 });
    expect(r.lots).toBe(0.1);
    expect(r.canSplit).toBe(true);
    expect(r.tps.map((t) => t.closeLots)).toEqual([0.02, 0.03, 0.05]);
    expect(r.tps.map((t) => round(t.closeShare!, 2))).toEqual([0.2, 0.3, 0.5]);
    expect(round(r.tps[0].partialEur!, 2)).toBe(round(0.02 * r.lossPerLotEur, 2));
    expect(r.warnings.some((w) => w.key === 'warn.noSplit')).toBe(false);
  });

  it('stop dalla parte sbagliata → errore', () => {
    const r = calcLots({ ...base, stop: 3730 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues[0].key).toBe('err.stopBuy');
    const s = calcLots({ ...base, direction: 'SELL' });
    expect(s.ok).toBe(false);
    if (!s.ok) expect(s.issues[0].key).toBe('err.stopSell');
  });

  it('avvisi: stop < 3 × spread, oltre lotti massimi, R:R < 1,5', () => {
    const tight = ok({ ...base, balance: 100000, stop: 3720.5 });
    expect(tight.warnings.some((w) => w.key === 'warn.stopTight')).toBe(true);
    expect(tight.warnings.some((w) => w.key === 'warn.overMaxLots')).toBe(true);
    const lowRR = ok({ ...base, balance: 10000, tp: 3735 });
    expect(round(lowRR.rr!, 4)).toBe(0.875);
    expect(lowRR.warnings.find((w) => w.key === 'warn.lowRR')?.level).toBe('yellow');
  });
});
