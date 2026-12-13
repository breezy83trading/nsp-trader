import { describe, expect, it } from 'vitest';
import { DICTS, detectLang, fmtEur, fmtPct, lang, parseNumber, t } from '../../src/i18n';

describe('lingue', () => {
  it('le 3 lingue hanno le stesse chiavi (le forme singolari ".one" servono solo dove la lingua le richiede)', () => {
    const base = (d: Record<string, string>) => Object.keys(d).filter((k) => !k.endsWith('.one')).sort();
    expect(base(DICTS.en)).toEqual(base(DICTS.it));
    expect(base(DICTS.es)).toEqual(base(DICTS.it));
    for (const d of Object.values(DICTS)) for (const k of Object.keys(d)) if (k.endsWith('.one')) expect(DICTS.it[k.slice(0, -4)], k).toBeDefined();
  });
  it('singolare e plurale', () => {
    lang.value = 'it';
    expect(t('checklist.missing', { n: 1 })).toBe('Rispondi alle domande: ne manca 1');
    expect(t('checklist.missing', { n: 4 })).toBe('Rispondi alle domande: ne mancano 4');
    lang.value = 'en';
    expect(t('checklist.missing', { n: 4 })).toBe('Answer the questions: 4 left');
    expect(t('journal.count', { n: 1 })).toBe('1 trade');
    expect(t('journal.count', { n: 2 })).toBe('2 trades');
    lang.value = 'es';
    expect(t('checklist.missing', { n: 1 })).toBe('Responde a las preguntas: falta 1');
    expect(t('checklist.missing', { n: 4 })).toBe('Responde a las preguntas: faltan 4');
    expect(t('journal.count', { n: 1 })).toBe('1 operación');
    lang.value = 'it';
  });
  it('nessun testo vuoto', () => {
    for (const d of Object.values(DICTS)) for (const v of Object.values(d)) expect(v.trim()).not.toBe('');
  });
  it('lingua del telefono, altrimenti italiano', () => {
    expect(detectLang(['es-AR'])).toBe('es');
    expect(detectLang(['en-US', 'it'])).toBe('en');
    expect(detectLang(['de-DE', 'fr'])).toBe('it');
    expect(detectLang([])).toBe('it');
  });
  it('formato italiano 1.234,56 €', () => {
    lang.value = 'it';
    expect(fmtEur(1234.56).replace(/ /g, ' ')).toBe('1.234,56 €');
    expect(fmtPct(1.53).replace(/ /g, ' ')).toBe('1,53%');
  });
  it('parametri nei testi', () => {
    lang.value = 'it';
    expect(t('block.maxTrades', { n: 3 })).toBe('Hai già fatto 3 trade oggi');
  });
  it('legge numeri scritti in tanti modi', () => {
    expect(parseNumber('3721')).toBe(3721);
    expect(parseNumber('3.721,50')).toBe(3721.5);
    expect(parseNumber('3,721.50')).toBe(3721.5);
    expect(parseNumber('1,5')).toBe(1.5);
    expect(parseNumber('995 €')).toBe(995);
    expect(parseNumber('abc')).toBeNull();
    expect(parseNumber('')).toBeNull();
  });
});
