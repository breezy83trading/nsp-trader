import json
K = {
"lots.entry": ["Entrata", "Entry", "Entrada"],
"lots.stop": ["Stop loss", "Stop loss", "Stop loss"],
"lots.tp": ["Take profit", "Take profit", "Take profit"],
"lots.tpOptional": ["facoltativo", "optional", "opcional"],
"lots.clear": ["Svuota i prezzi", "Clear prices", "Borrar precios"],
"lots.hint": ["Scrivi entrata e stop loss: il calcolo è immediato.", "Enter entry and stop loss: the result is instant.", "Escribe entrada y stop loss: el cálculo es inmediato."],
"lots.recommended": ["Lotti consigliati", "Recommended size", "Lotes recomendados"],
"lots.lotsUnit": ["lotti", "lots", "lotes"],
"lots.realRisk": ["Rischio reale", "Actual risk", "Riesgo real"],
"lots.stopDistance": ["Distanza stop", "Stop distance", "Distancia del stop"],
"lots.perLot": ["1 lotto perde {v}", "1 lot loses {v}", "1 lote pierde {v}"],
"lots.belowMinNote": ["Il rischio mostrato è quello del lotto minimo ({lots}).", "Risk shown is for the minimum lot ({lots}).", "El riesgo mostrado es el del lote mínimo ({lots})."],
"lots.targets": ["Obiettivi", "Targets", "Objetivos"],
"lots.yourTp": ["Il tuo TP", "Your TP", "Tu TP"],
"lots.closeShare": ["Chiudi il {pct} a {r}R", "Close {pct} at {r}R", "Cierra el {pct} en {r}R"],
"lots.ifAll": ["tutto: {v}", "all: {v}", "todo: {v}"],
"lots.planTotal": ["Se arrivi a TP3 con le chiusure 20/30/50: {v} ({r}R).", "If price reaches TP3 with 20/30/50 closes: {v} ({r}R).", "Si llegas a TP3 con cierres 20/30/50: {v} ({r}R)."],
"lots.showCalc": ["Mostra calcolo", "Show calculation", "Ver cálculo"],
"lots.hideCalc": ["Nascondi calcolo", "Hide calculation", "Ocultar cálculo"],
"lots.saveJournal": ["Salva nel diario", "Save to journal", "Guardar en el diario"],
"lots.saved": ["Trade aperto salvato nel diario", "Open trade saved to journal", "Operación abierta guardada en el diario"],
"lots.cannotSave": ["Con questo stop non puoi entrare rispettando il rischio.", "With this stop you can't enter within your risk.", "Con este stop no puedes entrar respetando tu riesgo."],
"lots.noChecklist": ["Non hai fatto la Checklist: il trade verrà segnato \"regole NON rispettate\".", "You skipped the Checklist: the trade will be marked \"rules NOT followed\".", "No has hecho el Checklist: la operación se marcará como \"reglas NO respetadas\"."],
"lots.fromChecklist": ["Checklist completa: tutti SÌ.", "Checklist complete: all YES.", "Checklist completo: todo SÍ."],
"lots.fromChecklistForced": ["Regole forzate: il trade verrà segnato \"regole NON rispettate\".", "Rules overridden: the trade will be marked \"rules NOT followed\".", "Reglas forzadas: la operación se marcará como \"reglas NO respetadas\"."],
"lots.rulesOk": ["Verrà segnato \"regole rispettate\".", "It will be marked \"rules followed\".", "Se marcará como \"reglas respetadas\"."],
"calc.distance": ["Distanza = |{e} − {s}| = {d}", "Distance = |{e} − {s}| = {d}", "Distancia = |{e} − {s}| = {d}"],
"calc.risk": ["Rischio = {b} × {p} = {r}", "Risk = {b} × {p} = {r}", "Riesgo = {b} × {p} = {r}"],
"calc.perLot": ["1 lotto perde {d} × {pv} = {l}", "1 lot loses {d} × {pv} = {l}", "1 lote pierde {d} × {pv} = {l}"],
"calc.convert": ["→ {l} ÷ {x} = {e}", "→ {l} ÷ {x} = {e}", "→ {l} ÷ {x} = {e}"],
"calc.lots": ["Lotti = {r} ÷ {l} = {raw}", "Lots = {r} ÷ {l} = {raw}", "Lotes = {r} ÷ {l} = {raw}"],
"calc.floor": ["Arrotondo per difetto al passo {step} → {lots}", "Round down to the {step} step → {lots}", "Redondeo a la baja al paso {step} → {lots}"],
"calc.belowMin": ["È sotto il lotto minimo ({min}): non entrare.", "That's below the minimum lot ({min}): don't enter.", "Está por debajo del lote mínimo ({min}): no entres."],
"calc.real": ["Rischio reale = {lots} × {l} = {v} ({p})", "Actual risk = {lots} × {l} = {v} ({p})", "Riesgo real = {lots} × {l} = {v} ({p})"],
"calc.tp": ["TP1/2/3 = {e} {sign} 1, 2, 3 × {d}", "TP1/2/3 = {e} {sign} 1, 2, 3 × {d}", "TP1/2/3 = {e} {sign} 1, 2, 3 × {d}"],
}
for i, code in enumerate(['it','en','es']):
    p=f'src/i18n/{code}.json'
    d=json.load(open(p,encoding='utf8'))
    for k,v in K.items(): d[k]=v[i]
    json.dump(d,open(p,'w',encoding='utf8'),ensure_ascii=False,indent=2)
    open(p,'a',encoding='utf8').write('\n')
print('ok', len(K))
