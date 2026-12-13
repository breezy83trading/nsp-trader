import { chromium } from '@playwright/test';
const B = 'http://localhost:5173';
const b = await chromium.launch();
const errs = []; const ok = (c, m) => console.log((c ? 'OK   ' : 'FAIL ') + m);
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT', deviceScaleFactor: 3, isMobile: true, hasTouch: true, timezoneId: 'Europe/Rome' });
// nessuna richiesta a TradingView finché non si tocca "Carica"
const tvReq = [];
await ctx.route('**/*tradingview.com/**', (r) => { tvReq.push(r.request().url()); r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body style="background:#0B0F14;color:#fff">TV</body></html>' }); });
const p = await ctx.newPage();
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const has = (re) => p.locator('main').getByText(re).first().waitFor({ timeout: 4000 }).then(() => true, () => false);
await p.goto(B + '/'); for (const x of ['Avanti', 'Avanti', 'Inizia']) await p.getByRole('button', { name: x }).click();
// un esempio dal diario
await p.evaluate(() => new Promise((res) => { const r = indexedDB.open('nsp-trader'); r.onsuccess = () => { const tx = r.result.transaction('trades', 'readwrite'); tx.objectStore('trades').put({ id: 'ex1', openedAt: '2026-12-10T09:00:00Z', closedAt: '2026-12-10T11:00:00Z', marketId: 'gold', marketName: 'ORO', timeframe: '15m', direction: 'BUY', entry: 3721, stop: 3711, tp: null, lots: 0.01, pointValue: 100, currency: 'USD', eurusd: 1.05, exit: 3741, resultEur: 19.05, resultR: 2, status: 'closed', rulesRespected: true, forceReason: null, emotion: 'calm', note: 'Sweep sotto il minimo asiatico', imageId: null, guideExample: true }); tx.oncomplete = res; }; }));
await p.goto(B + '/#/guide'); await p.reload(); await p.waitForTimeout(500);
ok(await has('Esempi a scopo educativo su dati passati. Non sono segnali né consigli.'), 'disclaimer visibile');
ok(await has('0 di 6 lezioni'), 'progresso 0 di 6');
ok(await has('Sweep sotto il minimo asiatico'), 'esempio reale dal diario');
ok(tvReq.length === 0, 'nessuna richiesta a TradingView prima del tocco');
await p.screenshot({ path: 'screenshots/iphone-it-26-guide.png' });
// lezione 1 + quiz sbagliato poi giusto
await p.getByRole('button', { name: /L'etichetta NSP/ }).click();
ok((await p.locator('svg.lesson-chart').count()) === 1, 'grafico didattico disegnato');
await p.getByRole('button', { name: 'SÌ', exact: true }).click();
ok(await has('Non proprio.'), 'risposta sbagliata → spiegazione');
await p.getByRole('button', { name: 'NO', exact: true }).click();
ok(await has('Giusto!'), 'risposta giusta → "Giusto!"');
await p.screenshot({ path: 'screenshots/iphone-it-27-guide-lesson.png' });
await p.getByRole('button', { name: 'Esempio SELL' }).click();
ok(await p.locator('svg.lesson-chart text', { hasText: 'SELL' }).count() === 1, 'grafico specchiato SELL');
await p.getByRole('button', { name: 'Lezione successiva' }).click();
ok(await has('La zona dello Sniper'), 'lezione successiva');
await p.getByRole('button', { name: 'Indietro' }).first().click();
ok(await has('1 di 6 lezioni'), 'progresso 1 di 6 (salvato)');
// filtro: lezione mia solo ARGENTO non compare su ORO (dopo)
// animata
await p.getByRole('button', { name: /Lezione animata/ }).click();
ok(await has('Passo 1 di 5'), 'animata: passo 1 di 5 (sweep)');
for (let i = 0; i < 4; i++) await p.getByRole('button', { name: 'Avanti', exact: true }).click();
ok(await has('Passo 5 di 5') && (await p.locator('svg.lesson-chart text', { hasText: '3R' }).count()) === 1, 'animata: passo 5 con target 1R/2R/3R');
await p.screenshot({ path: 'screenshots/iphone-it-28-guide-anim.png' });
await p.getByRole('button', { name: 'Indietro', exact: true }).last().click();
ok(await has('Passo 4 di 5'), 'animata: Indietro → passo 4');
await p.getByRole('button', { name: 'Indietro' }).first().click();
// TradingView
await p.getByRole('button', { name: /Carica il grafico/ }).click();
await p.waitForTimeout(500);
ok(tvReq.length >= 1 && tvReq[0].includes('OANDA%3AXAUUSD') && !/balance|995|risk/i.test(tvReq[0]), 'grafico TradingView caricato solo col tocco, solo simbolo');
ok((await p.getByRole('link', { name: 'Apri su TradingView' }).getAttribute('href')).includes('tradingview.com/chart/?symbol=OANDA%3AXAUUSD'), 'link "Apri su TradingView"');
// editor con PIN
await p.getByRole('button', { name: 'Le mie lezioni (PIN)' }).click();
await p.getByLabel('PIN', { exact: true }).fill('12'); await p.getByRole('button', { name: 'Crea PIN' }).click();
ok(await has('Il PIN deve avere da 4 a 6 cifre'), 'PIN corto → errore');
await p.getByLabel('PIN', { exact: true }).fill('2580'); await p.getByLabel('Ripeti il PIN').fill('2581'); await p.getByRole('button', { name: 'Crea PIN' }).click();
ok(await has('I due PIN non sono uguali'), 'PIN diversi → errore');
await p.getByLabel('Ripeti il PIN').fill('2580'); await p.getByRole('button', { name: 'Crea PIN' }).click();
const hash = await p.evaluate(() => new Promise((res) => { const r = indexedDB.open('nsp-trader'); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get('settings'); q.onsuccess = () => res(q.result.guidePinHash); }; }));
ok(/^[0-9a-f]{64}$/.test(hash) && !hash.includes('2580'), 'PIN salvato solo come impronta');
await p.getByRole('button', { name: 'Nuova lezione' }).click();
await p.getByRole('button', { name: 'Salva' }).click();
ok(await has('Scrivi il titolo in italiano'), 'lezione vuota → errore titolo');
await p.getByLabel('Titolo').fill('Il mio setup argento');
await p.locator('#lbody').fill('Sull’argento aspetto la sessione di Londra.');
await p.getByRole('button', { name: 'English' }).click();
await p.getByLabel('Title').or(p.getByLabel('Titolo')).first().fill('My silver setup');
await p.getByRole('switch', { name: 'Mini-quiz sì/no' }).click();
await p.getByRole('button', { name: 'Italiano' }).click();
await p.getByLabel('Domanda').fill('Entri prima di Londra?');
await p.getByRole('button', { name: 'NO', exact: true }).click();
await p.getByRole('button', { name: 'ARGENTO' }).click();
await p.screenshot({ path: 'screenshots/iphone-it-29-guide-editor.png' });
await p.getByRole('button', { name: 'Salva' }).click();
ok(await has('Il mio setup argento'), 'lezione personale salvata');
await p.getByRole('button', { name: 'Blocca l\'editor' }).click();
await p.getByRole('button', { name: 'ORO', exact: true }).first().click();
ok(!(await p.locator('main').getByText('Il mio setup argento').count()), 'filtro ORO: lezione solo ARGENTO nascosta');
await p.getByRole('button', { name: 'ARGENTO', exact: true }).first().click();
ok(await has('Il mio setup argento'), 'filtro ARGENTO: lezione visibile');
// inglese: titolo tradotto
await p.goto(B + '/#/settings'); await p.getByRole('button', { name: 'English' }).click(); await p.goto(B + '/#/guide');
ok(await has('My silver setup'), 'in inglese mostra il titolo inglese');
ok(await has('The NSP label'), 'lezioni predefinite in inglese');
// PIN sbagliato dopo ricarica
await p.reload();
await p.getByRole('button', { name: 'My lessons (PIN)' }).click();
await p.getByLabel('PIN', { exact: true }).fill('0000'); await p.getByRole('button', { name: 'Unlock' }).click();
ok(await has('Wrong PIN'), 'dopo ricarica l’editor è bloccato e il PIN sbagliato non entra');
const over = async () => p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => !e.closest('.hscroll') && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.tagName + '.' + e.className).slice(0, 4));
for (const [l, code] of [['Español', 'es'], ['English', 'en'], ['Italiano', 'it']]) {
  await p.goto(B + '/#/settings'); await p.getByRole('button', { name: l }).click(); await p.goto(B + '/#/guide'); await p.locator('nav button').last().click(); await p.waitForTimeout(300);
  let o = await over();
  await p.locator('.anim-cta').click(); await p.waitForTimeout(300);
  o = o.concat(await over());
  ok(o.length === 0, `${l}: Guida e lezione animata senza testo fuori schermo ${o.join(' ')}`);
  if (code !== 'it') await p.screenshot({ path: `screenshots/iphone-${code}-28-guide-anim.png` });
  await p.getByRole('button', { name: /Indietro|Back|Atrás/ }).first().click();
}
console.log(errs.length ? 'ERRORI: ' + errs.join('; ') : 'nessun errore JS/console');
await b.close();
