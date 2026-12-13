import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import { nav, onboard } from './helpers';

test('backup: esporta, cancella, reimporta → tutto torna', async ({ page }, info) => {
  test.skip(info.project.name === 'iphone', 'su iPhone il file passa dal menu Condividi; qui si prova sul PC');
  await onboard(page);
  // un trade
  await nav(page, 'Diario').click();
  await page.getByRole('button', { name: 'Aggiungi trade' }).first().click();
  await page.getByLabel('Entrata', { exact: true }).fill('3721');
  await page.getByLabel('Stop loss').fill('3711');
  await page.getByLabel('Lotti', { exact: true }).fill('0,01');
  await page.getByLabel(/Prezzo di uscita/).fill('3741');
  await page.getByRole('button', { name: 'Salva' }).click();
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Esporta backup completo' }).click()]);
  const file = info.outputPath('backup.json');
  await dl.saveAs(file);
  // cancella il trade
  await nav(page, 'Diario').click();
  await page.locator('.trade-row').click();
  await page.getByRole('button', { name: 'Elimina trade' }).click();
  await page.getByRole('button', { name: 'Sì, elimina' }).click();
  await page.waitForTimeout(5500);
  await expect(page.locator('.trade-row')).toHaveCount(0);
  // reimporta
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  await page.locator('#backup-file').setInputFiles(file);
  await page.getByRole('button', { name: 'Sostituisci' }).click();
  await nav(page, 'Diario').click();
  await expect(page.locator('.trade-row')).toHaveCount(1);
  await expect(page.getByText(/\+19,05\s€/).first()).toBeVisible();
  expect(JSON.parse(fs.readFileSync(file, 'utf8')).trades).toHaveLength(1);
});
