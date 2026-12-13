# NSP Trader

App personale per il trading con l'indicatore NSP: checklist prima di ogni trade, calcolo dei lotti, diario con foto ed emozioni, statistiche e guida.

**Strumento personale · non è un consiglio finanziario.**

## Privacy

- Tutti i dati (trade, foto, impostazioni) restano **solo sul telefono**, nel database del browser.
- Nessun server, nessun account, nessun tracciamento. Il sito contiene solo il codice dell'app, mai i tuoi dati.
- Il backup è un file che salvi tu dove vuoi (File, iCloud, computer).

## Installarla sull'iPhone (3 passi)

1. Apri il link dell'app in **Safari** (non in Chrome).
2. Tocca il pulsante **Condividi** (il quadrato con la freccia in su).
3. Scegli **Aggiungi alla schermata Home**, poi **Aggiungi**.

L'icona NSP compare sulla Home: si apre a tutto schermo e funziona anche senza internet.
Quando esce una versione nuova, l'app mostra "Aggiorna": i tuoi dati restano.

> Importante: su iPhone i dati sono legati all'app sulla Home. Fai il backup (Impostazioni → Backup) ogni settimana; l'app te lo ricorda.

## Per lo sviluppo

```bash
npm install
npm run dev        # sviluppo
npm test           # test dei calcoli (Vitest)
npm run build      # versione finale in dist/
npx playwright test   # prove nel browser (iPhone e PC, offline, backup)
node scripts/lighthouse.mjs   # Lighthouse (con `npm run preview` attivo)
```

Ogni push su `main` esegue i test e pubblica su GitHub Pages (`.github/workflows/pages.yml`).

Stack: Vite, TypeScript, Preact, IndexedDB (idb), vite-plugin-pwa, uPlot, Lucide.
