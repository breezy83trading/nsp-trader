import { chromium } from '@playwright/test';
import fs from 'node:fs';
const B = 'http://localhost:5173';
const b = await chromium.launch();
const errs = []; const ok = (c, m) => console.log((c ? 'OK   ' : 'FAIL ') + m);
const T0 = new Date('2026-12-15T10:00:00Z');
const seed = (p) => p.evaluate(() => new Promise((res) => {
  const r = indexedDB.open('nsp-trader');
  r.onsuccess = () => {
    const tx = r.result.transaction(['trades', 'images'], 'readwrite');
    tx.objectStore('images').put({ id: 'img1', blob: new Blob([new Uint8Array([255, 216, 255, 224, 1, 2, 3])], { type: 'image/jpeg' }), createdAt: '2026-12-14T09:00:00Z' });
    for (let i = 1; i <= 3; i++) tx.objectStore('trades').put({ id: 't' + i, openedAt: `2026-12-1${i}T09:00:00Z`, closedAt: `2026-12-1${i}T10:00:00Z`, marketId: 'gold', marketName: 'ORO', timeframe: '15m', direction: 'BUY', entry: 3721.5, stop: 3711, tp: null, lots: 0.01, pointValue: 100, currency: 'USD', eurusd: 1.05, exit: 3741.5, resultEur: 19.05, resultR: 1.9, status: 'closed', rulesRespected: true, forceReason: null, emotion: 'calm', note: i === 1 ? 'nota; con "virgolette"' : '', imageId: i === 1 ? 'img1' : null });
    tx.oncomplete = res;
  };
}));
const count = (p, store) => p.evaluate((s) => new Promise((res) => { const r = indexedDB.open('nsp-trader'); r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).count(); q.onsuccess = () => res(q.result); }; }), store);

// ---------- PC: download ----------
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, locale: 'it-IT', timezoneId: 'Europe/Rome', acceptDownloads: true });
const p = await ctx.newPage();
await p.clock.install({ time: T0 });
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const has = (re) => p.locator('main').getByText(re).first().waitFor({ timeout: 4000 }).then(() => true, () => false);
await p.goto(B + '/'); for (const x of ['Avanti', 'Avanti', 'Inizia']) await p.getByRole('button', { name: x }).click();
await seed(p);
await p.goto(B + '/#/journal'); await p.reload();
ok(await has('È ora di fare il backup del diario'), 'Diario: promemoria (mai fatto un backup)');
await p.getByRole('button', { name: /È ora di fare il backup/ }).click();
ok(await has('Non hai mai fatto un backup'), 'il promemoria porta alla scheda Backup');
// esporta
let [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Esporta backup completo' }).click()]);
ok(dl.suggestedFilename() === 'nsp-trader-backup-2026-12-15.json', 'nome file ' + dl.suggestedFilename());
const path = 'screenshots/_backup.json'; await dl.saveAs(path);
const j = JSON.parse(fs.readFileSync(path, 'utf8'));
ok(j.settings.lastBackupAt?.startsWith('2026-12-15T10:0'), 'il file porta la sua data di backup');
ok(j.format === 'nsp-trader-backup' && j.trades.length === 3 && j.images.length === 1 && j.markets.length === 2 && j.settings.balance === 995, 'backup contiene impostazioni, 2 mercati, 3 trade, 1 foto');
ok(await has('Ultimo backup:'), 'dopo l’export: "Ultimo backup" e niente promemoria');
// CSV
[dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /Esporta i trade in CSV/ }).click()]);
const csvPath = 'screenshots/_trade.csv'; await dl.saveAs(csvPath);
const csv = fs.readFileSync(csvPath, 'utf8');
ok(csv.charCodeAt(0) === 0xfeff && csv.includes('Apertura;Chiusura;Mercato') && csv.includes(';3721,5;3711;;0,01;') && csv.includes('"nota; con ""virgolette"""'), 'CSV per Excel italiano (; e virgola, accenti, testi protetti)');
// modifica i dati: saldo + cancella un trade
await p.evaluate(() => new Promise((res) => { const r = indexedDB.open('nsp-trader'); r.onsuccess = () => { const tx = r.result.transaction(['trades'], 'readwrite'); tx.objectStore('trades').delete('t2'); tx.oncomplete = res; }; }));
await p.reload();
ok((await count(p, 'trades')) === 2, 'dato cambiato: 2 trade');
// file rotto
await p.locator('#backup-file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"altro"}') });
ok(await has('Questo file non è un backup di NSP Trader.'), 'file sbagliato → errore, niente cambiato');
// import
await p.locator('#backup-file').setInputFiles(path);
ok(await has(/3 trade, 2 mercati, 0 lezioni personali, 1 foto/), 'anteprima del backup prima di sostituire');
await p.getByRole('button', { name: 'Sostituisci' }).click();
ok(await p.getByText('Backup importato').waitFor({ timeout: 4000 }).then(() => true, () => false), 'importato (messaggio con Annulla)');
ok((await count(p, 'trades')) === 3 && (await count(p, 'images')) === 1, 'round-trip: 3 trade e la foto tornati');
await p.getByRole('button', { name: 'Annulla' }).click();
await p.waitForTimeout(500);
ok((await count(p, 'trades')) === 2, '"Annulla" entro 5 s → torna come prima dell’import');
// round-trip foto identica
await p.locator('#backup-file').setInputFiles(path); await p.getByRole('button', { name: 'Sostituisci' }).click(); await p.waitForTimeout(5600);
const bytes = await p.evaluate(() => new Promise((res) => { const r = indexedDB.open('nsp-trader'); r.onsuccess = () => { const q = r.result.transaction('images').objectStore('images').get('img1'); q.onsuccess = async () => res([...new Uint8Array(await q.result.blob.arrayBuffer())]); }; }));
ok(JSON.stringify(bytes) === JSON.stringify([255, 216, 255, 224, 1, 2, 3]), 'foto identica byte per byte dopo il ritorno');
// 8 giorni dopo
await p.clock.setSystemTime(new Date(T0.getTime() + 8 * 86400000 + 3600000));
await p.goto(B + '/#/journal'); await p.reload();
ok(await has('È ora di fare il backup del diario'), 'dopo 8 giorni il promemoria torna');
await p.goto(B + '/#/settings'); await p.reload();
ok(await has('Ultimo backup 8 giorni fa'), 'Impostazioni: "Ultimo backup 8 giorni fa"');
fs.rmSync(path); fs.rmSync(csvPath);

