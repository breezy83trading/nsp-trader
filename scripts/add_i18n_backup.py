import json
K = {
"backup.title": ["Backup", "Backup", "Copia de seguridad"],
"backup.export": ["Esporta backup completo", "Export full backup", "Exportar copia completa"],
"backup.csv": ["Esporta i trade in CSV (Excel)", "Export trades as CSV (Excel)", "Exportar operaciones en CSV (Excel)"],
"backup.import": ["Importa un backup", "Import a backup", "Importar una copia"],
"backup.working": ["Preparo il file…", "Preparing the file…", "Preparando el archivo…"],
"backup.exported": ["Backup salvato ({n} trade)", "Backup saved ({n} trades)", "Copia guardada ({n} operaciones)"],
"backup.csvDone": ["CSV salvato ({n} trade)", "CSV saved ({n} trades)", "CSV guardado ({n} operaciones)"],
"backup.imported": ["Backup importato", "Backup imported", "Copia importada"],
"backup.last": ["Ultimo backup: {d}", "Last backup: {d}", "Última copia: {d}"],
"backup.noneYet": ["Nessun backup ancora. Fallo appena hai qualche trade.", "No backup yet. Make one once you have some trades.", "Aún no hay copia. Hazla cuando tengas algunas operaciones."],
"backup.never": ["Non hai mai fatto un backup: se perdi il telefono perdi il diario.", "You've never made a backup: if you lose the phone you lose the journal.", "Nunca hiciste una copia: si pierdes el teléfono pierdes el diario."],
"backup.dueDays": ["Ultimo backup {n} giorni fa. Fanne uno nuovo.", "Last backup {n} days ago. Make a new one.", "Última copia hace {n} días. Haz una nueva."],
"backup.nudge": ["È ora di fare il backup del diario", "Time to back up your journal", "Es hora de hacer la copia del diario"],
"backup.confirmTitle": ["Sostituire i dati con questo backup?", "Replace your data with this backup?", "¿Sustituir tus datos con esta copia?"],
"backup.fileInfo": ["Backup del {d}: {t} trade, {m} mercati, {l} lezioni personali, {p} foto.", "Backup from {d}: {t} trades, {m} markets, {l} own lessons, {p} photos.", "Copia del {d}: {t} operaciones, {m} mercados, {l} lecciones propias, {p} fotos."],
"backup.replaceWarn": ["Tutti i dati attuali dell'app verranno sostituiti. Dopo potrai premere \"Annulla\" per 5 secondi.", "All current app data will be replaced. Afterwards you can tap \"Undo\" for 5 seconds.", "Todos los datos actuales de la app se sustituirán. Después podrás pulsar \"Deshacer\" durante 5 segundos."],
"backup.replace": ["Sostituisci", "Replace", "Sustituir"],
"backup.privacy": ["Il file contiene tutti i tuoi dati e foto. Resta dove lo salvi tu (File, iCloud, computer): l'app non lo manda da nessuna parte.", "The file holds all your data and photos. It stays wherever you save it (Files, iCloud, computer): the app never sends it anywhere.", "El archivo contiene todos tus datos y fotos. Se queda donde lo guardes (Archivos, iCloud, ordenador): la app no lo envía a ningún sitio."],
"err.backupJson": ["Questo file non è un backup leggibile.", "This file isn't a readable backup.", "Este archivo no es una copia legible."],
"err.backupFormat": ["Questo file non è un backup di NSP Trader.", "This file isn't an NSP Trader backup.", "Este archivo no es una copia de NSP Trader."],
"err.backupNewer": ["Il backup viene da una versione più nuova dell'app: aggiorna l'app e riprova.", "The backup comes from a newer app version: update the app and try again.", "La copia viene de una versión más nueva de la app: actualiza la app e inténtalo de nuevo."],
"err.backupBroken": ["Il backup è danneggiato: non ho cambiato niente.", "The backup is damaged: nothing was changed.", "La copia está dañada: no se ha cambiado nada."],
"err.backupExport": ["Non sono riuscito a creare il backup. Riprova.", "Couldn't create the backup. Try again.", "No se pudo crear la copia. Inténtalo de nuevo."],
"err.backupImport": ["Importazione non riuscita: i tuoi dati non sono cambiati.", "Import failed: your data hasn't changed.", "La importación falló: tus datos no han cambiado."],
"csv.opened": ["Apertura", "Opened", "Apertura"],
"csv.closed": ["Chiusura", "Closed", "Cierre"],
"csv.market": ["Mercato", "Market", "Mercado"],
"csv.tf": ["Timeframe", "Timeframe", "Timeframe"],
"csv.direction": ["Direzione", "Direction", "Dirección"],
"csv.entry": ["Entrata", "Entry", "Entrada"],
"csv.stop": ["Stop", "Stop", "Stop"],
"csv.tp": ["Take profit", "Take profit", "Take profit"],
"csv.lots": ["Lotti", "Lots", "Lotes"],
"csv.exit": ["Uscita", "Exit", "Salida"],
"csv.resultEur": ["Risultato EUR", "Result EUR", "Resultado EUR"],
"csv.resultR": ["Risultato R", "Result R", "Resultado R"],
"csv.status": ["Stato", "Status", "Estado"],
"csv.rules": ["Regole rispettate (1=sì)", "Rules followed (1=yes)", "Reglas respetadas (1=sí)"],
"csv.emotion": ["Emozione", "Emotion", "Emoción"],
"csv.forceReason": ["Motivo forzatura", "Override reason", "Motivo del forzado"],
"csv.note": ["Nota", "Note", "Nota"],
}
for i, code in enumerate(['it','en','es']):
    p=f'src/i18n/{code}.json'
    d=json.load(open(p,encoding='utf8'))
    for k,v in K.items(): d[k]=v[i]
    json.dump(d,open(p,'w',encoding='utf8'),ensure_ascii=False,indent=2)
    open(p,'a',encoding='utf8').write('\n')
print('ok', len(K))
