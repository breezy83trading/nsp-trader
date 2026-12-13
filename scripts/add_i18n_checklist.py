import json
K = {
"checklist.setup": ["Il tuo setup", "Your setup", "Tu setup"],
"checklist.scoreAria": ["{done} risposte su {total} sono SÌ", "{done} of {total} answers are YES", "{done} de {total} respuestas son SÍ"],
"checklist.missing": ["Rispondi alle domande: ne manca {n}", "Answer the questions: {n} left", "Responde a las preguntas: falta {n}"],
"checklist.q3top": ["Il trend di fondo va nella stessa direzione?", "Is the bigger-picture trend in the same direction?", "¿La tendencia de fondo va en la misma dirección?"],
"checklist.timeYes": ["ora {time}, consentito", "it's {time}, allowed", "son las {time}, permitido"],
"checklist.timeNo": ["ora {time}, vietato {start}–{end}", "it's {time}, restricted {start}–{end}", "son las {time}, prohibido {start}–{end}"],
"checklist.limitsDetail": ["trade oggi {n}/{max} · perdite {l}", "trades today {n}/{max} · losses {l}", "operaciones hoy {n}/{max} · pérdidas {l}"],
"checklist.because": ["NO: {q}", "NO: {q}", "NO: {q}"],
"checklist.noAdvice": ["Aspetta il prossimo segnale. Il mercato non scappa.", "Wait for the next signal. The market isn't going anywhere.", "Espera la próxima señal. El mercado no se va a ninguna parte."],
"checklist.restart": ["Ricomincia", "Start over", "Empezar de nuevo"],
"checklist.forceOpen": ["Voglio entrare lo stesso", "I want to enter anyway", "Quiero entrar igualmente"],
"checklist.forceWarn": ["Il trade verrà segnato nel diario come \"regole NON rispettate\" e lo vedrai nelle statistiche.", "The trade will be marked \"rules NOT followed\" in your journal and you'll see it in your stats.", "La operación se marcará en el diario como \"reglas NO respetadas\" y la verás en las estadísticas."],
"checklist.forceReason": ["Perché vuoi entrare? (obbligatorio)", "Why do you want to enter? (required)", "¿Por qué quieres entrar? (obligatorio)"],
"checklist.forcePlaceholder": ["Scrivi il motivo vero", "Write the real reason", "Escribe el motivo real"],
"checklist.forceTooShort": ["Scrivi un motivo di almeno 10 caratteri", "Write a reason of at least 10 characters", "Escribe un motivo de al menos 10 caracteres"],
"checklist.forceGo": ["Entra comunque (regole NON rispettate)", "Enter anyway (rules NOT followed)", "Entrar igualmente (reglas NO respetadas)"],
"checklist.blockAdvice": ["Domani è un altro giorno.", "Tomorrow is another day.", "Mañana será otro día."],
"block.forbiddenTime": ["Orario vietato: {start}–{end}", "Restricted hours: {start}–{end}", "Horario prohibido: {start}–{end}"],
"set.questions": ["Domande della Checklist", "Checklist questions", "Preguntas del Checklist"],
"set.questionsHint": ["Modifica, aggiungi o togli le domande SÌ/NO. Il testo che scrivi tu resta in quella lingua.", "Edit, add or remove the YES/NO questions. Text you write stays in that language.", "Edita, añade o quita las preguntas SÍ/NO. El texto que escribes se queda en ese idioma."],
"set.questionN": ["Domanda {n}", "Question {n}", "Pregunta {n}"],
"set.removeQuestion": ["Elimina domanda {n}", "Remove question {n}", "Eliminar pregunta {n}"],
"set.questionRemoved": ["Domanda eliminata", "Question removed", "Pregunta eliminada"],
"set.newQuestion": ["Nuova domanda?", "New question?", "¿Nueva pregunta?"],
"set.addQuestion": ["Aggiungi domanda", "Add question", "Añadir pregunta"],
"set.resetQuestions": ["Ripristina le domande predefinite", "Restore default questions", "Restaurar preguntas predeterminadas"],
"set.questionsAuto": ["\"Orario consentito\" e \"Limiti di oggi\" sono automatici e restano sempre.", "\"Trading hours allowed\" and \"Today's limits\" are automatic and always stay.", "\"Horario permitido\" y \"Límites de hoy\" son automáticos y siempre están."],
}
for i, code in enumerate(['it','en','es']):
    p=f'src/i18n/{code}.json'
    d=json.load(open(p,encoding='utf8'))
    for k,v in K.items(): d[k]=v[i]
    json.dump(d,open(p,'w',encoding='utf8'),ensure_ascii=False,indent=2)
    open(p,'a',encoding='utf8').write('\n')
print('ok', len(K))
