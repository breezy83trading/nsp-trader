import sharp from 'sharp';
import { readFileSync } from 'node:fs';
const svg = readFileSync('public/icons/logo.svg');
const out = 'public/icons/';
await sharp(svg, { density: 1200 }).resize(192, 192).png().toFile(out + 'icon-192.png');
await sharp(svg, { density: 1200 }).resize(512, 512).png().toFile(out + 'icon-512.png');
// apple-touch & maskable: full-bleed dark background, logo inset
const inset = (size, pad) => sharp(svg, { density: 1200 }).resize(size - pad * 2, size - pad * 2).png().toBuffer()
  .then((b) => sharp({ create: { width: size, height: size, channels: 4, background: '#0B0F14' } }).composite([{ input: b, left: pad, top: pad }]).png());
await (await inset(180, 10)).toFile(out + 'apple-touch-icon.png');
await (await inset(512, 72)).toFile(out + 'icon-maskable-512.png');
console.log('ok');
