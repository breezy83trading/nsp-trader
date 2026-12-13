// Lighthouse sulla build (vite preview :4173): benvenuto + schermate principali, mobile e desktop.
import lighthouse from 'lighthouse';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = process.argv[2] ?? 'http://localhost:4173/';
const PORT = 9333;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nsp-lh-'));
// profilo persistente: le pagine aperte da Lighthouse vedono gli stessi dati (benvenuto già fatto)
const ctx = await chromium.launchPersistentContext(dir, { args: [`--remote-debugging-port=${PORT}`, '--lang=it-IT'], headless: true, locale: 'it-IT' });
fs.mkdirSync('reports', { recursive: true });
const desktopCfg = (await import('lighthouse/core/config/desktop-config.js')).default;
const results = {};
let worst = 100;

async function audit(name, url, keepStorage) {
  for (const preset of ['mobile', 'desktop']) {
    const r = await lighthouse(
      url,
      { port: PORT, output: 'html', logLevel: 'error', disableStorageReset: keepStorage, onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] },
      preset === 'desktop' ? desktopCfg : undefined,
    );
    fs.writeFileSync(`reports/lighthouse-${name}-${preset}.html`, r.report);
    const sc = Object.fromEntries(Object.entries(r.lhr.categories).map(([k, v]) => [k, Math.round(v.score * 100)]));
    results[`${name} ${preset}`] = sc;
    worst = Math.min(worst, ...Object.values(sc));
    console.log(`${name.padEnd(10)} ${preset.padEnd(8)}`, JSON.stringify(sc));
    const fails = Object.values(r.lhr.audits).filter((a) => a.score !== null && a.score < 0.9 && !['informative', 'manual', 'notApplicable'].includes(a.scoreDisplayMode) && !a.id.endsWith('-insight') && a.id !== 'unused-javascript');
    for (const a of fails) {
      console.log('    -', a.id, a.displayValue ?? '');
      for (const it of (a.details?.items ?? []).slice(0, 3)) if (it.node) console.log('       ', it.node.snippet?.slice(0, 140));
    }
  }
}

await audit('benvenuto', BASE, false);
const p = await ctx.newPage();
await p.goto(BASE);
for (const x of ['Avanti', 'Avanti', 'Inizia']) await p.getByRole('button', { name: x }).click();
await p.waitForTimeout(300);
for (const r of ['checklist', 'lots', 'journal', 'stats', 'guide', 'settings']) await audit(r, `${BASE}#/${r}`, true);
fs.writeFileSync('reports/lighthouse.json', JSON.stringify(results, null, 2));
console.log('PUNTEGGIO PIÙ BASSO:', worst);
await ctx.close();
fs.rmSync(dir, { recursive: true, force: true });
