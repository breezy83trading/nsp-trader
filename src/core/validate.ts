import type { Direction } from './types';

/** Errore di validazione: chiave di traduzione + parametri. */
export interface Issue {
  field: string;
  key: string;
  params?: Record<string, string | number>;
}

export function isPositiveNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0;
}

/** Controlla entrata, stop e TP rispetto alla direzione. Restituisce [] se tutto è valido. */
export function validatePrices(direction: Direction, entry: number | null, stop: number | null, tp: number | null): Issue[] {
  const issues: Issue[] = [];
  if (!isPositiveNumber(entry)) issues.push({ field: 'entry', key: 'err.entryRequired' });
  if (!isPositiveNumber(stop)) issues.push({ field: 'stop', key: 'err.stopRequired' });
  if (tp !== null && !isPositiveNumber(tp)) issues.push({ field: 'tp', key: 'err.tpInvalid' });
  if (issues.length) return issues;

  if (entry === stop) issues.push({ field: 'stop', key: 'err.stopEqualsEntry' });
  else if (direction === 'BUY' && stop! > entry!) issues.push({ field: 'stop', key: 'err.stopBuy' });
  else if (direction === 'SELL' && stop! < entry!) issues.push({ field: 'stop', key: 'err.stopSell' });

  if (tp !== null) {
    if (direction === 'BUY' && tp <= entry!) issues.push({ field: 'tp', key: 'err.tpBuy' });
    if (direction === 'SELL' && tp >= entry!) issues.push({ field: 'tp', key: 'err.tpSell' });
  }
  return issues;
}
