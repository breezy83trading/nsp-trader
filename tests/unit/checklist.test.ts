import { describe, expect, it } from 'vitest';
import { isValidForceReason, questionsOf, verdict, DEFAULT_QUESTIONS } from '../../src/core/checklist';
import type { DayStatus } from '../../src/core/rules';

const okDay: DayStatus = { tradesToday: 0, lossesToday: 0, pnlToday: 0, pnlWeek: 0, blocks: [], allowed: true };
const auto = { forbidden: null, day: okDay };

describe('checklist', () => {
  it('domande di default se l’utente non ne ha scritte', () => {
    expect(questionsOf([])).toEqual(DEFAULT_QUESTIONS);
    expect(questionsOf(['  ', ''])).toEqual(DEFAULT_QUESTIONS);
    expect(questionsOf(['Mia domanda'])).toEqual(['Mia domanda']);
  });
  it('tutte SÌ → PUOI ENTRARE (6/6)', () => {
    expect(verdict([true, true, true, true], auto)).toEqual({ kind: 'go', done: 6, total: 6 });
  });
  it('risposte mancanti → in attesa', () => {
    const v = verdict([true, null, true, null], auto);
    expect(v).toEqual({ kind: 'pending', done: 4, total: 6, missing: 2 });
  });
  it('anche un NO → NON ENTRARE con l’indice della domanda', () => {
    const v = verdict([true, false, true, true], auto);
    expect(v.kind).toBe('no');
    if (v.kind === 'no') expect(v.noIndexes).toEqual([1]);
  });
  it('orario vietato → bloccato con motivo', () => {
    const v = verdict([true, true, true, true], { forbidden: { start: '22:00', end: '23:00' }, day: okDay });
    expect(v.kind).toBe('blocked');
    if (v.kind === 'blocked') {
      expect(v.reasons[0]).toEqual({ key: 'block.forbiddenTime', params: { start: '22:00', end: '23:00' } });
      expect(v.done).toBe(5);
    }
  });
  it('limiti superati → bloccato anche con tutte SÌ', () => {
    const day = { ...okDay, allowed: false, blocks: [{ key: 'block.afterLoss' }] };
    const v = verdict([true, true, true, true], { forbidden: null, day });
    expect(v.kind).toBe('blocked');
    if (v.kind === 'blocked') expect(v.reasons).toEqual([{ key: 'block.afterLoss' }]);
  });
  it('motivo per forzare: almeno 10 caratteri veri', () => {
    expect(isValidForceReason('boh')).toBe(false);
    expect(isValidForceReason('          ')).toBe(false);
    expect(isValidForceReason('setup perfetto su 4H')).toBe(true);
  });
});

import { isMarketClosed } from '../../src/core/time';
describe('mercato chiuso nel weekend (ora di Roma)', () => {
  it('venerdì 23:00 → domenica 23:00', () => {
    expect(isMarketClosed(new Date('2026-12-18T21:59:00Z'))).toBe(false); // ven 22:59
    expect(isMarketClosed(new Date('2026-12-18T22:00:00Z'))).toBe(true); // ven 23:00
    expect(isMarketClosed(new Date('2026-12-19T12:00:00Z'))).toBe(true); // sab
    expect(isMarketClosed(new Date('2026-12-20T21:59:00Z'))).toBe(true); // dom 22:59
    expect(isMarketClosed(new Date('2026-12-20T22:00:00Z'))).toBe(false); // dom 23:00
    expect(isMarketClosed(new Date('2026-12-16T12:00:00Z'))).toBe(false); // mer
  });
  it('nel weekend la checklist dice NO con "mercato chiuso"', () => {
    const v = verdict([true, true, true, true], { forbidden: null, closed: true, day: { tradesToday: 0, lossesToday: 0, pnlToday: 0, pnlWeek: 0, blocks: [], allowed: true } });
    expect(v.kind).toBe('blocked');
    if (v.kind === 'blocked') expect(v.reasons[0].key).toBe('block.marketClosed');
  });
});
