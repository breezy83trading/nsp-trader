import { expect, test } from '@playwright/test';
import { nav, onboard, watchErrors } from './helpers';

test('offline: dopo la prima apertura l’app funziona senza internet e salva i dati', async ({ page, context }) => {
  const errs = watchErrors(page);
  await onboard(page);
  // il service worker ha messo l'app in cache
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await expect(page.getByText("Pronta: l'app ora funziona anche senza internet")).toBeVisible({ timeout: 15_000 });

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.topbar h1')).toHaveText('Checklist');
  // tutte le schermate offline
  for (const tab of ['Lotti', 'Diario', 'Statistiche', 'Guida']) {
    await nav(page, tab).click();
    await expect(page.locator('.topbar h1')).toHaveText(new RegExp(tab, 'i'));
  }
  // salva un trade offline
  await nav(page, 'Diario').click();
  await page.getByRole('button', { name: 'Aggiungi trade' }).first().click();
  await page.getByLabel('Entrata', { exact: true }).fill('3721');
  await page.getByLabel('Stop loss').fill('3711');
  await page.getByLabel('Lotti', { exact: true }).fill('0,01');
  await page.getByRole('button', { name: 'Salva' }).click();
  await page.reload();
  await nav(page, 'Diario').click();
  await expect(page.locator('.trade-row')).toHaveCount(1);
  // il grafico live avvisa che serve internet
  await nav(page, 'Guida').click();
  await page.getByRole('button', { name: /Carica il grafico/ }).click();
  await expect(page.getByText('Sei offline')).toBeVisible();
  await context.setOffline(false);
  expect(errs.filter((e) => !/Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(e))).toEqual([]);
});
