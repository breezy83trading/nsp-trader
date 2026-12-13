import json
K = {
"stats.emptyBody": ["Le statistiche compaiono dopo il primo trade chiuso nel Diario.", "Stats appear after your first closed trade in the Journal.", "Las estadísticas aparecen tras tu primera operación cerrada en el Diario."],
"stats.period": ["Periodo", "Period", "Periodo"],
"stats.week": ["Settimana", "Week", "Semana"],
"stats.month": ["Mese", "Month", "Mes"],
"stats.all": ["Tutto", "All", "Todo"],
"stats.allMarkets": ["Tutti i mercati", "All markets", "Todos los mercados"],
"stats.allTf": ["Tutti i TF", "All TFs", "Todos los TF"],
"stats.noneInPeriod": ["Nessun trade chiuso qui", "No closed trades here", "Ninguna operación cerrada aquí"],
"stats.noneInPeriodBody": ["Cambia periodo o filtri per vedere i numeri.", "Change the period or filters to see numbers.", "Cambia el periodo o los filtros para ver los números."],
"stats.lowSample": ["Pochi dati: i numeri non sono ancora affidabili ({n} trade su almeno 20).", "Not much data: the numbers aren't reliable yet ({n} trades of at least 20).", "Pocos datos: los números aún no son fiables ({n} operaciones de al menos 20)."],
"stats.result": ["Risultato", "Result", "Resultado"],
"stats.tradesCount": ["{n} trade · {w} vinti · {l} persi", "{n} trades · {w} won · {l} lost", "{n} operaciones · {w} ganadas · {l} perdidas"],
"stats.winRate": ["% vincenti", "% winners", "% ganadoras"],
"stats.totalR": ["R totale", "Total R", "R total"],
"stats.avgR": ["R medio", "Average R", "R media"],
"stats.pf": ["Profit factor", "Profit factor", "Profit factor"],
"stats.pfHint": ["Guadagni ÷ perdite. Sopra 1 guadagni, sotto 1 perdi.", "Gains ÷ losses. Above 1 you make money, below 1 you lose.", "Ganancias ÷ pérdidas. Por encima de 1 ganas, por debajo pierdes."],
"stats.dd": ["Drawdown massimo", "Max drawdown", "Drawdown máximo"],
"stats.ddHint": ["La discesa più grande del conto da un massimo.", "The biggest drop of the account from a peak.", "La mayor caída de la cuenta desde un máximo."],
"stats.streak": ["Perdite di fila (max)", "Losses in a row (max)", "Pérdidas seguidas (máx.)"],
"stats.equity": ["Curva del conto", "Equity curve", "Curva de la cuenta"],
"stats.equityAria": ["Curva del conto da {from} a {to}", "Equity curve from {from} to {to}", "Curva de la cuenta de {from} a {to}"],
"stats.needTwo": ["La curva compare dal secondo trade chiuso.", "The curve appears from the second closed trade.", "La curva aparece a partir de la segunda operación cerrada."],
"stats.daily": ["Risultato per giorno", "Result per day", "Resultado por día"],
"stats.dailyAria": ["Risultato di {n} giorni: verde in guadagno, rosso in perdita", "Result over {n} days: green for gains, red for losses", "Resultado de {n} días: verde ganancia, rojo pérdida"],
"stats.rulesTitle": ["Regole rispettate vs no", "Rules followed vs not", "Reglas respetadas vs no"],
"stats.emotionTitle": ["Per emozione", "By emotion", "Por emoción"],
"stats.emotionMissing": ["Alcuni trade non hanno l'emozione: aggiungila nel Diario.", "Some trades have no emotion: add it in the Journal.", "Algunas operaciones no tienen emoción: añádela en el Diario."],
"stats.groupLine": ["{n} trade · {w} vincenti", "{n} trades · {w} winners", "{n} operaciones · {w} ganadoras"],
"stats.noTrades": ["nessun trade", "no trades", "ninguna operación"],
"stats.bestTitle": ["Dove guadagni di più", "Where you make the most", "Dónde ganas más"],
"stats.colSetup": ["Mercato · TF", "Market · TF", "Mercado · TF"],
"stats.colTime": ["Orario", "Time", "Horario"],
"stats.colTrades": ["Trade", "Trades", "Ops."],
"stats.colResult": ["Risultato", "Result", "Resultado"],
"stats.bestHint": ["Orari in ora di Roma, a fasce di 4 ore. Dall'alto: dove guadagni di più.", "Rome time, 4-hour bands. Top: where you make the most.", "Hora de Roma, franjas de 4 horas. Arriba: donde más ganas."],
}
for i, code in enumerate(['it','en','es']):
    p=f'src/i18n/{code}.json'
    d=json.load(open(p,encoding='utf8'))
    for k,v in K.items(): d[k]=v[i]
    json.dump(d,open(p,'w',encoding='utf8'),ensure_ascii=False,indent=2)
    open(p,'a',encoding='utf8').write('\n')
print('ok', len(K))