// ---------- iPhone: screenshot ----------
for (const [loc, code, words] of [['it-IT', 'it', ['Avanti', 'Avanti', 'Inizia']], ['en-US', 'en', ['Next', 'Next', 'Start']], ['es-ES', 'es', ['Siguiente', 'Siguiente', 'Empezar']]]) {
  const m = await b.newContext({ viewport: { width: 390, height: 844 }, locale: loc, deviceScaleFactor: 3, isMobile: true, hasTouch: true, timezoneId: 'Europe/Rome' });
  const q = await m.newPage();
  await q.clock.install({ time: T0 });
  q.on('pageerror', (e) => errs.push(e.message)); q.on('console', (x) => x.type() === 'error' && errs.push(x.text()));
  await q.goto(B + '/'); for (const x of words) await q.getByRole('button', { name: x }).click();
  await seed(q);
  await q.goto(B + '/#/settings'); await q.reload();
  await q.locator('#backup').evaluate((e) => e.scrollIntoView({ block: 'start' }));
  await q.locator('#backup-file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(j)) });
  await q.waitForTimeout(400);
  await q.locator('#backup').evaluate((e) => e.scrollIntoView({ block: 'start' })); await q.waitForTimeout(200);
  const over = await q.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => !e.closest('.hscroll') && e.getBoundingClientRect().right > innerWidth + 1).length);
  ok(over === 0, `${code}: scheda Backup senza testo fuori schermo`);
  await q.screenshot({ path: `screenshots/iphone-${code}-30-backup.png` });
  if (code === 'it') {
    await q.goto(B + '/#/journal'); await q.reload(); await q.waitForTimeout(300);
    await q.screenshot({ path: 'screenshots/iphone-it-31-journal-backup-nudge.png' });
  }
  await m.close();
}
console.log(errs.length ? 'ERRORI: ' + errs.join('; ') : 'nessun errore JS/console');
await b.close();
