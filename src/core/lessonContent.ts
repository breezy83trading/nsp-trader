import type { Lesson } from './types';

/**
 * Le 6 lezioni predefinite, nelle tre lingue.
 * Seguono le domande della Checklist: etichetta NSP, zona Sniper, trend superiore, notizie/regole.
 * Solo teoria su esempi disegnati: nessun segnale, nessun prezzo reale.
 */
export const BUILT_IN_LESSONS: Lesson[] = [
  {
    id: 'b-signal',
    builtIn: true,
    order: 1,
    title: { it: "L'etichetta NSP", en: 'The NSP label', es: 'La etiqueta NSP' },
    body: {
      it: "L'etichetta BUY o SELL di NSP compare sulla candela che conferma il cambio di direzione. Conta solo quella del timeframe su cui fai il trade: se lavori sul 15m, l'etichetta deve essere sul 15m. Aspetta che la candela sia chiusa: un'etichetta che appare e poi sparisce non è un segnale.",
      en: "NSP's BUY or SELL label appears on the candle that confirms the change of direction. Only the label on the timeframe you trade counts: if you trade the 15m, the label must be on the 15m. Wait for the candle to close: a label that appears and then disappears is not a signal.",
      es: 'La etiqueta BUY o SELL de NSP aparece en la vela que confirma el cambio de dirección. Solo cuenta la del timeframe en el que operas: si operas en 15m, la etiqueta debe estar en 15m. Espera a que la vela cierre: una etiqueta que aparece y luego desaparece no es una señal.',
    },
    chart: { direction: 'BUY', layers: ['signal'] },
    imageId: null,
    quiz: {
      q: {
        it: "Lavori sul 15m e vedi un'etichetta BUY solo sul 5m. Vale per la checklist?",
        en: 'You trade the 15m and see a BUY label only on the 5m. Does it count for the checklist?',
        es: 'Operas en 15m y ves una etiqueta BUY solo en 5m. ¿Cuenta para el checklist?',
      },
      answer: false,
      explain: {
        it: 'No: conta solo l’etichetta del timeframe su cui fai il trade.',
        en: 'No: only the label on the timeframe you trade counts.',
        es: 'No: solo cuenta la etiqueta del timeframe en el que operas.',
      },
    },
    markets: [],
    timeframes: [],
  },
  {
    id: 'b-zone',
    builtIn: true,
    order: 2,
    title: { it: 'La zona dello Sniper', en: 'The Sniper zone', es: 'La zona del Sniper' },
    body: {
      it: "La zona dello Sniper è l'area dove il prezzo ha più probabilità di reagire. Un'etichetta NSP dentro la zona vale di più di una lontana: se il prezzo è già scappato via, lo stop diventa largo e il rischio cresce. Se l'etichetta è fuori zona, rispondi NO e aspetta.",
      en: "The Sniper zone is the area where price is more likely to react. An NSP label inside the zone is worth more than one far away: if price has already run, the stop gets wide and risk grows. If the label is outside the zone, answer NO and wait.",
      es: 'La zona del Sniper es el área donde es más probable que el precio reaccione. Una etiqueta NSP dentro de la zona vale más que una lejana: si el precio ya se escapó, el stop se vuelve amplio y el riesgo crece. Si la etiqueta está fuera de la zona, responde NO y espera.',
    },
    chart: { direction: 'BUY', layers: ['zone', 'signal'] },
    imageId: null,
    quiz: {
      q: {
        it: "Un'etichetta BUY lontana dalla zona Sniper è un'entrata valida?",
        en: 'Is a BUY label far from the Sniper zone a valid entry?',
        es: '¿Una etiqueta BUY lejos de la zona del Sniper es una entrada válida?',
      },
      answer: false,
      explain: {
        it: 'No: fuori zona lo stop è troppo largo. Aspetta il prossimo setup.',
        en: 'No: outside the zone the stop is too wide. Wait for the next setup.',
        es: 'No: fuera de la zona el stop es demasiado amplio. Espera el siguiente setup.',
      },
    },
    markets: [],
    timeframes: [],
  },
  {
    id: 'b-trend',
    builtIn: true,
    order: 3,
    title: { it: 'Il trend sul timeframe superiore', en: 'The trend on the higher timeframe', es: 'La tendencia en el timeframe superior' },
    body: {
      it: "Prima di entrare guarda il timeframe superiore: dal 5m al 15m, dal 15m al 1H, dal 1H al 4H. La Checklist lo sceglie da sola. Se il trend grande va nella tua stessa direzione, nuoti con la corrente; se va contro, anche un buon segnale fallisce più spesso.",
      en: 'Before entering, look at the higher timeframe: 5m to 15m, 15m to 1H, 1H to 4H. The Checklist picks it for you. If the bigger trend goes your way, you swim with the current; if it goes against you, even a good signal fails more often.',
      es: 'Antes de entrar, mira el timeframe superior: de 5m a 15m, de 15m a 1H, de 1H a 4H. El Checklist lo elige por ti. Si la tendencia mayor va en tu dirección, nadas con la corriente; si va en contra, incluso una buena señal falla más a menudo.',
    },
    chart: { direction: 'BUY', layers: ['trend', 'signal'] },
    imageId: null,
    quiz: {
      q: {
        it: 'Lavori sul 15m: controlli il trend sul 1H?',
        en: 'You trade the 15m: do you check the trend on the 1H?',
        es: 'Operas en 15m: ¿revisas la tendencia en 1H?',
      },
      answer: true,
      explain: {
        it: 'Sì: il 15m si conferma sul 1H.',
        en: 'Yes: the 15m is confirmed on the 1H.',
        es: 'Sí: el 15m se confirma en 1H.',
      },
    },
    markets: [],
    timeframes: [],
  },
  {
    id: 'b-sweep',
    builtIn: true,
    order: 4,
    title: { it: 'Lo sweep di liquidità', en: 'The liquidity sweep', es: 'El barrido de liquidez' },
    body: {
      it: "Sotto un minimo evidente ci sono molti stop. Lo sweep è quando il prezzo scende sotto quel minimo, prende quegli stop e rientra subito sopra. Da solo non è un motivo per entrare: diventa interessante quando dopo lo sweep arriva l'etichetta NSP nella zona giusta. Guarda la lezione animata per vedere i passaggi in ordine.",
      en: 'Below an obvious low there are many stops. A sweep is when price drops below that low, takes those stops and comes straight back above. On its own it is not a reason to enter: it becomes interesting when the NSP label appears in the right zone after the sweep. Watch the animated lesson to see the steps in order.',
      es: 'Debajo de un mínimo evidente hay muchos stops. El barrido es cuando el precio baja de ese mínimo, toma esos stops y vuelve enseguida arriba. Por sí solo no es motivo para entrar: se vuelve interesante cuando tras el barrido aparece la etiqueta NSP en la zona correcta. Mira la lección animada para ver los pasos en orden.',
    },
    chart: { direction: 'BUY', layers: ['liquidity', 'sweep'] },
    imageId: null,
    quiz: {
      q: {
        it: 'Lo sweep da solo basta per entrare?',
        en: 'Is a sweep alone enough to enter?',
        es: '¿El barrido por sí solo basta para entrar?',
      },
      answer: false,
      explain: {
        it: 'No: serve anche l’etichetta NSP nella zona e il resto della checklist.',
        en: 'No: you also need the NSP label in the zone and the rest of the checklist.',
        es: 'No: también necesitas la etiqueta NSP en la zona y el resto del checklist.',
      },
    },
    markets: [],
    timeframes: [],
  },
  {
    id: 'b-stop',
    builtIn: true,
    order: 5,
    title: { it: 'Stop e target', en: 'Stop and targets', es: 'Stop y objetivos' },
    body: {
      it: "Lo stop va oltre il punto che rende sbagliata l'idea, per esempio sotto lo sweep in un BUY. La distanza tra entrata e stop è 1R: è quello che rischi. I target sono a 1R, 2R e 3R: a ciascuno chiudi una parte (20 %, 30 %, 50 %) se i lotti si possono dividere, cioè da 0,05 in su. Con 0,01 non si divide: scegli un solo TP. Il calcolatore dei Lotti fa i conti per te e ti avvisa se il rapporto rischio/rendimento è sotto 1,5.",
      en: 'The stop goes beyond the point that proves the idea wrong, for example below the sweep in a BUY. The distance between entry and stop is 1R: that is what you risk. Targets are at 1R, 2R and 3R: at each you close a part (20%, 30%, 50%) if your lots can be split, that is from 0.05 up. With 0.01 you cannot split: pick one TP. The Lots calculator does the maths and warns you if risk/reward is below 1.5.',
      es: 'El stop va más allá del punto que invalida la idea, por ejemplo debajo del barrido en un BUY. La distancia entre entrada y stop es 1R: es lo que arriesgas. Los objetivos están en 1R, 2R y 3R: en cada uno cierras una parte (20 %, 30 %, 50 %) si los lotes se pueden dividir, es decir desde 0,05. Con 0,01 no se divide: elige un solo TP. La calculadora de Lotes hace las cuentas y te avisa si el riesgo/beneficio es menor de 1,5.',
    },
    chart: { direction: 'BUY', layers: ['sweep', 'signal', 'entry', 'stop', 'tp'] },
    imageId: null,
    quiz: {
      q: {
        it: 'Il prezzo arriva a 1R: chiudi tutto il trade?',
        en: 'Price reaches 1R: do you close the whole trade?',
        es: 'El precio llega a 1R: ¿cierras toda la operación?',
      },
      answer: false,
      explain: {
        it: 'No: a 1R chiudi il 20 %, il resto va verso 2R e 3R.',
        en: 'No: at 1R you close 20%, the rest goes on to 2R and 3R.',
        es: 'No: en 1R cierras el 20 %, el resto sigue hacia 2R y 3R.',
      },
    },
    markets: [],
    timeframes: [],
  },
  {
    id: 'b-rules',
    builtIn: true,
    order: 6,
    title: { it: 'Le regole che ti proteggono', en: 'The rules that protect you', es: 'Las reglas que te protegen' },
    body: {
      it: "Le regole servono nei giorni storti, non in quelli buoni. Massimo 3 trade al giorno, stop dopo una perdita, perdita massima del 3 % al giorno e del 6 % a settimana, niente trade nelle ore vietate e intorno alle notizie. Se l'app dice \"Giornata finita\", chiudi il grafico: domani è un altro giorno. Puoi cambiare i numeri nelle Impostazioni.",
      en: "Rules matter on bad days, not good ones. At most 3 trades a day, stop after a loss, max loss of 3% a day and 6% a week, no trades in forbidden hours or around news. If the app says \"Day over\", close the chart: tomorrow is another day. You can change the numbers in Settings.",
      es: 'Las reglas sirven en los días malos, no en los buenos. Máximo 3 operaciones al día, parar tras una pérdida, pérdida máxima del 3 % al día y del 6 % a la semana, nada de operar en horas prohibidas ni cerca de noticias. Si la app dice "Día terminado", cierra el gráfico: mañana es otro día. Puedes cambiar los números en Ajustes.',
    },
    chart: null,
    imageId: null,
    quiz: {
      q: {
        it: 'Con le regole predefinite, dopo una perdita puoi fare un altro trade oggi?',
        en: 'With the default rules, can you take another trade today after a loss?',
        es: 'Con las reglas por defecto, ¿puedes hacer otra operación hoy tras una pérdida?',
      },
      answer: false,
      explain: {
        it: 'No: "stop dopo 1 perdita" chiude la giornata.',
        en: 'No: "stop after 1 loss" ends the day.',
        es: 'No: "parar tras 1 pérdida" cierra el día.',
      },
    },
    markets: [],
    timeframes: [],
  },
];
