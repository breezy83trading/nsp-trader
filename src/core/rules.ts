import type { Rules, TimeWindow, Trade } from './types';
import { romeDayKey, romeMinutes, romeWeekKey, toMinutes } from './time';

export interface DayStatus {
  tradesToday: number;
  lossesToday: number;
  pnlToday: number;
  pnlWeek: number;
  /** motivi di blocco: chiavi di traduzione con parametri */
  blocks: { key: string; params?: Record<string, string | number> }[];
  allowed: boolean;
}

/** True se l'ora (Roma) cade in una finestra vietata. Gestisce finestre a cavallo della mezzanotte. */
export function inWindow(now: Date, w: TimeWindow): boolean {
  const t = romeMinutes(now);
  const s = toMinutes(w.start);
  const e = toMinutes(w.end);
  return s <= e ? t >= s && t < e : t >= s || t < e;
}

export function forbiddenWindowNow(now: Date, rules: Rules): TimeWindow | null {
  return rules.forbiddenWindows.find((w) => inWindow(now, w)) ?? null;
}

/** Stato dei limiti di oggi calcolato dal diario. */
export function dayStatus(trades: Trade[], rules: Rules, balance: number, now: Date): DayStatus {
  const day = romeDayKey(now);
  const week = romeWeekKey(now);
  const today = trades.filter((t) => romeDayKey(new Date(t.openedAt)) === day);
  const closedToday = today.filter((t) => t.status === 'closed' && t.resultEur !== null);
  const closedWeek = trades.filter(
    (t) => t.status === 'closed' && t.resultEur !== null && romeWeekKey(new Date(t.openedAt)) === week,
  );

  const tradesToday = today.length;
  const lossesToday = closedToday.filter((t) => t.resultEur! < 0).length;
  const pnlToday = closedToday.reduce((s, t) => s + t.resultEur!, 0);
  const pnlWeek = closedWeek.reduce((s, t) => s + t.resultEur!, 0);

  const blocks: DayStatus['blocks'] = [];
  if (tradesToday >= rules.maxTradesPerDay) blocks.push({ key: 'block.maxTrades', params: { n: rules.maxTradesPerDay } });
  if (rules.stopAfterLoss && lossesToday >= 1) blocks.push({ key: 'block.afterLoss' });
  const dayLimit = (balance * rules.maxDailyLossPct) / 100;
  const weekLimit = (balance * rules.maxWeeklyLossPct) / 100;
  if (pnlToday < 0 && -pnlToday >= dayLimit - 1e-9) blocks.push({ key: 'block.dailyLoss', params: { pct: rules.maxDailyLossPct } });
  if (pnlWeek < 0 && -pnlWeek >= weekLimit - 1e-9) blocks.push({ key: 'block.weeklyLoss', params: { pct: rules.maxWeeklyLossPct } });

  return { tradesToday, lossesToday, pnlToday, pnlWeek, blocks, allowed: blocks.length === 0 };
}

/** Avvisi automatici su un trade del diario. */
export function tradeFlags(trade: Trade, all: Trade[], rules: Rules): string[] {
  const flags: string[] = [];
  if (trade.lots > rules.maxLots + 1e-9) flags.push('flag.overMaxLots');
  if (forbiddenWindowNow(new Date(trade.openedAt), rules)) flags.push('flag.forbiddenTime');
  const day = romeDayKey(new Date(trade.openedAt));
  const t0 = new Date(trade.openedAt).getTime();
  const lossBefore = all.some(
    (o) =>
      o.id !== trade.id &&
      o.status === 'closed' &&
      (o.resultEur ?? 0) < 0 &&
      romeDayKey(new Date(o.openedAt)) === day &&
      new Date(o.closedAt ?? o.openedAt).getTime() <= t0,
  );
  if (lossBefore) flags.push('flag.afterLoss');
  return flags;
}
