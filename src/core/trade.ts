import type { Trade } from './types';
import { toEur } from './money';

type Priced = Pick<Trade, 'direction' | 'entry' | 'stop' | 'lots' | 'pointValue' | 'currency' | 'eurusd'>;

/** Rischio iniziale in € del trade (1R). */
export function riskEurOf(t: Priced): number {
  return toEur(Math.abs(t.entry - t.stop) * t.pointValue * t.lots, t.currency, t.eurusd);
}

/** Chiusura dal prezzo di uscita → risultato € e R. */
export function resultFromExit(t: Priced, exit: number): { resultEur: number; resultR: number } {
  const sign = t.direction === 'BUY' ? 1 : -1;
  const move = (exit - t.entry) * sign;
  const resultEur = toEur(move * t.pointValue * t.lots, t.currency, t.eurusd);
  const resultR = move / Math.abs(t.entry - t.stop);
  return { resultEur, resultR };
}

/** Chiusura dal risultato in € → R. */
export function rFromResult(t: Priced, resultEur: number): number {
  const risk = riskEurOf(t);
  return risk > 0 ? resultEur / risk : 0;
}
