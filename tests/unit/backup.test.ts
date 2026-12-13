import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { backupDue, backupFileName, base64ToBytes, bytesToBase64, parseBackup, tradesToCsv, BACKUP_VERSION } from '../../src/core/backup';
import { exportAll, importAll } from '../../src/db/backup';
import { DB_NAME, openDb, resetDbHandle } from '../../src/db/schema';
import * as repo from '../../src/db/repo';
import { BUILT_IN_LESSONS } from '../../src/core/lessonContent';
import type { Trade } from '../../src/core/types';

const trade = (p: Partial<Trade> = {}): Trade => ({
  id: 't1', openedAt: '2026-12-14T09:00:00Z', closedAt: '2026-12-14T10:00:00Z', marketId: 'gold', marketName: 'ORO', timeframe: '15m',
  direction: 'BUY', entry: 3721.5, stop: 3711, tp: null, lots: 0.01, pointValue: 100, currency: 'USD', eurusd: 1.05, exit: 3741.5,
  resultEur: 19.047619, resultR: 1.904762, status: 'closed', rulesRespected: false, forceReason: 'ero sicuro; "troppo"', emotion: 'rush',
  note: 'riga 1\nriga 2', imageId: 'img1', ...p,
});

async function wipe() {
  await resetDbHandle();
  await new Promise<void>((res) => { const r = indexedDB.deleteDatabase(DB_NAME); r.onsuccess = () => res(); r.onerror = () => res(); });
}

describe('backup — controlli sul file', () => {
  it('JSON rotto, formato sbagliato, versione futura', () => {
    expect(parseBackup('{oops')).toEqual({ ok: false, key: 'err.backupJson' });
    expect(parseBackup('{"format":"altro"}')).toEqual({ ok: false, key: 'err.backupFormat' });
    expect(parseBackup(JSON.stringify({ format: 'nsp-trader-backup', version: BACKUP_VERSION + 1 }))).toEqual({ ok: false, key: 'err.backupNewer' });
  });
  it('trade danneggiato → rifiutato', () => {
    const f = { format: 'nsp-trader-backup', version: 1, settings: { balance: 995, riskPct: 1.5 }, markets: [], trades: [{ id: 'x' }], lessons: [], images: [] };
    expect(parseBackup(JSON.stringify(f))).toEqual({ ok: false, key: 'err.backupBroken' });
  });
  it('promemoria dopo 7 giorni solo se ci sono trade', () => {
    const now = new Date('2026-12-15T12:00:00Z');
    expect(backupDue(null, 0, now)).toBe(false);
    expect(backupDue(null, 3, now)).toBe(true);
    expect(backupDue('2026-12-09T12:00:00Z', 3, now)).toBe(false);
    expect(backupDue('2026-12-07T12:00:00Z', 3, now)).toBe(true);
  });
  it('nome file con data di Roma', () => expect(backupFileName(new Date('2026-12-14T23:30:00Z'))).toBe('nsp-trader-backup-2026-12-15.json'));
  it('base64 andata e ritorno', () => {
    const b = new Uint8Array(70000).map((_, i) => i % 256);
    expect([...base64ToBytes(bytesToBase64(b))]).toEqual([...b]);
  });
});

describe('backup — CSV', () => {
  const H = ['Apertura', 'Chiusura', 'Mercato', 'TF', 'Direzione', 'Entrata', 'Stop', 'TP', 'Lotti', 'Uscita', 'Risultato €', 'R', 'Stato', 'Regole', 'Emozione', 'Motivo', 'Nota'];
  it('italiano: ; e virgola decimale, ora di Roma, testi protetti', () => {
    const csv = tradesToCsv([trade()], 'it', H);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const [head, row] = csv.slice(1).split('\r\n');
    expect(head.split(';')).toHaveLength(17);
    expect(row).toBe('2026-12-14 10:00;2026-12-14 11:00;ORO;15m;BUY;3721,5;3711;;0,01;3741,5;19,05;1,9;closed;0;rush;"ero sicuro; ""troppo""";"riga 1\nriga 2"');
    expect(csv).toContain('"riga 1\nriga 2"');
  });
  it('inglese: , e punto', () => expect(tradesToCsv([trade({ note: '' , forceReason: null })], 'en', H).split('\r\n')[1]).toContain(',3721.5,3711,,0.01,'));
});

describe('backup — andata e ritorno completo', () => {
  beforeEach(wipe);
  it('esporta, cancella tutto, importa: tutto torna uguale (foto comprese)', async () => {
    const { settings } = await repo.loadSettings('it');
    await repo.saveSettings({ ...settings, balance: 1234.56, guideDone: ['b-signal'] });
    await repo.loadMarkets();
    await repo.putMarket({ id: 'nas', name: 'NASDAQ', pointValue: 1, currency: 'USD', minLot: 0.1, lotStep: 0.1, spread: 1 });
    await repo.putTrade(trade());
    await repo.putLesson({ ...BUILT_IN_LESSONS[0], id: 'mine', builtIn: false });
    const bytes = new Uint8Array([255, 216, 255, 1, 2, 3, 0, 9]);
    await repo.putImage('img1', new Blob([bytes], { type: 'image/jpeg' }));

    const file = await exportAll(new Date('2026-12-15T10:00:00Z'));
    const text = JSON.stringify(file);
    await wipe();
    const parsed = parseBackup(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    await importAll(parsed.data, 'it');

    expect((await repo.loadSettings('it')).settings.balance).toBe(1234.56);
    expect((await repo.loadSettings('it')).settings.guideDone).toEqual(['b-signal']);
    expect((await repo.loadMarkets()).map((m) => m.id).sort()).toEqual(['gold', 'nas', 'silver']);
    expect(await repo.loadTrades()).toEqual([trade()]);
    expect((await repo.loadLessons()).map((l) => l.id)).toEqual(['mine']);
    const img = await repo.getImage('img1');
    expect([...new Uint8Array(await img!.arrayBuffer())]).toEqual([...bytes]);
    expect(img!.type).toBe('image/jpeg');
  });
  it('import sostituisce: i dati vecchi spariscono', async () => {
    await repo.putTrade(trade({ id: 'vecchio' }));
    const db = await openDb();
    const f = await exportAll();
    await importAll({ ...f, trades: [trade({ id: 'nuovo' })] }, 'it');
    expect((await db.getAll('trades')).map((t) => t.id)).toEqual(['nuovo']);
  });
});

describe('backup — data dell’ultimo backup', () => {
  beforeEach(wipe);
  it('il file esportato porta la propria data; la copia di sicurezza no', async () => {
    await repo.loadSettings('it').then(({ settings }) => repo.saveSettings(settings));
    const now = new Date('2026-12-15T10:00:00Z');
    expect((await exportAll(now)).settings.lastBackupAt).toBe(now.toISOString());
    expect((await exportAll(now, false)).settings.lastBackupAt).toBeNull();
  });
});
