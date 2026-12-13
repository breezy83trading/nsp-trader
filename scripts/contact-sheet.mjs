// Foglio provini: tutte le schermate di una lingua/dispositivo in un'unica immagine.
import sharp from 'sharp';
import fs from 'node:fs';
const [prefix, cols = 6, w = 300] = process.argv.slice(2);
const files = fs.readdirSync('screenshots/final').filter((f) => f.startsWith(prefix)).sort();
const tiles = await Promise.all(files.map((f) => sharp(`screenshots/final/${f}`).resize({ width: +w }).png().toBuffer({ resolveWithObject: true })));
const h = Math.max(...tiles.map((t) => t.info.height));
const rows = Math.ceil(tiles.length / cols);
const gap = 12;
const img = sharp({ create: { width: cols * (+w + gap) + gap, height: rows * (h + gap) + gap, channels: 3, background: '#262E3C' } });
await img
  .composite(tiles.map((t, i) => ({ input: t.data, left: gap + (i % cols) * (+w + gap), top: gap + Math.floor(i / cols) * (h + gap) })))
  .png()
  .toFile(`screenshots/final/_sheet-${prefix}.png`);
console.log(files.length, 'schermate →', `screenshots/final/_sheet-${prefix}.png`);
