import type { Market } from './types';

export const DEFAULT_MARKETS: Market[] = [
  { id: 'gold', name: 'ORO', pointValue: 100, currency: 'USD', minLot: 0.01, lotStep: 0.01, spread: 0.3, builtIn: true, tvSymbol: 'OANDA:XAUUSD' },
  { id: 'silver', name: 'ARGENTO', pointValue: 5000, currency: 'USD', minLot: 0.01, lotStep: 0.01, spread: 0.03, builtIn: true, tvSymbol: 'OANDA:XAGUSD' },
];
