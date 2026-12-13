import type { L10n, Lang, Lesson, Timeframe } from './types';
import type { Issue } from './validate';

export const emptyL10n = (): L10n => ({ it: '', en: '', es: '' });

/** Testo nella lingua scelta; se manca, italiano, poi la prima lingua scritta. */
export function pick(text: L10n, lang: Lang): string {
  return text[lang]?.trim() || text.it?.trim() || text.en?.trim() || text.es?.trim() || '';
}

/** Una lezione vale per il filtro se non ha limiti o se li contiene. */
export function lessonMatches(l: Lesson, marketId: string | null, tf: Timeframe | null): boolean {
  if (marketId && l.markets.length && !l.markets.includes(marketId)) return false;
  if (tf && l.timeframes.length && !l.timeframes.includes(tf)) return false;
  return true;
}

export function sortLessons(ls: Lesson[]): Lesson[] {
  return [...ls].sort((a, b) => Number(!!b.builtIn) - Number(!!a.builtIn) || a.order - b.order);
}

/** Progresso sulle lezioni visibili: completate / totali. */
export function progress(ls: Lesson[], done: string[]): { done: number; total: number; pct: number } {
  const d = ls.filter((l) => done.includes(l.id)).length;
  return { done: d, total: ls.length, pct: ls.length ? Math.round((d / ls.length) * 100) : 0 };
}

/** Segna la lezione come fatta (senza duplicati). */
export function markDone(done: string[], id: string): string[] {
  return done.includes(id) ? done : [...done, id];
}

// ---------------- PIN dell'editor ----------------

export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin);
}

/** Il PIN non viene mai salvato in chiaro: solo la sua impronta SHA-256. */
export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode('nsp-trader-guide:' + pin);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function checkPin(pin: string, hash: string | null): Promise<boolean> {
  return hash !== null && (await hashPin(pin)) === hash;
}

// ---------------- Validazione editor ----------------

export function validateLesson(l: Lesson): Issue[] {
  const out: Issue[] = [];
  if (!l.title.it.trim()) out.push({ field: 'title', key: 'err.titleRequired' });
  if (!l.body.it.trim()) out.push({ field: 'body', key: 'err.bodyRequired' });
  if (l.quiz && !l.quiz.q.it.trim()) out.push({ field: 'quiz', key: 'err.quizRequired' });
  return out;
}
