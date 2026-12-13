import { describe, expect, it } from 'vitest';
import { checkPin, hashPin, isValidPin, lessonMatches, markDone, pick, progress, sortLessons, validateLesson } from '../../src/core/lessons';
import { BUILT_IN_LESSONS } from '../../src/core/lessonContent';
import type { Lesson } from '../../src/core/types';

const L = (p: Partial<Lesson>): Lesson => ({
  id: 'x', order: 0, title: { it: 'Titolo', en: '', es: '' }, body: { it: 'Testo', en: '', es: '' }, chart: null, imageId: null,
  quiz: null, markets: [], timeframes: [], ...p,
});

describe('guida — testi', () => {
  it('lingua scelta, altrimenti italiano', () => {
    expect(pick({ it: 'Ciao', en: 'Hi', es: '' }, 'en')).toBe('Hi');
    expect(pick({ it: 'Ciao', en: 'Hi', es: '' }, 'es')).toBe('Ciao');
  });
  it('6 lezioni predefinite, tutte tradotte e con quiz', () => {
    expect(BUILT_IN_LESSONS).toHaveLength(6);
    for (const l of BUILT_IN_LESSONS) {
      for (const lang of ['it', 'en', 'es'] as const) {
        expect(l.title[lang].length, `${l.id} ${lang}`).toBeGreaterThan(3);
        expect(l.body[lang].length).toBeGreaterThan(40);
        expect(l.quiz?.q[lang].length).toBeGreaterThan(5);
        expect(l.quiz?.explain[lang].length).toBeGreaterThan(5);
      }
      expect(validateLesson(l)).toEqual([]);
    }
  });
});

describe('guida — filtri e progresso', () => {
  const ls = [L({ id: 'a' }), L({ id: 'b', markets: ['gold'] }), L({ id: 'c', timeframes: ['1H'] })];
  it('mercato', () => expect(ls.filter((l) => lessonMatches(l, 'silver', null)).map((l) => l.id)).toEqual(['a', 'c']));
  it('timeframe', () => expect(ls.filter((l) => lessonMatches(l, null, '15m')).map((l) => l.id)).toEqual(['a', 'b']));
  it('progresso', () => expect(progress(ls, ['a', 'zzz'])).toEqual({ done: 1, total: 3, pct: 33 }));
  it('segna fatta senza duplicati', () => expect(markDone(markDone([], 'a'), 'a')).toEqual(['a']));
  it('predefinite prima, poi per ordine', () =>
    expect(sortLessons([L({ id: 'u', order: 1 }), L({ id: 'b2', builtIn: true, order: 2 }), L({ id: 'b1', builtIn: true, order: 1 })]).map((l) => l.id)).toEqual(['b1', 'b2', 'u']));
});

describe('guida — PIN e editor', () => {
  it('PIN di 4–6 cifre', () => {
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('12a4')).toBe(false);
    expect(isValidPin('123')).toBe(false);
  });
  it('salva solo l’impronta e la verifica', async () => {
    const h = await hashPin('2580');
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toContain('2580');
    expect(await checkPin('2580', h)).toBe(true);
    expect(await checkPin('0000', h)).toBe(false);
    expect(await checkPin('2580', null)).toBe(false);
  });
  it('titolo e testo italiani obbligatori', () => {
    expect(validateLesson(L({ title: { it: ' ', en: 'x', es: '' } })).map((i) => i.key)).toEqual(['err.titleRequired']);
  });
});
