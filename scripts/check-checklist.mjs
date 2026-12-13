import { chromium } from '@playwright/test';
const B = 'http://localhost:5173';
const b = await chromium.launch();
const errs = []; const ok = (c, m) => console.log((c ? 'OK   ' : 'FAIL ') + m);
const nb = (s) => s.replace(/ | /g, ' ');
async function newPage(locale = 'it-IT', time = '2026-12-14T10:30:00Z') {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  await p.clock.install({ time: new Date(time) });
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(B + '/');
  const n = { 'it-IT': ['Avanti', 'Avanti', 'Inizia'], 'en-US': ['Next', 'Next', 'Get started'], 'es-ES': ['Siguiente', 'Siguiente', 'Empezar'] }[locale];
  for (const x of n) await p.getByRole('button', { name: x }).click();
  await p.goto(B + '/#/checklist');
  return p;
}
const yes = (p, i) => p.getByRole('button', { name: 'SÌ', exact: true }).nth(i).click();
const no = (p, i) => p.getByRole('button', { name: 'NO', exact: true }).nth(i).click();

// 1) tutte SÌ → PUOI ENTRARE → Calcola lotti
let p = await newPage();
await p.waitForTimeout(600);
await p.screenshot({ path: 'screenshots/iphone-it-13-checklist-start.png' });
ok(nb(await p.locator('main').innerText()).includes('Il trend su 1H va nella stessa direzione?'), 'TF 15m → domanda sul trend 1H');
await p.getByRole('button', { name: '4H' }).first().click();
ok(nb(await p.locator('main').innerText()).includes('Il trend su D va nella stessa direzione?'), 'TF 4H → domanda sul trend D');
await p.getByRole('button', { name: '15m' }).first().click();
await p.getByRole('button', { name: 'SELL' }).click();
for (const i of [0, 1, 2]) await yes(p, i);
ok(await p.getByText('Rispondi alle domande: ne manca 1').isVisible(), 'risposte mancanti → "ne manca 1"');
await yes(p, 3);
await p.waitForTimeout(400);
ok(await p.getByText('PUOI ENTRARE').isVisible(), 'tutte SÌ → PUOI ENTRARE');
ok(await p.locator('.ring-wrap').innerText() === '6/6', 'anello 6/6');
await p.locator('.verdict').scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
await p.screenshot({ path: 'screenshots/iphone-it-14-checklist-go.png' });
await p.getByRole('button', { name: 'Calcola lotti' }).click();
ok(p.url().endsWith('#/lots') && await p.getByText('Checklist completa: tutti SÌ.').isVisible(), '"Calcola lotti" → scheda Lotti con checklist OK');
ok(await p.getByRole('button', { name: 'SELL' }).getAttribute('aria-pressed') === 'true', 'direzione SELL passata ai Lotti');
await p.getByLabel('Entrata').fill('3705'); await p.getByLabel('Stop loss').fill('3715');
await p.getByRole('button', { name: 'Salva nel diario' }).evaluate((e) => e.scrollIntoView({ block: 'center' }));
await p.getByRole('button', { name: 'Salva nel diario' }).click();
await p.waitForTimeout(300);
const getTrades = () => p.evaluate(() => new Promise((res) => { const r = indexedDB.open('nsp-trader'); r.onsuccess = () => { const q = r.result.transaction('trades').objectStore('trades').getAll(); q.onsuccess = () => res(q.result); }; }));
let ts = await getTrades();
ok(ts.length === 1 && ts[0].rulesRespected === true && ts[0].direction === 'SELL', 'trade salvato con "regole rispettate" e SELL');
// 2) un NO → NON ENTRARE con motivo
await p.goto(B + '/#/checklist');
await yes(p, 0); await no(p, 1); await yes(p, 2); await yes(p, 3);
const txt = nb(await p.locator('.verdict').innerText());
ok(txt.includes('NON ENTRARE') && txt.includes('NO: Il prezzo è nella zona dello Sniper?'), 'un NO → NON ENTRARE con il motivo scritto');
await p.locator('.verdict').scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
await p.screenshot({ path: 'screenshots/iphone-it-15-checklist-no.png' });
// 3) perdita oggi → bloccato, forzare con motivo
await p.evaluate(() => new Promise((res) => { const r = indexedDB.open('nsp-trader'); r.onsuccess = () => { const tx = r.result.transaction('trades', 'readwrite'); const st = tx.objectStore('trades'); const g = st.getAll(); g.onsuccess = () => { const t = g.result[0]; t.status = 'closed'; t.resultEur = -15; t.resultR = -1; t.closedAt = new Date().toISOString(); st.put(t); }; tx.oncomplete = res; }; }));
await p.reload(); await p.goto(B + '/#/checklist');
const bl = nb(await p.locator('.verdict').innerText());
ok(bl.includes('Giornata finita — rispetta le tue regole') && bl.includes('Oggi hai già avuto una perdita'), 'dopo 1 perdita → "Giornata finita" con motivo');
ok(nb(await p.locator('main').innerText()).includes('trade oggi 1/3 · perdite 1'), 'riga automatica limiti: trade oggi 1/3 · perdite 1');
await p.getByText('Voglio entrare lo stesso').click();
await p.getByLabel(/Perché vuoi entrare/).fill('boh');
await p.getByRole('button', { name: /Entra comunque/ }).click();
ok(await p.getByText('Scrivi un motivo di almeno 10 caratteri').isVisible(), 'motivo troppo corto → errore');
await p.locator('.verdict').scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
await p.screenshot({ path: 'screenshots/iphone-it-16-checklist-blocked.png' });
await p.getByLabel(/Perché vuoi entrare/).fill('Setup A+ su 4H, accetto il rischio');
await p.getByRole('button', { name: /Entra comunque/ }).click();
ok(p.url().endsWith('#/lots') && await p.getByText(/Regole forzate/).isVisible(), 'forzato → Lotti con avviso "regole NON rispettate"');
await p.getByLabel('Entrata').fill('3721'); await p.getByLabel('Stop loss').fill('3711');
await p.getByRole('button', { name: 'Salva nel diario' }).evaluate((e) => e.scrollIntoView({ block: 'center' }));
await p.getByRole('button', { name: 'Salva nel diario' }).click(); await p.waitForTimeout(300);
ts = await getTrades(); const forced = ts.find((x) => x.status === 'open');
ok(forced && forced.rulesRespected === false && forced.forceReason === 'Setup A+ su 4H, accetto il rischio', 'trade forzato salvato con motivo e "regole NON rispettate"');
await p.context().close();

