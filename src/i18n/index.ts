import { computed, signal } from '@preact/signals';
import it from './it.json';
import en from './en.json';
import es from './es.json';
import type { Lang } from '../core/types';

export type Dict = Record<string, string>;
export const DICTS: Record<Lang, Dict> = { it, en, es };
export const LANGS: { code: Lang; label: string }[] = [
  { code: 'it', label: 'Italiano' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
];

const LOCALE: Record<Lang, string> = { it: 'it-IT', en: 'en-GB', es: 'es-ES' };

/** Lingua del telefono se supportata, altrimenti italiano. */
export function detectLang(navLangs: readonly string[] = typeof navigator !== 'undefined' ? navigator.languages : []): Lang {
  for (const l of navLangs) {
    const code = l.slice(0, 2).toLowerCase();
    if (code === 'it' || code === 'en' || code === 'es') return code;
  }
  return 'it';
}

export const lang = signal<Lang>(detectLang());
export const locale = computed(() => LOCALE[lang.value]);

export type Params = Record<string, string | number>;

/** Traduce una chiave. Se manca nella lingua scelta usa l'italiano, poi la chiave stessa. */
export function t(key: string, params?: Params): string {
  // singolare: se c'è "chiave.one" e n vale 1, si usa quella
  const k = params?.n === 1 && (DICTS[lang.value][key + '.one'] ?? DICTS.it[key + '.one']) ? key + '.one' : key;
  const s = DICTS[lang.value][k] ?? DICTS.it[k] ?? key;
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in params ? String(params[k]) : `{${k}}`));
}

// ---------- Formati ----------
const cache = new Map<string, Intl.NumberFormat>();
function nf(opts: Intl.NumberFormatOptions): Intl.NumberFormat {
  opts = { useGrouping: 'always' as never, ...opts };
  const k = locale.value + JSON.stringify(opts);
  let f = cache.get(k);
  if (!f) cache.set(k, (f = new Intl.NumberFormat(locale.value, opts)));
  return f;
}

export const fmtEur = (v: number) => nf({ style: 'currency', currency: 'EUR' }).format(v);
export const fmtUsd = (v: number) => nf({ style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' }).format(v);
export const fmtMoney = (v: number, ccy: 'EUR' | 'USD') => (ccy === 'EUR' ? fmtEur(v) : fmtUsd(v));
export const fmtNum = (v: number, min = 0, max = 2) => nf({ minimumFractionDigits: min, maximumFractionDigits: max }).format(v);
export const fmtPct = (v: number, digits = 2) => nf({ style: 'percent', minimumFractionDigits: 0, maximumFractionDigits: digits }).format(v / 100);
export const fmtLots = (v: number) => nf({ minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(v);
/** Numero per i campi di testo: senza separatore delle migliaia, così si può modificare. */
export const fmtInput = (v: number, max = 6) => nf({ useGrouping: false, maximumFractionDigits: max }).format(v);
/** Traduce un errore di validazione. */
export const tIssue = (i: { key: string; params?: Params } | null | undefined) => (i ? t(i.key, i.params) : null);
export const fmtR = (v: number) => (v > 0 ? '+' : '') + nf({ minimumFractionDigits: 1, maximumFractionDigits: 2 }).format(v) + 'R';

export const fmtDateTime = (iso: string) =>
  new Intl.DateTimeFormat(locale.value, { timeZone: 'Europe/Rome', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
export const fmtTime = (iso: string) =>
  new Intl.DateTimeFormat(locale.value, { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
export const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat(locale.value, { timeZone: 'Europe/Rome', dateStyle: 'medium' }).format(new Date(iso));

/** Legge un numero scritto dall'utente accettando sia "1.234,56" che "1234.56". */
export function parseNumber(input: string): number | null {
  let s = input.trim().replace(/\s|€|\$|%/g, '');
  if (!s) return null;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma > -1 && lastDot > -1) {
    // il separatore decimale è l'ultimo che compare
    s = lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (lastComma > -1) {
    s = s.replace(',', '.');
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
