import type { Currency } from './types';

/** Arrotonda a n decimali evitando gli errori dei numeri in virgola mobile (es. 1.005 → 1.01). */
export function round(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return value;
  const f = 10 ** decimals;
  return Math.round((value + Number.EPSILON * Math.sign(value)) * f) / f;
}

/** Numero di decimali di un passo (0.01 → 2, 0.1 → 1, 1 → 0). */
export function stepDecimals(step: number): number {
  const s = String(step);
  if (s.includes('e-')) return Number(s.split('e-')[1]);
  const i = s.indexOf('.');
  return i < 0 ? 0 : s.length - i - 1;
}

/** Arrotonda PER DIFETTO al passo (mai per eccesso). */
export function floorToStep(value: number, step: number): number {
  if (step <= 0) return value;
  const n = Math.floor(value / step + 1e-9);
  return round(n * step, stepDecimals(step));
}

/** Converte un importo nella valuta del mercato in euro. eurusd = quanti USD vale 1 EUR. */
export function toEur(amount: number, currency: Currency, eurusd: number): number {
  return currency === 'EUR' ? amount : amount / eurusd;
}
