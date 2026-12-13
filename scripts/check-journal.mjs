import { chromium } from '@playwright/test';
import sharp from 'sharp';
const B = 'http://localhost:5173';
const b = await chromium.launch();
const errs = []; const ok = (c, m) => console.log((c ? 'OK   ' : 'FAIL ') + m);
const nb = (s) => s.replace(/ | /g, ' ');
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT', deviceScaleFactor: 3, isMobile: true, hasTouch: true, timezoneId: 'Europe/Rome' });
const p = await ctx.newPage();
await p.clock.install({ time: new Date('2026-12-14T10:00:00Z') });
const has = (re) => p.locator('main').getByText(re).first().waitFor({ timeout: 4000 }).then(() => true, () => false);
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(B + '/'); for (const x of ['Avanti', 'Avanti', 'Inizia']) await p.getByRole('button', { name: x }).click();
await p.goto(B + '/#/journal');
await p.waitForTimeout(400);
await p.screenshot({ path: 'screenshots/iphone-it-17-journal-empty.png' });

// aggiunta veloce: chiusa in perdita
const t0 = Date.now();
await p.getByRole('button', { name: 'Aggiungi trade' }).click();
await p.getByRole('button', { name: 'Salva' }).click();
ok(await p.getByText('Scrivi il prezzo di entrata').isVisible(), 'salva vuoto → errore entrata');
await p.getByLabel('Entrata', { exact: true }).fill('3721'); await p.getByLabel('Stop loss').fill('3711');
await p.getByRole('button', { name: /Usa 0,01/ }).click();
await p.getByLabel(/Prezzo di uscita/).fill('3711');
await p.getByRole('button', { name: 'Salva' }).click();
ok(Date.now() - t0 < 10000, `aggiunta veloce in ${((Date.now() - t0) / 1000).toFixed(1)} s (< 10 s)`);
ok((await has(/[−-]9,52\s€/)) && (await has(/[−-]1,0R/)), 'trade chiuso allo stop: −9,52 € e −1R');
ok(await has('Regole NON rispettate'), 'checklist non segnata → "Regole NON rispettate"');

// secondo trade: aperto, dopo la perdita, lotti oltre il massimo
await p.clock.runFor(60 * 60 * 1000);
await p.locator('.fab').click();
await p.getByLabel('Entrata', { exact: true }).fill('3730'); await p.getByLabel('Stop loss').fill('3720'); await p.getByLabel('Lotti', { exact: true }).fill('0,05');
await p.locator('#when').fill('2026-12-14T12:00');
await p.getByRole('switch', { name: 'Checklist rispettata' }).click();
await p.getByRole('button', { name: 'Fretta' }).click();
await p.getByRole('button', { name: 'Salva' }).click();
let txt = '';
ok((await has('Lotti oltre il massimo')) && (await has('Trade dopo una perdita')), 'avvisi automatici: lotti oltre il massimo + trade dopo una perdita');
ok(await has('APERTO'), 'trade aperto con badge APERTO');
await p.screenshot({ path: 'screenshots/iphone-it-18-journal-list.png' });

// dettaglio + chiusura dal prezzo
await p.getByRole('button', { name: /BUY ORO .* 12:00/ }).click();
await p.screenshot({ path: 'screenshots/iphone-it-19-journal-detail.png' });
await p.getByLabel('Prezzo di uscita').fill('3750');
txt = nb(await p.locator('main').innerText()); ok(/\+2(,0+)? ?R/.test(txt), 'anteprima chiusura: +2R'); if (!/\+2(,0+)? ?R/.test(txt)) console.log(txt.slice(0, 900));
await p.getByRole('button', { name: 'Chiudi trade' }).click();
ok(await has(/\+95,24\s€/), 'chiuso a 3750 con 0,05 lotti → +95,24 € (20 $ × 100 × 0,05 ÷ 1,05)');
// nota + foto + esempio guida
await p.getByLabel('Nota', { exact: true }).fill('Ottimo sweep sotto SSL'); await p.getByLabel('Nota', { exact: true }).blur();
const png = await sharp({ create: { width: 2400, height: 1600, channels: 3, background: '#123456' } }).png().toBuffer();
await p.locator('input[type=file]').setInputFiles({ name: 'chart.png', mimeType: 'image/png', buffer: png });
await p.locator('.photo img').waitFor({ timeout: 5000 });
const img = await p.evaluate(() => new Promise((res) => { const r = indexedDB.open('nsp-trader'); r.onsuccess = () => { const q = r.result.transaction('images').objectStore('images').getAll(); q.onsuccess = () => res(q.result.map((x) => ({ size: x.blob.size, type: x.blob.type }))); }; }));
ok(img.length === 1 && img[0].type === 'image/jpeg' && img[0].size < png.length, `foto compressa in JPEG (${img[0]?.size} byte, originale ${png.length})`);
await p.getByRole('button', { name: 'Trasforma in esempio della Guida' }).click();
ok(await p.getByRole('button', { name: 'Togli dagli esempi della Guida' }).waitFor({ timeout: 4000 }).then(() => true, () => false), '"Trasforma in esempio della Guida" attivo');
await p.locator('.photo').scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
await p.screenshot({ path: 'screenshots/iphone-it-20-journal-detail-closed.png' });
// persistenza
await p.reload();
await p.goto(B + '/#/journal');
await p.getByRole('button', { name: /BUY ORO .* 12:00/ }).click();
ok((await p.getByLabel('Nota', { exact: true }).inputValue()) === 'Ottimo sweep sotto SSL', 'dopo ricarica la nota c’è ancora');
// filtri
await p.getByRole('button', { name: 'Indietro' }).click();
await p.getByRole('button', { name: 'Filtri' }).click();
await p.getByRole('button', { name: 'Perdenti', exact: true }).click();
ok((await p.locator('.trade-row').count()) === 1, 'filtro perdenti → 1 trade');
await p.getByRole('button', { name: 'NON rispettate', exact: true }).click();
ok((await p.locator('.trade-row').count()) === 1, 'filtro perdenti + regole NON rispettate → 1');
await p.getByRole('button', { name: 'Vincenti', exact: true }).click();
ok(await p.getByText('Nessun trade con questi filtri.').isVisible(), 'vincenti + NON rispettate → nessuno');
await p.screenshot({ path: 'screenshots/iphone-it-21-journal-filters.png' });
await p.getByRole('button', { name: 'Togli i filtri' }).click();
// elimina con conferma + annulla
await p.locator('.trade-row').first().click();
await p.getByRole('button', { name: 'Elimina trade' }).click();
await p.getByRole('button', { name: 'Sì, elimina' }).click();
await p.waitForTimeout(300);
ok((await p.locator('.trade-row').count()) === 1, 'elimina con conferma → 1 trade rimasto');
await p.getByRole('button', { name: 'Annulla' }).click();
await p.waitForTimeout(300);
ok((await p.locator('.trade-row').count()) === 2, '"Annulla" entro 5 s → trade ripristinato');
// spagnolo / inglese lista
for (const l of ['Español', 'English']) {
  await p.goto(B + '/#/settings'); await p.getByRole('button', { name: l }).click(); await p.goto(B + '/#/journal');
  const over = await p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => !e.closest('.hscroll') && e.getBoundingClientRect().right > innerWidth + 1).length);
  ok(over === 0, `${l}: lista diario senza testo fuori schermo`);
  await p.screenshot({ path: `screenshots/iphone-${l === 'English' ? 'en' : 'es'}-18-journal-list.png` });
}
console.log(errs.length ? 'ERRORI: ' + errs.join('; ') : 'nessun errore JS/console');
await b.close();
