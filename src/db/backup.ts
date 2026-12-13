import { openDb } from './schema';
import { normalizeSettings } from './repo';
import { APP_VERSION } from '../core/defaults';
import { BACKUP_FORMAT, BACKUP_VERSION, base64ToBytes, bytesToBase64, type BackupFile } from '../core/backup';
import type { Lang } from '../core/types';

const SETTINGS_KEY = 'settings';

/**
 * Legge tutto da IndexedDB e prepara il file di backup (foto comprese).
 * `asBackup`: il file stesso è un backup, quindi porta già la sua data come "ultimo backup"
 * (così dopo averlo reimportato il promemoria non riparte da zero).
 */
export async function exportAll(now = new Date(), asBackup = true): Promise<BackupFile> {
  const db = await openDb();
  const [settings, markets, trades, lessons, images] = await Promise.all([
    db.get('kv', SETTINGS_KEY),
    db.getAll('markets'),
    db.getAll('trades'),
    db.getAll('lessons'),
    db.getAll('images'),
  ]);
  const imgs = await Promise.all(
    images.map(async (i) => ({
      id: i.id,
      type: i.blob.type || 'image/jpeg',
      data: bytesToBase64(new Uint8Array(await i.blob.arrayBuffer())),
      createdAt: i.createdAt,
    })),
  );
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    appVersion: APP_VERSION,
    exportedAt: now.toISOString(),
    settings: (asBackup && settings ? { ...(settings as BackupFile['settings']), lastBackupAt: now.toISOString() } : settings) as BackupFile['settings'],
    markets,
    trades,
    lessons,
    images: imgs,
  };
}

/**
 * Sostituisce tutti i dati con quelli del backup, in una sola transazione:
 * se qualcosa va storto non cambia niente.
 */
export async function importAll(b: BackupFile, lang: Lang): Promise<void> {
  const db = await openDb();
  const settings = normalizeSettings(b.settings, lang);
  const images = b.images.map((i) => ({ id: i.id, blob: new Blob([base64ToBytes(i.data)], { type: i.type || 'image/jpeg' }), createdAt: i.createdAt }));
  const tx = db.transaction(['kv', 'markets', 'trades', 'lessons', 'images'], 'readwrite');
  const st = {
    kv: tx.objectStore('kv'),
    markets: tx.objectStore('markets'),
    trades: tx.objectStore('trades'),
    lessons: tx.objectStore('lessons'),
    images: tx.objectStore('images'),
  };
  await Promise.all([st.markets.clear(), st.trades.clear(), st.lessons.clear(), st.images.clear()]);
  await Promise.all([
    st.kv.put(settings, SETTINGS_KEY),
    ...b.markets.map((m) => st.markets.put(m)),
    ...b.trades.map((t) => st.trades.put(t)),
    ...b.lessons.map((l) => st.lessons.put(l)),
    ...images.map((i) => st.images.put(i)),
  ]);
  await tx.done;
}
