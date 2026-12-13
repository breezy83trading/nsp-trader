// Screenshot di tutte le schermate, nelle 3 lingue, su iPhone (390×844) e PC (1280×800), sulla build.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const B = process.argv[2] ?? 'http://localhost:4173';
const OUT = 'screenshots/final';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const problems = [];
const errs = [];

const mk = (i, day, hh, eur, p = {}) => ({
  id: 't' + i, openedAt: `${day}T${hh}:00:00Z`, closedAt: `${day}T${hh}:40:00Z`, marketId: 'gold', marketName: 'ORO', timeframe: '15m',
  direction: 'BUY', entry: 3721, stop: 3711, tp: 3741, lots: 0.01, pointValue: 100, currency: 'USD', eurusd: 1.05, exit: null,
  resultEur: eur, resultR: Math.round((eur / 9.5238) * 100) / 100, status: 'closed', rulesRespected: true, forceReason: null,
  emotion: 'calm', note: '', imageId: null, ...p,
});
const TRADES = [
  mk(1, '2026-11-03', '09', 19.05), mk(2, '2026-11-05', '09', -9.52), mk(3, '2026-11-10', '14', 28.57),
  mk(4, '2026-11-17', '09', -9.52, { rulesRespected: false, emotion: 'rush', forceReason: 'Ero sicuro del setup' }), mk(5, '2026-11-24', '09', 19.05),
  mk(6, '2026-12-01', '09', -9.52, { emotion: 'fear' }), mk(7, '2026-12-02', '15', 19.05, { marketId: 'silver', marketName: 'ARGENTO', timeframe: '1H', direction: 'SELL' }),
  mk(8, '2026-12-03', '09', -19.05, { rulesRespected: false, emotion: 'anger', lots: 0.02 }), mk(9, '2026-12-08', '09', 28.57),
  mk(10, '2026-12-14', '09', 19.05, { exit: 3741, guideExample: true, imageId: 'img1', note: 'Sweep sotto il minimo di Londra, etichetta BUY nella zona Sniper.' }),
  mk(11, '2026-12-14', '14', -9.52, { rulesRespected: false, emotion: 'rush' }),
  { ...mk(12, '2026-12-15', '08', 0), status: 'open', closedAt: null, resultEur: null, resultR: null, emotion: null },
];

async function chartPng(page) {
  // una "foto del grafico" disegnata nel browser
  return page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 900; c.height = 500;
    const x = c.getContext('2d'); x.fillStyle = '#0B0F14'; x.fillRect(0, 0, 900, 500);
    let p = 300; for (let i = 0; i < 60; i++) { const o = p; p += Math.sin(i / 5) * 18 + (i > 35 ? -9 : 4); x.fillStyle = p < o ? '#00FFC8' : '#FF2E7E'; x.fillRect(20 + i * 14, Math.min(o, p), 9, Math.abs(p - o) + 2); }
    x.strokeStyle = '#D4AF37'; x.setLineDash([8, 6]); x.beginPath(); x.moveTo(20, 395); x.lineTo(880, 395); x.stroke();
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8));
    return new Promise((res) => { const r = indexedDB.open('nsp-trader'); r.onsuccess = () => { const tx = r.result.transaction('images', 'readwrite'); tx.objectStore('images').put({ id: 'img1', blob, createdAt: '2026-12-14T10:00:00Z' }); tx.oncomplete = () => res(true); }; });
  });
}

