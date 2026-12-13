import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { isRateStale, riskLevel, DEFAULT_RULES } from '../../src/core/defaults';
import { validateMarket, validateRate, validateRisk, validateRules } from '../../src/core/settingsValidate';
import { DEFAULT_MARKETS } from '../../src/core/markets';
import { resetDbHandle, openDb, DB_NAME } from '../../src/db/schema';
import * as repo from '../../src/db/repo';

describe('impostazioni — regole di validazione', () => {
  it('rischio: giallo sopra 2 %, rosso sopra 3 %', () => {
    expect(riskLevel(1.5)).toBe('ok');
    expect(riskLevel(2)).toBe('ok');
    expect(riskLevel(2.1)).toBe('yellow');
    expect(riskLevel(3.01)).toBe('red');
  });
  it('rischio non valido', () => {
    expect(validateRisk(0)?.key).toBe('err.riskPct');
    expect(validateRisk(null)?.key).toBe('err.number');
    expect(validateRisk(1.5)).toBeNull();
  });
  it('cambio: plausibile e con avviso dopo 7 giorni', () => {
    expect(validateRate(1.05)).toBeNull();
    expect(validateRate(105)?.key).toBe('err.rateRange');
    const now = new Date('2026-12-13T12:00:00Z');
    expect(isRateStale('2026-12-07T12:00:00Z', now)).toBe(false);
    expect(isRateStale('2026-12-05T12:00:00Z', now)).toBe(true);
  });
  it('regole di default valide; errori chiari se sbagliate', () => {
    expect(validateRules(DEFAULT_RULES)).toEqual([]);
    const bad = validateRules({ ...DEFAULT_RULES, maxTradesPerDay: 0, forbiddenWindows: [{ start: '25:00', end: '23:00' }] });
    expect(bad.map((i) => i.key)).toEqual(['err.intMin1', 'err.time']);
  });
  it('mercato: nome obbligatorio e unico, lotto minimo multiplo del passo', () => {
    const base = { name: 'Nasdaq', pointValue: 1, currency: 'USD' as const, minLot: 0.1, lotStep: 0.1, spread: 1 };
    expect(validateMarket(base, DEFAULT_MARKETS)).toEqual([]);
    expect(validateMarket({ ...base, name: ' oro ' }, DEFAULT_MARKETS)[0].key).toBe('err.nameTaken');
    expect(validateMarket({ ...base, name: '' }, DEFAULT_MARKETS)[0].key).toBe('err.nameRequired');
    expect(validateMarket({ ...base, minLot: 0.15 }, DEFAULT_MARKETS)[0].key).toBe('err.minLotStep');
    expect(validateMarket({ ...base, pointValue: 0 }, DEFAULT_MARKETS)[0].key).toBe('err.positive');
  });
});

describe('IndexedDB', () => {
  beforeEach(async () => {
    await resetDbHandle();
    await new Promise<void>((res) => {
      const r = indexedDB.deleteDatabase(DB_NAME);
      r.onsuccess = r.onerror = r.onblocked = () => res();
    });
  });

  it('prima apertura: valori di default e mercati Oro/Argento', async () => {
    const { settings, isNew } = await repo.loadSettings('it');
    expect(isNew).toBe(true);
    expect(settings.balance).toBe(995);
    expect(settings.riskPct).toBe(1.5);
    expect(settings.eurusd).toBe(1.05);
    expect(settings.rules.maxLots).toBe(0.02);
    const ms = await repo.loadMarkets();
    expect(ms.map((m) => m.id)).toEqual(['silver', 'gold']); // ARGENTO, ORO in ordine alfabetico
    expect(ms.find((m) => m.id === 'gold')?.pointValue).toBe(100);
    expect(ms.find((m) => m.id === 'silver')?.pointValue).toBe(5000);
  });

  it('salva e rilegge le impostazioni', async () => {
    const { settings } = await repo.loadSettings('it');
    await repo.saveSettings({ ...settings, balance: 1200, onboarded: true });
    await resetDbHandle();
    const again = await repo.loadSettings('en');
    expect(again.isNew).toBe(false);
    expect(again.settings.balance).toBe(1200);
    expect(again.settings.lang).toBe('it');
  });

  it('migrazione: impostazioni vecchie senza alcuni campi vengono completate', async () => {
    const db = await openDb();
    await db.put('kv', { balance: 500, rules: { maxTradesPerDay: 5 } }, 'settings');
    const { settings } = await repo.loadSettings('it');
    expect(settings.balance).toBe(500);
    expect(settings.rules.maxTradesPerDay).toBe(5);
    expect(settings.rules.maxLots).toBe(0.02);
    expect(settings.riskPct).toBe(1.5);
  });

  it('aggiunge e cancella un mercato', async () => {
    await repo.loadMarkets();
    await repo.putMarket({ id: 'nq', name: 'NASDAQ', pointValue: 1, currency: 'USD', minLot: 0.1, lotStep: 0.1, spread: 1 });
    expect((await repo.loadMarkets()).length).toBe(3);
    await repo.deleteMarket('nq');
    expect((await repo.loadMarkets()).length).toBe(2);
  });
});

describe('IndexedDB — trade', () => {
  it('salva, elenca (più recenti prima) e cancella', async () => {
    await resetDbHandle();
    const base = {
      closedAt: null, marketId: 'gold', marketName: 'ORO', timeframe: '15m' as const, direction: 'BUY' as const,
      entry: 3721, stop: 3705, tp: null, lots: 0.01, pointValue: 100, currency: 'USD' as const, eurusd: 1.05,
      exit: null, resultEur: null, resultR: null, status: 'open' as const, rulesRespected: true, forceReason: null,
      emotion: null, note: '', imageId: null,
    };
    await repo.putTrade({ ...base, id: 'a', openedAt: '2026-12-10T10:00:00Z' });
    await repo.putTrade({ ...base, id: 'b', openedAt: '2026-12-12T10:00:00Z' });
    expect((await repo.loadTrades()).map((t) => t.id)).toEqual(['b', 'a']);
    await repo.deleteTrade('a');
    expect((await repo.loadTrades()).map((t) => t.id)).toEqual(['b']);
  });
});
