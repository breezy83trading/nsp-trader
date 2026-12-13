import { chromium } from '@playwright/test';
const B = 'http://localhost:5173';
const b = await chromium.launch();
const errs = []; const ok = (c, m) => console.log((c ? 'OK   ' : 'FAIL ') + m);
const nb = (s) => s.replace(/ | /g, ' ');

// 12 trade chiusi: 7 a dicembre (3 in settimana 51), 5 a novembre
const mk = (i, day, hh, eur, p = {}) => ({
  id: 't' + i, openedAt: `${day}T${hh}:00:00Z`, closedAt: `${day}T${hh}:30:00Z`, marketId: 'gold', marketName: 'ORO', timeframe: '15m',
  direction: 'BUY', entry: 3721, stop: 3711, tp: null, lots: 0.01, pointValue: 100, currency: 'USD', eurusd: 1.05, exit: null,
  resultEur: eur, resultR: Math.round((eur / 9.5238) * 100) / 100, status: 'closed', rulesRespected: true, forceReason: null,
  emotion: 'calm', note: '', imageId: null, ...p,
});
const T = [
  mk(1, '2026-11-03', '09', 19.05), mk(2, '2026-11-05', '09', -9.52), mk(3, '2026-11-10', '14', 28.57, { emotion: null }),
  mk(4, '2026-11-17', '09', -9.52, { rulesRespected: false, emotion: 'rush' }), mk(5, '2026-11-24', '09', 19.05),
  mk(6, '2026-12-01', '09', -9.52, { emotion: 'fear' }), mk(7, '2026-12-02', '15', 19.05, { marketId: 'silver', marketName: 'ARGENTO', timeframe: '1H' }),
  mk(8, '2026-12-03', '09', -19.05, { rulesRespected: false, emotion: 'anger', lots: 0.02 }), mk(9, '2026-12-08', '09', 28.57),
  mk(10, '2026-12-14', '09', 19.05), mk(11, '2026-12-14', '14', -9.52, { rulesRespected: false, emotion: 'rush' }), mk(12, '2026-12-15', '09', 9.52),
];

async function setup(locale, vp, mobile) {
  const ctx = await b.newContext({ viewport: vp, locale, deviceScaleFactor: mobile ? 3 : 1, isMobile: mobile, hasTouch: mobile, timezoneId: 'Europe/Rome' });
  const p = await ctx.newPage();
  await p.clock.install({ time: new Date('2026-12-15T12:00:00Z') });
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(B + '/');
  return p;
}
const finishOnb = async (p, words) => { for (const x of words) await p.getByRole('button', { name: x }).click(); };

