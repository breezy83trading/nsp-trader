import { chromium } from '@playwright/test';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT' });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const ok = (c, m) => console.log((c ? 'OK   ' : 'FAIL ') + m);
await p.goto('http://localhost:5173/');
for (const n of ['Avanti', 'Avanti', 'Inizia']) await p.getByRole('button', { name: n }).click();
await p.goto('http://localhost:5173/#/settings');
// rischio rosso
const risk = p.getByLabel('Rischio per trade'); await risk.fill('3,5');
ok(await p.getByText('Rischio molto alto').isVisible(), 'rischio 3,5 % → avviso rosso');
await risk.fill('abc'); ok(await p.getByText('Scrivi un numero valido').isVisible(), 'rischio non numerico → errore');
await risk.fill('1,5');
// saldo + storico
await p.getByLabel('Saldo conto').fill('1200'); await p.getByRole('button', { name: 'Aggiorna saldo' }).click();
ok(await p.getByText('Storico aggiornamenti (2)').isVisible(), 'saldo aggiornato con storico');
// mercato: errori poi salvataggio
const add = p.getByRole('button', { name: 'Aggiungi mercato' }); await add.evaluate((e) => e.scrollIntoView({ block: 'center' })); await add.click();
await p.getByRole('button', { name: 'Salva' }).click();
ok(await p.getByText('Scrivi il nome del mercato').isVisible(), 'mercato vuoto → errore nome');
await p.getByLabel('Nome').fill('NASDAQ'); await p.getByLabel('Valore di 1 punto per 1 lotto').fill('1');
await p.getByLabel('Lotto minimo').fill('0,1'); await p.getByLabel('Passo lotto').fill('0,1'); await p.getByLabel(/Spread/).fill('1');
await p.getByRole('button', { name: 'Salva' }).click();
ok(await p.getByText('NASDAQ', { exact: true }).first().waitFor({ timeout: 3000 }).then(() => true, () => false), 'mercato NASDAQ aggiunto');
await p.reload();
ok(await p.getByText('NASDAQ', { exact: true }).first().waitFor({ timeout: 4000 }).then(() => true, () => false), 'dopo ricarica NASDAQ c’è ancora (IndexedDB)');
ok((await p.getByLabel('Saldo conto').inputValue()) === '1200', 'dopo ricarica saldo 1200');
await p.getByRole('button', { name: 'Elimina NASDAQ' }).click();
await p.getByRole('button', { name: 'Annulla' }).click();
ok(await p.getByRole('button', { name: 'Elimina NASDAQ' }).waitFor({ timeout: 3000 }).then(() => true, () => false), 'elimina + Annulla → mercato ripristinato');
// lingua cambia subito
await p.getByRole('button', { name: 'English' }).click();
ok(await p.getByRole('heading', { name: 'Settings' }).isVisible(), 'cambio lingua immediato');
console.log(errs.length ? 'ERRORI: ' + errs.join('; ') : 'nessun errore JS');
await b.close();
