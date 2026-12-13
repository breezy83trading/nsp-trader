import type { Lang, Rules, Settings } from './types';

export const APP_VERSION = '1.0.1';

export const DEFAULT_RULES: Rules = {
  maxTradesPerDay: 3,
  stopAfterLoss: true,
  maxDailyLossPct: 3,
  maxWeeklyLossPct: 6,
  maxLots: 0.02,
  forbiddenWindows: [{ start: '22:00', end: '23:00' }],
  newsBufferMin: 30,
};

export function defaultSettings(lang: Lang, now = new Date()): Settings {
  const iso = now.toISOString();
  return {
    balance: 995,
    balanceHistory: [{ at: iso, value: 995 }],
    riskPct: 1.5,
    eurusd: 1.05,
    eurusdDate: iso,
    rules: structuredClone(DEFAULT_RULES),
    defaultTimeframe: '15m',
    defaultMarketId: 'gold',
    lang,
    onboarded: false,
    lastBackupAt: null,
    guideDone: [],
    guidePinHash: null,
    checklistQuestions: [],
  };
}

/** Il cambio è "vecchio" se ha più di 7 giorni. */
export function isRateStale(eurusdDate: string, now = new Date()): boolean {
  return now.getTime() - new Date(eurusdDate).getTime() > 7 * 24 * 3600 * 1000;
}

/** Livello di colore del rischio: giallo sopra 2 %, rosso sopra 3 %. */
export function riskLevel(pct: number): 'ok' | 'yellow' | 'red' {
  return pct > 3 ? 'red' : pct > 2 ? 'yellow' : 'ok';
}
