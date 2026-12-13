import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Lesson, Market, Settings, Trade } from '../core/types';

export const DB_NAME = 'nsp-trader';
/** Aumentare di 1 a ogni cambio di struttura e aggiungere il caso in `migrate`. */
export const DB_VERSION = 1;

export interface ImageRecord {
  id: string;
  blob: Blob;
  createdAt: string;
}

export interface NspDB extends DBSchema {
  kv: { key: string; value: unknown };
  markets: { key: string; value: Market };
  trades: { key: string; value: Trade; indexes: { openedAt: string } };
  images: { key: string; value: ImageRecord };
  lessons: { key: string; value: Lesson };
}

export type DB = IDBPDatabase<NspDB>;

/**
 * Migrazioni sicure: ogni versione aggiunge solo ciò che manca, senza cancellare dati.
 * I casi scorrono in cascata (niente `break`) così un utente fermo alla v1 riceve tutte le successive.
 */
function migrate(db: IDBPDatabase<NspDB>, oldVersion: number) {
  switch (oldVersion) {
    case 0: {
      db.createObjectStore('kv');
      db.createObjectStore('markets', { keyPath: 'id' });
      const trades = db.createObjectStore('trades', { keyPath: 'id' });
      trades.createIndex('openedAt', 'openedAt');
      db.createObjectStore('images', { keyPath: 'id' });
      db.createObjectStore('lessons', { keyPath: 'id' });
    }
    // case 1: (futura v2) ...
  }
}

let dbp: Promise<DB> | null = null;

export function openDb(name = DB_NAME): Promise<DB> {
  if (!dbp) {
    dbp = openDB<NspDB>(name, DB_VERSION, {
      upgrade: (db, oldVersion) => migrate(db, oldVersion),
      blocked: () => console.warn('DB bloccato da un’altra scheda'),
    });
  }
  return dbp;
}

/** Solo per i test. */
export async function resetDbHandle() {
  if (dbp) (await dbp).close();
  dbp = null;
}

export type { Settings };
