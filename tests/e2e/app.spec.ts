import { expect, test } from '@playwright/test';
import { nav, onboard, overflow, watchErrors } from './helpers';

const TABS = ['Checklist', 'Lotti', 'Diario', 'Statistiche', 'Guida'];

test('giro completo: ogni schermata si apre, niente errori, niente fuori schermo', async ({ page }) => {
  const errs = watchErrors(page);
  await onboard(page);
  for (const tab of TABS) {
    await nav(page, tab).click();
    await expect(page.locator('.topbar h1')).toHaveText(new RegExp(tab, 'i'));
    expect(await overflow(page), tab).toEqual([]);
  }
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  await expect(page.locator('.topbar h1')).toHaveText('Impostazioni');
  expect(await overflow(page), 'Impostazioni').toEqual([]);
  await page.getByRole('button', { name: /Novità/ }).click();
  expect(await overflow(page), 'Novità').toEqual([]);
  expect(errs).toEqual([]);
});

test('flusso principale: checklist → lotti → diario → statistiche', async ({ page }) => {
  const errs = watchErrors(page);
  await page.clock.install({ time: new Date('2026-12-15T09:30:00Z') });
  await onboard(page);
  // checklist: tutte SÌ
  for (const b of await page.locator('.yn-yes').all()) await b.click();
  await expect(page.getByText('PUOI ENTRARE')).toBeVisible();
  await page.getByRole('button', { name: 'Calcola lotti' }).click();
  // lotti: esempio della specifica, poi uno stop più stretto
  await page.getByLabel('Entrata').fill('3721');
  await page.getByLabel('Stop loss').fill('3705');
  await expect(page.getByText(/anche 0,01 rischia 15,24\s€ \(1,53\s?%\)/)).toBeVisible();
  await page.getByLabel('Stop loss').fill('3711');
  await page.getByRole('button', { name: 'Salva nel diario' }).click();
  // diario: chiudi a +2R
  await page.getByLabel('Prezzo di uscita').fill('3741');
  await page.getByRole('button', { name: 'Chiudi trade' }).click();
  await expect(page.getByText(/\+19,05\s€/).first()).toBeVisible();
  // statistiche
  await nav(page, 'Statistiche').click();
  await expect(page.getByText(/\+19,05\s€/).first()).toBeVisible();
  await expect(page.getByText('Pochi dati', { exact: false })).toBeVisible();
  expect(errs).toEqual([]);
});

test('PWA: manifest, icone, meta per iPhone', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel=manifest]').getAttribute('href');
  const m = await (await request.get(href!)).json();
  expect(m.display).toBe('standalone');
  expect(m.icons.map((i: { sizes: string }) => i.sizes)).toEqual(['192x192', '512x512', '512x512']);
  for (const i of m.icons) expect((await request.get(i.src)).ok()).toBe(true);
  expect(await page.locator('meta[name=apple-mobile-web-app-capable]').getAttribute('content')).toBe('yes');
  expect((await request.get(await page.locator('link[rel=apple-touch-icon]').getAttribute('href') as string)).ok()).toBe(true);
  expect(await page.locator('meta[name=viewport]').getAttribute('content')).toContain('viewport-fit=cover');
});

test('privacy: nessuna richiesta verso internet durante l’uso', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (!['localhost', '127.0.0.1'].includes(u.hostname) && u.protocol.startsWith('http')) external.push(r.url());
  });
  await onboard(page);
  for (const tab of TABS) await nav(page, tab).click();
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  expect(external).toEqual([]);
});
