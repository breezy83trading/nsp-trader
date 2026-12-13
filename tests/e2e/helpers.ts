import { expect, type Page } from '@playwright/test';

/** Raccoglie errori JS e messaggi di errore in console. */
export function watchErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errs.push('console: ' + m.text()));
  return errs;
}

export async function onboard(page: Page) {
  await page.goto('/');
  for (const x of ['Avanti', 'Avanti', 'Inizia']) await page.getByRole('button', { name: x }).click();
  await expect(page.getByRole('heading', { name: 'Checklist', exact: true }).or(page.locator('.topbar h1'))).toBeVisible();
}

/** Elementi che escono a destra dello schermo (le righe di chip scorrevoli sono volute). */
export async function overflow(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('body *')]
      .filter((e) => !e.closest('.hscroll, .table-wrap, .uplot, .lightbox') && e.getBoundingClientRect().right > innerWidth + 1)
      .map((e) => `${e.tagName}.${e.className}`)
      .slice(0, 5),
  );
}

export const nav = (page: Page, name: string) => page.locator('nav').getByRole('button', { name, exact: true }).or(page.locator('nav').getByRole('link', { name, exact: true }));