const L = {
  it: { loc: 'it-IT', onb: ['Avanti', 'Avanti', 'Inizia'], tabs: ['Checklist', 'Lotti', 'Diario', 'Statistiche', 'Guida'], back: 'Indietro', settings: 'Impostazioni', anim: /Lezione animata/, news: /Novità/ },
  en: { loc: 'en-US', onb: ['Next', 'Next', 'Start'], tabs: ['Checklist', 'Lots', 'Journal', 'Stats', 'Guide'], back: 'Back', settings: 'Settings', anim: /Animated lesson/, news: /What's new/ },
  es: { loc: 'es-ES', onb: ['Siguiente', 'Siguiente', 'Empezar'], tabs: ['Checklist', 'Lotes', 'Diario', 'Estadísticas', 'Guía'], back: 'Atrás', settings: 'Ajustes', anim: /Lección animada/, news: /Novedades/ },
};

async function run(lang, device) {
  const l = L[lang];
  const phone = device === 'iphone';
  const ctx = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, deviceScaleFactor: phone ? 3 : 1, isMobile: phone, hasTouch: phone, locale: l.loc, timezoneId: 'Europe/Rome' });
  const p = await ctx.newPage();
  await p.clock.install({ time: new Date('2026-12-15T09:30:00Z') });
  p.on('pageerror', (e) => errs.push(`${lang}/${device}: ${e.message}`));
  p.on('console', (m) => m.type() === 'error' && errs.push(`${lang}/${device}: ${m.text()}`));
  let n = 0;
  const shot = async (name, full = false) => {
    await p.waitForTimeout(350);
    const o = await p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => !e.closest('.hscroll, .table-wrap, .uplot') && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.tagName + '.' + e.className).slice(0, 3));
    if (o.length) problems.push(`${lang}/${device}/${name}: ${o.join(', ')}`);
    await p.screenshot({ path: `${OUT}/${device}-${lang}-${String(++n).padStart(2, '0')}-${name}.png`, fullPage: full });
  };
  const tab = (i) => p.locator('nav button').nth(i).click();

  await p.goto(B + '/');
  await shot('benvenuto-1');
  await p.getByRole('button', { name: l.onb[0] }).click(); await shot('benvenuto-2');
  await p.getByRole('button', { name: l.onb[1] }).click(); await shot('benvenuto-3');
  await p.getByRole('button', { name: l.onb[2] }).click();
  // dati di esempio
  await p.evaluate((T) => new Promise((res) => { const r = indexedDB.open('nsp-trader'); r.onsuccess = () => { const tx = r.result.transaction('trades', 'readwrite'); for (const t of T) tx.objectStore('trades').put(t); tx.oncomplete = res; }; }), TRADES);
  await chartPng(p);
  await p.reload();
  // Checklist
  await tab(0); await shot('checklist');
  // stop dopo una perdita (trade 11): giornata finita → resetta solo per lo screenshot "puoi entrare" usando domani
  for (const y of await p.locator('.yn-yes').all()) await y.click();
  await p.locator('.verdict').scrollIntoViewIfNeeded(); await shot('checklist-esito');
  // Lotti
  await tab(1);
  await p.locator('main input').nth(0).fill('3721'); await p.locator('main input').nth(1).fill('3711'); await p.locator('main input').nth(2).fill('3741');
  await shot('lotti');
  await p.locator('main input').nth(1).fill('3705'); await p.locator('main input').nth(2).fill('');
  await shot('lotti-stop-largo');
  // Diario
  await tab(2); await shot('diario');
  await p.locator('.trade-row').nth(1).click(); await shot('diario-trade');
  await p.locator('.photo, .example-img').first().scrollIntoViewIfNeeded().catch(() => {}); await shot('diario-trade-foto');
  await tab(2); await tab(2);
  await p.locator('.fab').click(); await shot('diario-nuovo');
  // Statistiche
  await tab(3); await p.locator('.seg button').nth(2).click(); await shot('statistiche');
  await p.locator('.chart').first().scrollIntoViewIfNeeded(); await shot('statistiche-grafici');
  await p.locator('.tbl').scrollIntoViewIfNeeded(); await shot('statistiche-tabella');
  // Guida
  await tab(4); await shot('guida');
  await p.locator('.lesson-row').nth(3).click(); await shot('guida-lezione');
  await p.getByRole('button', { name: /^NO$/ }).click(); await p.waitForTimeout(200); await shot('guida-quiz');
  await tab(4); await tab(4);
  await p.getByRole('button', { name: l.anim }).click();
  await p.locator('.steps button').nth(4).click(); await shot('guida-animata');
  await tab(4); await tab(4);
  await p.locator('.example-img').first().scrollIntoViewIfNeeded().catch(() => {}); await shot('guida-esempi');
  // Impostazioni
  await p.locator('.topbar .icon-btn').last().click(); await shot('impostazioni');
  await p.locator('#backup').evaluate((e) => e.scrollIntoView({ block: 'start' })); await shot('impostazioni-backup');
  await p.getByRole('button', { name: l.news }).click(); await shot('novita');
  await ctx.close();
  return n;
}

let total = 0;
for (const lang of ['it', 'en', 'es']) total += await run(lang, 'iphone');
total += await run('it', 'pc');
console.log(`${total} screenshot in ${OUT}`);
console.log(problems.length ? 'FUORI SCHERMO:\n' + problems.join('\n') : 'niente fuori schermo');
console.log(errs.length ? 'ERRORI:\n' + errs.join('\n') : 'nessun errore JS/console');
await b.close();
