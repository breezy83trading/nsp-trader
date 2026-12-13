// Calcolatore lotti: chiusure parziali solo se i lotti si dividono (it/en/es, iPhone).
import { chromium } from '@playwright/test';
const B = process.argv[2] ?? 'http://localhost:4173';
const b = await chromium.launch();
let fails = 0; const errs = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails++; };
const L = {
  it: { loc: 'it-IT', onb: ['Avanti', 'Avanti', 'Inizia'], warn: 'Con 0,01 lotti non puoi chiudere a parti: scegli un TP', all: 'Tutti i 0,01 lotti a 1R', close: 'Chiudi 0,01 lotti (14%) a 1R', plan: 'Se arrivi a TP3 con queste chiusure' },
  en: { loc: 'en-US', onb: ['Next', 'Next', 'Start'], warn: "With 0.01 lots you can't close in parts: pick one TP", all: 'All 0.01 lots at 1R', close: 'Close 0.01 lots (14%) at 1R', plan: 'If price reaches TP3 with these closes' },
  es: { loc: 'es-ES', onb: ['Siguiente', 'Siguiente', 'Empezar'], warn: 'Con 0,01 lotes no puedes cerrar por partes: elige un TP', all: 'Todos los 0,01 lotes en 1R', close: 'Cierra 0,01 lotes (14 %) en 1R', plan: 'Si llegas a TP3 con estos cierres' },
};
const norm = (s) => s.replace(/[  ]/g, ' ');
for (const lang of ['it', 'en', 'es']) {
  const l = L[lang];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: l.loc, timezoneId: 'Europe/Rome' });
  const p = await ctx.newPage();
  await p.clock.install({ time: new Date('2026-12-16T09:30:00Z') });
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(B + '/');
  for (const x of l.onb) await p.getByRole('button', { name: x }).click();
  await p.locator('nav button').nth(1).click();
  const inp = p.locator('main input');
  await inp.nth(0).fill('3721'); await inp.nth(1).fill('3711');
  await p.waitForTimeout(300);
  let txt = norm(await p.locator('main').innerText());
  ok(txt.includes(l.warn), `${lang}: 0,01 → avviso "${l.warn}"`);
  ok(txt.includes(l.all), `${lang}: 0,01 → "${l.all}"`);
  ok(!/\(20 ?%\)|20\/30\/50/.test(txt) && !txt.includes(l.plan), `${lang}: 0,01 → nessuna chiusura parziale`);
  ok(/9[.,]52/.test(txt) && /19[.,]05/.test(txt) && /28[.,]57/.test(txt), `${lang}: 0,01 → guadagno intero 9,52 / 19,05 / 28,57`);
  await p.waitForTimeout(900);
  await p.locator('.card', { has: p.locator('.tp-badge') }).screenshot({ path: `screenshots/iphone-${lang}-42-lotti-001-niente-parziali.png` });
  // stop stretto → 0,07 lotti → 0,01 / 0,02 / 0,04
  await inp.nth(1).fill('3719');
  await p.waitForTimeout(300);
  txt = norm(await p.locator('main').innerText());
  ok(!txt.includes(l.warn.split(':')[0].slice(0, 12)) || !txt.includes(l.warn), `${lang}: 0,07 → niente avviso`);
  ok(txt.includes(l.close), `${lang}: 0,07 → "${l.close}"`);
  ok(txt.includes(l.plan), `${lang}: 0,07 → totale del piano`);
  const over = await p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => !e.closest('.hscroll') && e.getBoundingClientRect().right > innerWidth + 1).length);
  ok(over === 0, `${lang}: niente fuori schermo`);
  await p.waitForTimeout(900);
  ok((await p.locator('main').innerText()).includes('0,07') || (await p.locator('main').innerText()).includes('0.07'), `${lang}: lotti consigliati 0,07`);
  await p.locator('.card', { has: p.locator('.tp-badge') }).screenshot({ path: `screenshots/iphone-${lang}-43-lotti-parziali.png` });
  await ctx.close();
}
console.log(errs.length ? 'ERRORI: ' + errs.join(' | ') : 'nessun errore JS/console');
console.log(fails ? `${fails} FAIL` : 'tutto OK');
await b.close();
