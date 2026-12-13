import { useState } from 'preact/hooks';
import { ArrowLeft, Check, Sparkles } from 'lucide-preact';
import { fmtInput, fmtLots, parseNumber, t, tIssue } from '../../i18n';
import { Button, Card, Field, Segmented, Toggle } from '../../ui/components';
import { success } from '../../ui/haptics';
import { showToast } from '../../ui/toast';
import { newId, saveTrade, settings, visibleMarkets, markets } from '../../state/store';
import { validatePrices } from '../../core/validate';
import { closeTrade, validateLots } from '../../core/journal';
import { calcLots } from '../../core/lots';
import { rFromResult } from '../../core/trade';
import { TIMEFRAMES } from '../../core/timeframes';
import type { Direction, Emotion, Timeframe, Trade } from '../../core/types';
import { openView } from './state';
import { EmotionPicker } from './TradeDetail';

/** "YYYY-MM-DDTHH:mm" nell'ora del telefono, per <input type="datetime-local"> */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Aggiunta veloce (meno di 10 secondi) e modifica di un trade. */
export function TradeForm({ trade }: { trade: Trade | null }) {
  const s = settings.value!;
  const list = visibleMarkets.value;
  const editing = trade !== null;
  const [marketId, setMarketId] = useState(trade?.marketId ?? s.defaultMarketId);
  const [tf, setTf] = useState<Timeframe>(trade?.timeframe ?? s.defaultTimeframe);
  const [dir, setDir] = useState<Direction>(trade?.direction ?? 'BUY');
  const [entry, setEntry] = useState(trade ? fmtInput(trade.entry) : '');
  const [stop, setStop] = useState(trade ? fmtInput(trade.stop) : '');
  const [tp, setTp] = useState(trade?.tp != null ? fmtInput(trade.tp) : '');
  const [lots, setLots] = useState(trade ? fmtInput(trade.lots) : '');
  const [exit, setExit] = useState(trade?.exit != null ? fmtInput(trade.exit) : '');
  const [when, setWhen] = useState(toLocalInput(trade?.openedAt ?? new Date().toISOString()));
  const [rules, setRules] = useState(trade?.rulesRespected ?? false);
  const [emotion, setEmotion] = useState<Emotion | null>(trade?.emotion ?? null);
  const [tried, setTried] = useState(false);

  // per i trade vecchi il mercato potrebbe essere stato nascosto o cancellato
  const market = markets.value.find((m) => m.id === marketId) ?? list[0];
  const e = parseNumber(entry);
  const st = parseNumber(stop);
  const tpN = tp.trim() === '' ? null : (parseNumber(tp) ?? NaN);
  const lotsN = parseNumber(lots);
  const exitN = exit.trim() === '' ? null : parseNumber(exit);

  const priceIssues = validatePrices(dir, e, st, tpN);
  const lotsIssue = market ? validateLots(lotsN, market.lotStep) : null;
  const exitIssue = exit.trim() !== '' && !(exitN !== null && exitN > 0) ? { field: 'exit', key: 'err.exitRequired' } : null;
  const whenOk = !Number.isNaN(new Date(when).getTime());
  const err = (f: string) => (tried ? tIssue(priceIssues.find((i) => i.field === f)) : null);

  // lotti consigliati dal calcolatore, da toccare per inserirli
  const sug = market ? calcLots({ balance: s.balance, riskPct: s.riskPct, eurusd: s.eurusd, maxLots: s.rules.maxLots, market, direction: dir, entry: e, stop: st, tp: null }) : null;
  const suggested = sug && sug.ok && sug.lots > 0 ? sug.lots : null;

  const submit = async () => {
    setTried(true);
    if (!market || priceIssues.length || lotsIssue || exitIssue || !whenOk) return;
    const base: Trade = {
      ...(trade ?? {
        id: newId(),
        closedAt: null,
        exit: null,
        resultEur: null,
        resultR: null,
        status: 'open' as const,
        forceReason: null,
        note: '',
        imageId: null,
        eurusd: s.eurusd,
      }),
      openedAt: new Date(when).toISOString(),
      marketId: market.id,
      marketName: market.name,
      timeframe: tf,
      direction: dir,
      entry: e!,
      stop: st!,
      tp: tpN,
      lots: lotsN!,
      pointValue: market.pointValue,
      currency: market.currency,
      rulesRespected: rules,
      emotion,
    };
    let out = base;
    if (exitN !== null) {
      const r = closeTrade(base, { mode: 'exit', exit: exitN }, trade?.closedAt ? new Date(trade.closedAt) : new Date());
      if (r.ok) out = r.trade;
    } else if (base.status === 'closed' && base.resultEur !== null) {
      // chiuso col risultato in €: ricalcola solo l'R con i nuovi prezzi/lotti
      out = { ...base, resultR: rFromResult(base, base.resultEur) };
    }
    await saveTrade(out);
    success();
    showToast(t(editing ? 'journal.updated' : 'journal.added'));
    openView(editing ? { kind: 'detail', id: out.id } : { kind: 'list' });
  };

  return (
    <>
      <div class="row" style="flex-wrap:nowrap">
        <button class="icon-btn" aria-label={t('action.back')} onClick={() => openView(editing ? { kind: 'detail', id: trade!.id } : { kind: 'list' })}>
          <ArrowLeft size={20} />
        </button>
        <h2 style="font-size:20px;font-weight:700">{t(editing ? 'journal.editTitle' : 'journal.newTitle')}</h2>
      </div>
      <Card>
        <div class="stack">
          <div class="hscroll" role="group" aria-label={t('common.market')}>
            {list.map((m) => (
              <button class="chip" aria-pressed={market?.id === m.id} onClick={() => setMarketId(m.id)}>
                {m.name}
              </button>
            ))}
          </div>
          <div class="hscroll" role="group" aria-label={t('common.timeframe')}>
            {TIMEFRAMES.map((x) => (
              <button class="chip" aria-pressed={tf === x} onClick={() => setTf(x)}>
                {x}
              </button>
            ))}
          </div>
          <Segmented
            label={t('common.direction')}
            value={dir}
            tone={dir === 'BUY' ? 'buy' : 'sell'}
            options={[
              { value: 'BUY', label: 'BUY' },
              { value: 'SELL', label: 'SELL' },
            ]}
            onChange={setDir}
          />
          <div class="grid2">
            <Field label={t('lots.entry')} value={entry} onInput={setEntry} error={err('entry')} />
            <Field label={t('lots.stop')} value={stop} onInput={setStop} error={err('stop')} />
          </div>
          <div class="grid2">
            <Field label={t('lots.tp')} value={tp} onInput={setTp} placeholder={t('lots.tpOptional')} error={err('tp')} />
            <Field label={t('journal.lots')} value={lots} onInput={setLots} error={tried ? tIssue(lotsIssue) : null} />
          </div>
          {suggested !== null && lotsN !== suggested && (
            <button class="chip" style="align-self:flex-start;padding:0 14px" onClick={() => setLots(fmtInput(suggested))}>
              <Sparkles size={16} aria-hidden="true" style="vertical-align:-3px" /> {t('journal.useSuggested', { lots: fmtLots(suggested) })}
            </button>
          )}
          <Field
            label={t('journal.exitOptional')}
            value={exit}
            onInput={setExit}
            placeholder={t('journal.exitPlaceholder')}
            error={tried ? tIssue(exitIssue) : null}
          />
          <div class="field">
            <label for="when">{t('journal.when')}</label>
            <input id="when" class="input" type="datetime-local" value={when} onInput={(ev) => setWhen((ev.target as HTMLInputElement).value)} style="font-size:16px;color-scheme:dark" />
          </div>
          <Toggle label={t('journal.rulesToggle')} hint={t('journal.rulesToggleHint')} checked={rules} onChange={setRules} />
          <div class="field">
            <span class="label">{t('journal.emotion')}</span>
            <EmotionPicker value={emotion} onChange={setEmotion} />
          </div>
        </div>
      </Card>
      <Button variant="primary" size="lg" block onClick={submit}>
        <Check size={20} aria-hidden="true" />
        {t('action.save')}
      </Button>
    </>
  );
}
