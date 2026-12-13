import type { Lang, Lesson, Market, Settings, Trade } from './types';
import { romeParts } from './time';

export const BACKUP_FORMAT = 'nsp-trader-backup';
/** Aumentare quando cambia la struttura del file; l'import accetta le versioni ≤ di questa. */
export const BACKUP_VERSION = 1;
export const BACKUP_REMIND_DAYS = 7;

export interface BackupImage {
  id: string;
  type: string;
  /** contenuto in base64 */
  data: string;
  createdAt: string;
}

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: number;
  appVersion: string;
  exportedAt: string;
  settings: Settings;
  markets: Market[];
  trades: Trade[];
  lessons: Lesson[];
  images: BackupImage[];
}

export type ParseResult = { ok: true; data: BackupFile } | { ok: false; key: string };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Controlla un file di backup prima di toccare qualsiasi dato. */
export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, key: 'err.backupJson' };
  }
  if (!isObj(raw) || raw.format !== BACKUP_FORMAT) return { ok: false, key: 'err.backupFormat' };
  if (!isNum(raw.version) || raw.version < 1) return { ok: false, key: 'err.backupFormat' };
  if (raw.version > BACKUP_VERSION) return { ok: false, key: 'err.backupNewer' };
  const arrays = ['markets', 'trades', 'lessons', 'images'] as const;
  if (!isObj(raw.settings) || arrays.some((k) => !Array.isArray(raw[k]))) return { ok: false, key: 'err.backupBroken' };
  const s = raw.settings;
  if (!isNum(s.balance) || !isNum(s.riskPct)) return { ok: false, key: 'err.backupBroken' };
  const okTrade = (t: unknown) =>
    isObj(t) && isStr(t.id) && isStr(t.openedAt) && isStr(t.marketId) && isNum(t.entry) && isNum(t.stop) && isNum(t.lots) && (t.direction === 'BUY' || t.direction === 'SELL');
  const okMarket = (m: unknown) => isObj(m) && isStr(m.id) && isStr(m.name) && isNum(m.pointValue);
  const okLesson = (l: unknown) => isObj(l) && isStr(l.id) && isObj(l.title) && isObj(l.body);
  const okImage = (i: unknown) => isObj(i) && isStr(i.id) && isStr(i.data);
  if (
    !(raw.trades as unknown[]).every(okTrade) ||
    !(raw.markets as unknown[]).every(okMarket) ||
    !(raw.lessons as unknown[]).every(okLesson) ||
    !(raw.images as unknown[]).every(okImage)
  )
    return { ok: false, key: 'err.backupBroken' };
  return { ok: true, data: raw as unknown as BackupFile };
}

/** Nome del file: nsp-trader-backup-2026-12-14.json (data di Roma). */
export function backupFileName(now: Date, ext: 'json' | 'csv' = 'json', kind = 'backup'): string {
  const p = romeParts(now);
  const d = `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
  return `nsp-trader-${kind}-${d}.${ext}`;
}

/** Va ricordato il backup? Solo se ci sono trade e l'ultimo è più vecchio di 7 giorni (o non c'è). */
export function backupDue(lastBackupAt: string | null, tradeCount: number, now: Date): boolean {
  if (tradeCount === 0) return false;
  if (!lastBackupAt) return true;
  return now.getTime() - new Date(lastBackupAt).getTime() > BACKUP_REMIND_DAYS * 86_400_000;
}

export function daysSince(iso: string, now: Date): number {
  return Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000);
}

// ---------------- base64 ----------------

export function bytesToBase64(bytes: Uint8Array): string {
  let s = '';
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode(...bytes.subarray(i, i + CH));
  return btoa(s);
}

export function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

// ---------------- CSV ----------------

/**
 * CSV dei trade per Excel/Numbers. In italiano e spagnolo: separatore ";" e virgola decimale
 * (come li aprono i fogli di calcolo con quelle impostazioni); in inglese "," e punto.
 */
export function tradesToCsv(trades: Trade[], lang: Lang, headers: string[]): string {
  const comma = lang !== 'en';
  const sep = comma ? ';' : ',';
  const num = (v: number | null) => (v === null || v === undefined ? '' : comma ? String(v).replace('.', ',') : String(v));
  const date = (iso: string | null) => {
    if (!iso) return '';
    const p = romeParts(new Date(iso));
    const z = (n: number) => String(n).padStart(2, '0');
    return `${p.y}-${z(p.m)}-${z(p.d)} ${z(p.hh)}:${z(p.mm)}`;
  };
  // tra virgolette solo se contiene il separatore, virgolette o a capo
  const cell = (v: string) => (v.includes(sep) || /["\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const rows = [...trades]
    .sort((a, b) => a.openedAt.localeCompare(b.openedAt))
    .map((t) =>
      [
        date(t.openedAt),
        date(t.closedAt),
        t.marketName,
        t.timeframe,
        t.direction,
        num(t.entry),
        num(t.stop),
        num(t.tp),
        num(t.lots),
        num(t.exit),
        num(t.resultEur === null ? null : Math.round(t.resultEur * 100) / 100),
        num(t.resultR === null ? null : Math.round(t.resultR * 100) / 100),
        t.status,
        t.rulesRespected ? '1' : '0',
        t.emotion ?? '',
        t.forceReason ?? '',
        t.note,
      ]
        .map((v) => cell(String(v)))
        .join(sep),
    );
  // BOM: Excel riconosce gli accenti
  return '﻿' + [headers.map(cell).join(sep), ...rows].join('\r\n') + '\r\n';
}

export const CSV_HEADER_KEYS = [
  'csv.opened',
  'csv.closed',
  'csv.market',
  'csv.tf',
  'csv.direction',
  'csv.entry',
  'csv.stop',
  'csv.tp',
  'csv.lots',
  'csv.exit',
  'csv.resultEur',
  'csv.resultR',
  'csv.status',
  'csv.rules',
  'csv.emotion',
  'csv.forceReason',
  'csv.note',
];
