import { openDb } from './schema';
import { DEFAULT_MARKETS } from '../core/markets';
import { defaultSettings, DEFAULT_RULES } from '../core/defaults';
import type { Lang, Market, Settings, Trade, Lesson } from '../core/types';

const SETTINGS_KEY = 'settings';

/**
 * Completa impostazioni salvate da versioni precedenti con i valori mancanti,
 * senza toccare quelli già presenti.
 */
export function normalizeSettings(raw: Partial<Settings> | undefined, lang: Lang): Settings {
  const d = defaultSettings(lang);
  if (!raw) return d;
  return { ...d, ...raw, rules: { ...DEFAULT_RULES, ...(raw.rules ?? {}) } };
}

export async function loadSettings(lang: Lang): Promise<{ settings: Settings; isNew: boolean }> {
  const db = await openDb();
  const raw = (await db.get('kv', SETTINGS_KEY)) as Partial<Settings> | undefined;
  return { settings: normalizeSettings(raw, lang), isNew: !raw };
}

export async function saveSettings(s: Settings): Promise<void> {
  const db = await openDb();
  await db.put('kv', structuredClone(s), SETTINGS_KEY);
}

export async function loadMarkets(): Promise<Market[]> {
  const db = await openDb();
  let all = await db.getAll('markets');
  if (all.length === 0) {
    const tx = db.transaction('markets', 'readwrite');
    await Promise.all([...DEFAULT_MARKETS.map((m) => tx.store.put(m)), tx.done]);
    all = [...DEFAULT_MARKETS];
  }
  // prima i predefiniti, poi in ordine alfabetico
  return all.sort((a, b) => Number(!!b.builtIn) - Number(!!a.builtIn) || a.name.localeCompare(b.name));
}

export async function putMarket(m: Market): Promise<void> {
  const db = await openDb();
  await db.put('markets', structuredClone(m));
}

export async function deleteMarket(id: string): Promise<void> {
  const db = await openDb();
  await db.delete('markets', id);
}

// ---------------- Trade ----------------

export async function loadTrades(): Promise<Trade[]> {
  const db = await openDb();
  return (await db.getAllFromIndex('trades', 'openedAt')).reverse(); // più recenti prima
}

export async function putTrade(t: Trade): Promise<void> {
  const db = await openDb();
  await db.put('trades', structuredClone(t));
}

export async function deleteTrade(id: string): Promise<void> {
  const db = await openDb();
  await db.delete('trades', id);
}

// ---------------- Immagini ----------------

export async function putImage(id: string, blob: Blob): Promise<void> {
  const db = await openDb();
  await db.put('images', { id, blob, createdAt: new Date().toISOString() });
}

export async function getImage(id: string): Promise<Blob | null> {
  const db = await openDb();
  return (await db.get('images', id))?.blob ?? null;
}

export async function deleteImage(id: string): Promise<void> {
  const db = await openDb();
  await db.delete('images', id);
}

// ---------------- Lezioni personali ----------------

export async function loadLessons(): Promise<Lesson[]> {
  const db = await openDb();
  return db.getAll('lessons');
}

export async function putLesson(l: Lesson): Promise<void> {
  const db = await openDb();
  await db.put('lessons', structuredClone(l));
}

export async function deleteLesson(id: string): Promise<void> {
  const db = await openDb();
  await db.delete('lessons', id);
}