const p = await setup('it-IT', { width: 390, height: 844 }, true);
await finishOnb(p, ['Avanti', 'Avanti', 'Inizia']);
await p.goto(B + '/#/stats'); await p.waitForTimeout(300);
ok(await p.getByText('Ancora nessun numero').isVisible(), 'nessun trade → stato vuoto');
await p.screenshot({ path: 'screenshots/iphone-it-22-stats-empty.png' });
await p.evaluate((T) => new Promise((res) => { const r = indexedDB.open('nsp-trader'); r.onsuccess = () => { const tx = r.result.transaction('trades', 'readwrite'); for (const t of T) tx.objectStore('trades').put(t); tx.oncomplete = res; }; }), T);
await p.reload(); await p.waitForTimeout(600);
let txt = nb(await p.locator('main').innerText());
// mese di dicembre: 7 trade → +38,10
ok(txt.includes('+38,10 €') && txt.includes('7 trade · 4 vinti · 3 persi'), 'mese: +38,10 € · 7 trade · 4 vinti · 3 persi');
ok(txt.includes('Pochi dati: i numeri non sono ancora affidabili'), 'sotto 20 trade → "Pochi dati"');
ok(txt.includes('57 %') || txt.includes('57%'), '% vincenti 57 %');
ok(txt.includes('2,00'), 'profit factor 2,00 (76,19 ÷ 38,09)');
ok((await p.locator('.chart canvas').count()) >= 2, 'grafici uPlot disegnati (curva + giorni)');
await p.screenshot({ path: 'screenshots/iphone-it-23-stats-top.png' });
await p.getByRole('heading', { name: 'Curva del conto' }).evaluate((e) => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(400);
await p.screenshot({ path: 'screenshots/iphone-it-24-stats-charts.png' });
await p.getByRole('heading', { name: 'Dove guadagni di più' }).scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
await p.screenshot({ path: 'screenshots/iphone-it-25-stats-best.png' });
txt = nb(await p.locator('main').innerText());
ok(/ARGENTO\s*1H\s*16–20/.test(txt) || txt.includes('ARGENTO 1H'), 'tabella "Dove guadagni di più" con mercato + TF + fascia oraria');
// settimana
await p.getByRole('button', { name: 'Settimana' }).click();
txt = nb(await p.locator('main').innerText());
ok(txt.includes('+19,05 €') && txt.includes('3 trade'), 'settimana: 3 trade, +19,05 €');
// tutto + argento
await p.getByRole('button', { name: 'Tutto' }).click();
txt = nb(await p.locator('main').innerText());
ok(txt.includes('12 trade'), 'tutto: 12 trade');
await p.getByRole('button', { name: 'ARGENTO' }).click();
txt = nb(await p.locator('main').innerText());
ok(txt.includes('1 trade · 1 vinti') && txt.includes('∞'), 'filtro ARGENTO: 1 trade, profit factor ∞');
await p.getByRole('button', { name: 'Tutti i mercati' }).click();
await p.getByRole('button', { name: '4H', exact: true }).click();
ok(await p.getByText('Nessun trade chiuso qui').isVisible(), 'TF senza trade → messaggio, niente numeri finti');
const over = await p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => !e.closest('.hscroll, .table-wrap') && e.getBoundingClientRect().right > innerWidth + 1).length);
ok(over === 0, 'iPhone it: niente fuori schermo');

for (const [loc, l, code] of [['es-ES', 'Español', 'es'], ['en-US', 'English', 'en']]) {
  const q = await setup(loc, { width: 390, height: 844 }, true);
  await q.evaluate((T) => new Promise((res) => { const r = indexedDB.open('nsp-trader'); r.onupgradeneeded = () => {}; r.onsuccess = () => res(); }), T);
  await finishOnb(q, code === 'es' ? ['Siguiente', 'Siguiente', 'Empezar'] : ['Next', 'Next', 'Start']).catch(() => {});
  await q.evaluate((T) => new Promise((res) => { const r = indexedDB.open('nsp-trader'); r.onsuccess = () => { const tx = r.result.transaction('trades', 'readwrite'); for (const t of T) tx.objectStore('trades').put(t); tx.oncomplete = res; }; }), T);
  await q.goto(B + '/#/stats'); await q.reload(); await q.waitForTimeout(600);
  const o = await q.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => !e.closest('.hscroll, .table-wrap') && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.tagName + '.' + e.className).slice(0, 5));
  ok(o.length === 0, `${l}: niente fuori schermo ${o.join(', ')}`);
  await q.screenshot({ path: `screenshots/iphone-${code}-23-stats-top.png` });
}
const d = await setup('it-IT', { width: 1280, height: 800 }, false);
await finishOnb(d, ['Avanti', 'Avanti', 'Inizia']);
await d.evaluate((T) => new Promise((res) => { const r = indexedDB.open('nsp-trader'); r.onsuccess = () => { const tx = r.result.transaction('trades', 'readwrite'); for (const t of T) tx.objectStore('trades').put(t); tx.oncomplete = res; }; }), T);
await d.goto(B + '/#/stats'); await d.reload(); await d.waitForTimeout(600);
await d.screenshot({ path: 'screenshots/pc-it-23-stats.png', fullPage: true });
console.log(errs.length ? 'ERRORI: ' + errs.join('; ') : 'nessun errore JS/console');
await b.close();
