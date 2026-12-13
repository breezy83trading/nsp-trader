import { computed, effect, signal } from '@preact/signals';
import { detectLang, lang } from '../i18n';
import * as repo from '../db/repo';
import type { Lesson, Market, Settings, Trade } from '../core/types';
import { BUILT_IN_LESSONS } from '../core/lessonContent';
import { sortLessons } from '../core/lessons';

/** Stato dell'app in memoria; ogni modifica viene salvata subito in IndexedDB. */
export const settings = signal<Settings | null>(null);
export const markets = signal<Market[]>([]);
export const trades = signal<Trade[]>([]);
export const ready = signal(false);
export const loadError = signal<string | null>(null);

/** lezioni scritte dall'utente (quelle predefinite sono nel codice) */
export const userLessons = signal<Lesson[]>([]);
export const allLessons = computed(() => sortLessons([...BUILT_IN_LESSONS, ...userLessons.value]));

export const visibleMarkets = computed(() => markets.value.filter((m) => !m.hidden));

export async function initStore() {
  try {
    const { settings: s } = await repo.loadSettings(detectLang());
    markets.value = await repo.loadMarkets();
    trades.value = await repo.loadTrades();
    userLessons.value = await repo.loadLessons();
    settings.value = s;
    lang.value = s.lang;
    ready.value = true;
  } catch (e) {
    loadError.value = String(e);
  }
}

// La lingua cambiata dall'interfaccia viene salvata nelle impostazioni.
effect(() => {
  const l = lang.value;
  const s = settings.peek();
  if (s && s.lang !== l) void updateSettings({ lang: l });
  if (typeof document !== 'undefined') document.documentElement.lang = l;
});

let saveChain: Promise<void> = Promise.resolve();

/** Aggiorna le impostazioni e le salva (in ordine, senza sovrapposizioni). */
export function updateSettings(patch: Partial<Settings>): Promise<void> {
  const cur = settings.value;
  if (!cur) return Promise.resolve();
  const next: Settings = { ...cur, ...patch };
  settings.value = next;
  saveChain = saveChain.then(() => repo.saveSettings(next)).catch((e) => console.error(e));
  return saveChain;
}

export async function saveMarket(m: Market) {
  await repo.putMarket(m);
  const others = markets.value.filter((x) => x.id !== m.id);
  markets.value = [...others, m].sort(
    (a, b) => Number(!!b.builtIn) - Number(!!a.builtIn) || a.name.localeCompare(b.name),
  );
}

export async function removeMarket(id: string) {
  await repo.deleteMarket(id);
  markets.value = markets.value.filter((m) => m.id !== id);
}

export function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

const byOpened = (a: Trade, b: Trade) => b.openedAt.localeCompare(a.openedAt);

export async function saveTrade(t: Trade) {
  await repo.putTrade(t);
  trades.value = [t, ...trades.value.filter((x) => x.id !== t.id)].sort(byOpened);
}

export async function removeTrade(id: string) {
  await repo.deleteTrade(id);
  trades.value = trades.value.filter((x) => x.id !== id);
}

export async function saveLesson(l: Lesson) {
  await repo.putLesson(l);
  userLessons.value = [...userLessons.value.filter((x) => x.id !== l.id), l];
}

export async function removeLesson(id: string) {
  await repo.deleteLesson(id);
  userLessons.value = userLessons.value.filter((x) => x.id !== id);
}