// 4) orario vietato 22:30 Roma
p = await newPage('it-IT', '2026-12-14T21:30:00Z');
const t4 = nb(await p.locator('main').innerText());
ok(t4.includes('ora 22:30, vietato 22:00–23:00') && t4.includes('Orario vietato: 22:00–23:00'), 'alle 22:30 → orario NO automatico e blocco');
await p.context().close();

// 5) spagnolo + inglese: niente fuori schermo
for (const [loc, tag] of [['es-ES', 'es'], ['en-US', 'en']]) {
  p = await newPage(loc);
  for (const i of [0, 1, 2, 3]) await p.locator('.yn-yes').nth(i).click();
  const over = await p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => !e.closest('.hscroll') && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.tagName + '.' + e.className));
  ok(over.length === 0, `${tag}: niente fuori schermo ${over.slice(0, 3)}`);
  await p.screenshot({ path: `screenshots/iphone-${tag}-13-checklist.png` });
  await p.context().close();
}
// PC
const pc = await (await b.newContext({ viewport: { width: 1280, height: 800 }, locale: 'it-IT' })).newPage();
await pc.goto(B + '/'); for (const x of ['Avanti', 'Avanti', 'Inizia']) await pc.getByRole('button', { name: x }).click();
await pc.goto(B + '/#/checklist'); await pc.waitForTimeout(400); await pc.screenshot({ path: 'screenshots/pc-it-13-checklist.png' });
console.log(errs.length ? 'ERRORI: ' + errs.join('; ') : 'nessun errore JS/console');
await b.close();
