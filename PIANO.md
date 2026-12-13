# NSP Trader — Piano di lavoro

Stato: design Checklist scelto = **A · Lista compatta** (con anello 5/6 piccolo in alto).
Pezzo 1 (Design system) ✓
Pezzo 2 (Impostazioni + benvenuto + Novità) ✓
Pezzo 3 (Lotti) ✓
Pezzo 4 (Checklist) ✓
Pezzo 5 (Diario) ✓
Pezzo 6 (Statistiche) ✓
Pezzo 7 (Guida) ✓
Pezzo 8 (Backup) ✓
Pezzo 9 (Test) ✓ — 114 unitari, 11 Playwright (iPhone+PC, offline, backup), Lighthouse 99-100 su 7 schermate, 88 screenshot. Fatto.
Pezzo 10 (Pubblicazione) ✓ — https://breezy83trading.github.io/nsp-trader/ (repo breezy83trading/nsp-trader, pubblica a ogni push su main dopo i test). Lighthouse online 98-100.

## Scelte tecniche
| Cosa | Scelta | Perché |
|---|---|---|
| Base | Vite + TypeScript + **Preact** (~4 KB) | componenti puliti, app veloce su iPhone |
| Stato | Preact Signals | aggiornamenti immediati senza librerie pesanti |
| Dati | IndexedDB con `idb`, schema versionato + migrazioni | tutto resta sul telefono |
| PWA | `vite-plugin-pwa` (Workbox) | offline completo, aggiornamenti sicuri |
| Grafici | **uPlot** (~45 KB) | il più leggero e veloce, stile personalizzabile |
| Icone | `lucide-preact` (solo quelle usate) | coerenti, niente emoji |
| Font | Inter self-hosted (woff2) | funziona offline, niente Google |
| Lingue | it / en / es in JSON + `Intl` | cambio istantaneo, formati locali |
| Test | Vitest (calcoli) + Playwright (screenshot 390×844 e 1280×800 × 3 lingue) + Lighthouse CI | |
| Pubblicazione | GitHub Pages (repo pubblico solo col codice, mai i dati) | gratis |

**Soldi sempre in centesimi interi / decimali controllati** (niente errori tipo 0,1+0,2). Arrotondamento lotti sempre per difetto.

## Struttura file
```
nsp-trader/
├─ index.html · vite.config.ts · tsconfig.json · package.json
├─ public/            icone 192/512/maskable, apple-touch-icon, splash iPhone, font Inter
├─ src/
│  ├─ main.tsx · app.tsx                 avvio, router schede, safe-area
│  ├─ core/                              ← SOLO LOGICA, zero interfaccia, tutto testato
│  │  ├─ lots.ts         calcolo lotti, TP 1R/2R/3R, avvisi
│  │  ├─ rules.ts        limiti giornalieri/settimanali, orari vietati, motivo blocco
│  │  ├─ timeframes.ts   lista TF e TF superiore automatico
│  │  ├─ stats.ts        % vincenti, R, profit factor, drawdown, serie perdite
│  │  ├─ trade.ts        chiusura trade → risultato € e R
│  │  ├─ validate.ts     regole di validazione (stop lato sbagliato, ecc.)
│  │  ├─ money.ts        arrotondamenti e conversioni EUR/USD
│  │  └─ backup.ts       esporta/importa JSON, CSV diario
│  ├─ db/                schema.ts (versioni + migrazioni), repo per settings/markets/trades/lessons/images
│  ├─ i18n/              it.json · en.json · es.json · index.ts (t(), formati Intl)
│  ├─ ui/                design system: tokens.css, Button, Card, Field, Segmented, Toggle,
│  │                     Sheet, Toast(Annulla 5 s), CountUp, EmptyState, haptics.ts
│  ├─ features/
│  │  ├─ onboarding/     benvenuto in 3 pagine + lingua
│  │  ├─ settings/       saldo+storico, rischio, cambio, regole, mercati, TF, backup, novità
│  │  ├─ checklist/
│  │  ├─ lots/
│  │  ├─ journal/        lista, filtri, "+" veloce, chiusura, foto compressa
│  │  ├─ stats/          numeri + grafici uPlot
│  │  └─ guide/          lezioni, quiz, lezione animata, esempi reali, widget TradingView, editor con PIN
│  └─ services/          (vuoto ora) — punto di aggancio futuro per account/abbonamenti
└─ tests/
   ├─ unit/              *.test.ts (Vitest)
   └─ e2e/               screenshot + offline + backup (Playwright)
```

## Ordine di costruzione (screenshot iPhone + riepilogo dopo ogni pezzo)
1. Design system  2. Impostazioni  3. Lotti  4. Checklist  5. Diario
6. Statistiche  7. Guida  8. Backup  9. Test completi + Lighthouse  10. Pubblicazione

## Verifica obbligatoria del calcolo d'esempio
995 € · 1,5 % · ORO BUY 3721 / SL 3705 · cambio 1,05
→ distanza 16 $ · 1 lotto perde 1.600 $ = 1.523,81 € · rischio 14,93 € · lotti 0,0098
→ avviso "anche 0,01 rischia 15,24 € (1,53 %)". Sarà il primo test scritto.

## Note
- Il widget TradingView e il link "Apri su TradingView" sono le uniche cose che usano internet; i tuoi dati non escono mai.
- Serve **Node.js LTS** sul PC per costruire l'app (ora non è installato).
