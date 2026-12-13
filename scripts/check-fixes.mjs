// Prove delle correzioni dopo la prova su iPhone: plurale, mercato chiuso nel weekend, anello fisso in alto.
import { chromium } from '@playwright/test';
const B = process.argv[2] ?? 'http://localhost:4173';
const b = await chromium.launch();
let fails = 0; const errs = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails++; };
const L = {
  it: { loc: 'it-IT', onb: ['Avanti', 'Avanti', 'Inizia'], miss4: 'ne mancano 4', miss1: 'ne manca 1', closed: 'mercato chiuso' },
  en: { loc: 'en-US', onb: ['Next', 'Next', 'Start'], miss4: '4 left', miss1: '1 left', closed: 'market closed' },
  es: { loc: 'es-ES', onb: ['Siguiente', 'Siguiente', 'Empezar'], miss4: 'faltan 4', miss1: 'falta 1', closed: 'mercado cerrado' },
};
async function page(lang, time) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: L[lang].loc, timezoneId: 'Europe/Rome' });
  const p = await ctx.newPage();
  await p.clock.install({ time: new Date(time) });
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(B + '/');
  for (const x of L[lang].onb) await p.getByRole('button', { name: x }).click();
  await p.locator('.yn-yes').first().waitFor();
  return { p, ctx };
}
for (const lang of ['it', 'en', 'es']) {
  const l = L[lang];
  // mercoledì 10:30: plurale + anello
  let { p, ctx } = await page(lang, '2026-12-16T09:30:00Z');
  ok(await p.getByText(l.miss4).count() > 0, `${lang}: "${l.miss4}"`);
  const yes = p.locator('.yn-yes');
  for (let i = 0; i < 3; i++) await yes.nth(i).click();
  ok(await p.getByText(l.miss1).count() > 0, `${lang}: "${l.miss1}"`);
  ok(await p.locator('.mini-ring').count() === 0, `${lang}: in cima niente anello doppio`);
  await p.mouse.wheel(0, 600); await p.waitForTimeout(500);
  await p.locator('.mini-ring').waitFor({ timeout: 3000 }).catch(() => {});
  const mini = p.locator('.mini-ring');
  ok(await mini.isVisible(), `${lang}: scorrendo, l'anello resta in alto`);
  ok((await mini.textContent()).includes('5/6'), `${lang}: anello in alto mostra 5/6 (${await mini.textContent()})`);
  const box = await mini.boundingBox();
  ok(box && box.y < 80, `${lang}: anello nella barra in alto (y=${box?.y})`);
  await p.screenshot({ path: `screenshots/iphone-${lang}-40-checklist-anello-fisso.png` });
  await yes.nth(3).click(); await p.waitForTimeout(300);
  ok((await mini.textContent()).includes('6/6'), `${lang}: l'anello in alto si aggiorna (6/6)`);
  await mini.click(); await p.waitForTimeout(800);
  ok(await p.locator('.mini-ring').count() === 0, `${lang}: tocco l'anello → torna su`);
  await ctx.close();
  // sabato 12:00: mercato chiuso
  ({ p, ctx } = await page(lang, '2026-12-19T11:00:00Z'));
  ok(await p.getByText(l.closed).count() > 0, `${lang}: sabato → "${l.closed}"`);
  for (const y of await p.locator('.yn-yes').all()) await y.click();
  ok(await p.locator('.verdict').getByText(/23:00/).count() > 0, `${lang}: esito bloccato, riapre domenica alle 23:00`);
  await p.locator('.verdict').scrollIntoViewIfNeeded();
  await p.screenshot({ path: `screenshots/iphone-${lang}-41-checklist-weekend.png` });
  await ctx.close();
  // domenica 23:30: riaperto
  ({ p, ctx } = await page(lang, '2026-12-20T22:30:00Z'));
  ok(await p.getByText(l.closed).count() === 0, `${lang}: domenica 23:30 → aperto`);
  await ctx.close();
  // venerdì 23:10: chiuso
  ({ p, ctx } = await page(lang, '2026-12-18T22:10:00Z'));
  ok(await p.getByText(l.closed).count() > 0, `${lang}: venerdì 23:10 → chiuso`);
  await ctx.close();
}
console.log(errs.length ? 'ERRORI: ' + errs.join(' | ') : 'nessun errore JS/console');
console.log(fails ? `${fails} FAIL` : 'tutto OK');
await b.close();
