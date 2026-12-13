// Screenshot di ogni schermata, 390×844 (iPhone) e 1280×800 (PC), nelle 3 lingue.
// Uso: node scripts/shots.mjs [baseUrl]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const base = process.argv[2] ?? 'http://localhost:5173';
const out = 'screenshots';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const problems = [];
const LOCALES = { it: 'it-IT', en: 'en-US', es: 'es-ES' };
const NEXT = { it: 'Avanti', en: 'Next', es: 'Siguiente' };
const START = { it: 'Inizia', en: 'Get started', es: 'Empezar' };
const ADD = { it: 'Aggiungi mercato', en: 'Add market', es: 'Añadir mercado' };

async function checkOverflow(page, name) {
  // testo tagliato o elementi che escono dallo schermo
  const bad = await page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const out = [];
    for (const el of document.querySelectorAll('body *')) {
      if (el.closest('.hscroll')) continue;
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > w + 1 || r.left < -1)) out.push(el.tagName + '.' + el.className);
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX === 'hidden' && el.children.length === 0) out.push('cut:' + el.textContent);
    }
    return out.slice(0, 5);
  });
  if (bad.length) problems.push(`${name}: ${bad.join(', ')}`);
}

async function shoot(page, name, scrollSteps = 0) {
  await page.waitForTimeout(450);
  await checkOverflow(page, name);
  await page.screenshot({ path: `${out}/${name}.png` });
  const h = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let i = 1; i <= scrollSteps && h > 0; i++) {
    const y = Math.min(h, i * 700);
    await page.evaluate((y) => scrollTo(0, y), y);
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${out}/${name}-${i + 1}.png` });
    if (y === h) break;
  }
  await page.evaluate(() => scrollTo(0, 0));
}

for (const [lang, locale] of Object.entries(LOCALES)) {
  for (const [dev, vp] of [['iphone', { width: 390, height: 844 }], ['pc', { width: 1280, height: 800 }]]) {
    const ctx = await browser.newContext({ viewport: vp, locale, deviceScaleFactor: dev === 'iphone' ? 3 : 1, isMobile: dev === 'iphone', hasTouch: dev === 'iphone' });
    const page = await ctx.newPage();
    page.on('console', (m) => m.type() === 'error' && problems.push(`${lang}/${dev} console: ${m.text()}`));
    page.on('pageerror', (e) => problems.push(`${lang}/${dev} pageerror: ${e.message}`));
    const p = `${dev}-${lang}`;
    await page.goto(base + '/');
    await shoot(page, `${p}-01-welcome`);
    await page.getByRole('button', { name: NEXT[lang] }).click();
    await shoot(page, `${p}-02-welcome-risk`);
    await page.getByRole('button', { name: NEXT[lang] }).click();
    await shoot(page, `${p}-03-welcome-markets`);
    await page.getByRole('button', { name: START[lang] }).click();
    await shoot(page, `${p}-04-checklist`);
    await page.goto(base + '/#/settings');
    await shoot(page, `${p}-05-settings`, dev === 'iphone' ? 6 : 3);
    await page.getByRole('button', { name: ADD[lang] }).evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await page.getByRole('button', { name: ADD[lang] }).click();
    await page.getByRole('button', { name: ADD[lang] }).waitFor({ state: 'detached' });
    await page.locator('.card.tight .stack').first().scrollIntoViewIfNeeded();
    await shoot(page, `${p}-06-market-form`);
    await page.goto(base + '/#/whatsnew');
    await shoot(page, `${p}-07-whatsnew`);
    for (const r of ['journal', 'stats']) {
      await page.goto(base + '/#/' + r);
      await shoot(page, `${p}-08-${r}`);
    }
    await ctx.close();
  }
}
await browser.close();
console.log(problems.length ? 'PROBLEMI:\n' + problems.join('\n') : 'OK: 0 errori console, niente fuori schermo');
