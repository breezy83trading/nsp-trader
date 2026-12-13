import type { Timeframe } from './types';

export const TIMEFRAMES: Timeframe[] = ['1m', '3m', '5m', '15m', '30m', '1H', '4H', 'D', 'W'];

const HIGHER: Record<Timeframe, Timeframe | null> = {
  '1m': '5m',
  '3m': '15m',
  '5m': '15m',
  '15m': '1H',
  '30m': '4H',
  '1H': '4H',
  '4H': 'D',
  D: 'W',
  W: null,
};

/** Timeframe superiore da usare per il controllo del trend. W non ha superiore. */
export function higherTimeframe(tf: Timeframe): Timeframe | null {
  return HIGHER[tf];
}
