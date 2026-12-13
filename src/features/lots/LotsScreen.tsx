import { useEffect, useRef, useState } from 'preact/hooks';
import { ArrowDown, ChevronDown, ChevronUp, NotebookPen, RotateCcw, Settings2, ShieldAlert, ShieldCheck, Target } from 'lucide-preact';
import { fmtEur, fmtLots, fmtMoney, fmtNum, fmtPct, parseNumber, t, tIssue } from '../../i18n';
import { Banner, Button, Card, CountUp, Field, Segmented } from '../../ui/components';
import { success } from '../../ui/haptics';
import { showToast } from '../../ui/toast';
import { go } from '../../router';
import { newId, saveTrade, settings, visibleMarkets } from '../../state/store';
import { calcLots, type LotResult } from '../../core/lots';
import { TIMEFRAMES } from '../../core/timeframes';
import { round } from '../../core/money';
import type { Market, Trade } from '../../core/types';
import { emptyDraft, lotsDraft, patchDraft } from './draft';
import { openView } from '../journal/state';

const fmtPrice = (v: number) => fmtNum(v, 0, 6);

export function LotsScreen() {
  const s = settings.value!;
  const d = lotsDraft.value;
  const list = visibleMarkets.value;
  const market: Market | undefined = list.find((m) => m.id === (d.marketId ?? s.defaultMarketId)) ?? list[0];
  const tf = d.timeframe ?? s.defaultTimeframe;

  const entry = parseNumber(d.entry);
  const stop = parseNumber(d.stop);
  const tp = d.tp.trim() === '' ? null : parseNumber(d.tp);
  const started = d.entry.trim() !== '' && d.stop.trim() !== '';

  const out = market
    ? calcLots({
        balance: s.balance,
        riskPct: s.riskPct,
        eurusd: s.eurusd,
        maxLots: s.rules.maxLots,
        market,
        direction: d.direction,
        entry,
        stop,
        tp: d.tp.trim() === '' ? null : (tp ?? NaN),
      })
    : null;
  const issue = (f: string) => (out && !out.ok && started ? tIssue(out.issues.find((i) => i.field === f)) : null);
  // l'errore del TP compare appena lo scrivi, anche prima di stop/entrata
  const tpIssue = out && !out.ok && d.tp.trim() !== '' ? tIssue(out.issues.find((i) => i.field === 'tp')) : null;
  const res = out && out.ok ? out : null;

  return (
    <>
      <button class="card tight row" style="justify-content:space-between;width:100%;color:var(--text);text-align:left;flex-wrap:nowrap" onClick={() => go('settings')}>
        <span class="num" style="font-weight:600">
          {fmtEur(s.balance)} · {fmtPct(s.riskPct)} = <span style="color:var(--gold)">{fmtEur((s.balance * s.riskPct) / 100)}</span>
        </span>
        <span class="row muted" style="flex-wrap:nowrap;gap:6px">
          EUR/USD {fmtNum(s.eurusd, 2, 5)}
          <Settings2 size={18} aria-hidden="true" />
        </span>
      </button>

      {d.checklistOk !== null && (
        <Banner tone={d.checklistOk ? 'green' : 'red'}>{t(d.checklistOk ? 'lots.fromChecklist' : 'lots.fromChecklistForced')}</Banner>
      )}

      <Card>
        <div class="stack">
          <span class="label">{t('common.market')}</span>
          <div class="chip-grid" style="grid-template-columns:repeat(auto-fill,minmax(100px,1fr))">
            {list.map((m) => (
              <button class="chip" aria-pressed={market?.id === m.id} onClick={() => patchDraft({ marketId: m.id })}>
                {m.name}
              </button>
            ))}
          </div>
          <span class="label">{t('common.timeframe')}</span>
          <div class="hscroll" role="group" aria-label={t('common.timeframe')}>
            {TIMEFRAMES.map((x) => (
              <button class="chip" aria-pressed={tf === x} onClick={() => patchDraft({ timeframe: x })}>
                {x}
              </button>
            ))}
          </div>
          <Segmented
            label={t('common.direction')}
            value={d.direction}
            tone={d.direction === 'BUY' ? 'buy' : 'sell'}
            options={[
              { value: 'BUY', label: t('common.buy') },
              { value: 'SELL', label: t('common.sell') },
            ]}
            onChange={(v) => patchDraft({ direction: v })}
          />
          <Field label={t('lots.entry')} value={d.entry} onInput={(v) => patchDraft({ entry: v })} placeholder="3721" error={issue('entry')} />
          <Field label={t('lots.stop')} value={d.stop} onInput={(v) => patchDraft({ stop: v })} placeholder="3705" error={issue('stop')} />
          <Field label={t('lots.tp')} value={d.tp} onInput={(v) => patchDraft({ tp: v })} placeholder={t('lots.tpOptional')} error={tpIssue} />
          {started && (
            <Button variant="ghost" onClick={() => (lotsDraft.value = { ...emptyDraft(), marketId: d.marketId, timeframe: d.timeframe, direction: d.direction })}>
              <RotateCcw size={18} aria-hidden="true" />
              {t('lots.clear')}
            </Button>
          )}
        </div>
      </Card>

      {res && market && <Result r={res} market={market} tf={tf} />}
      {res && <StickySummary r={res} />}
      {!started && (
        <p class="muted" style="text-align:center">{t('lots.hint')}</p>
      )}
    </>
  );
}

function Result({ r, market, tf }: { r: LotResult; market: Market; tf: Trade['timeframe'] }) {
  const s = settings.value!;
  const d = lotsDraft.value;
  const [showCalc, setShowCalc] = useState(false);
  const reds = r.warnings.filter((w) => w.level === 'red' && w.key !== 'warn.tooWide');
  const fmtW = (p?: Record<string, string | number>) => {
    if (!p) return p;
    const o: Record<string, string | number> = { ...p };
    if (typeof o.eur === 'number') o.eur = fmtEur(o.eur);
    if (typeof o.pct === 'number') o.pct = fmtPct(o.pct);
    if (typeof o.lots === 'number') o.lots = fmtLots(o.lots);
    if (typeof o.max === 'number') o.max = fmtLots(o.max);
    if (typeof o.rr === 'number') o.rr = '1:' + fmtNum(o.rr, 1, 2);
    if (typeof o.spread === 'number') o.spread = fmtPrice(o.spread);
    return o;
  };
  const ccy = market.currency;
  const sign = d.direction === 'BUY' ? 1 : -1;

  const save = async () => {
    const now = new Date().toISOString();
    const trade: Trade = {
      id: newId(),
      openedAt: now,
      closedAt: null,
      marketId: market.id,
      marketName: market.name,
      timeframe: tf,
      direction: d.direction,
      entry: parseNumber(d.entry)!,
      stop: parseNumber(d.stop)!,
      tp: d.tp.trim() === '' ? null : parseNumber(d.tp),
      lots: r.lots,
      pointValue: market.pointValue,
      currency: market.currency,
      eurusd: s.eurusd,
      exit: null,
      resultEur: null,
      resultR: null,
      status: 'open',
      rulesRespected: d.checklistOk === true,
      forceReason: d.forceReason,
      emotion: null,
      note: '',
      imageId: null,
    };
    await saveTrade(trade);
    success();
    lotsDraft.value = { ...emptyDraft(), marketId: d.marketId, timeframe: d.timeframe };
    showToast(t('lots.saved'));
    openView({ kind: 'detail', id: trade.id });
    go('journal');
  };

  return (
    <>
      <Card glow={r.tooWide || reds.length ? undefined : 'green'}>
        <p class="label" id="lots-result" style="scroll-margin-top:100px">{t('lots.recommended')}</p>
        <div class="row" style="align-items:baseline;gap:10px">
          <CountUp class={`big ${r.tooWide ? 'neg' : 'pos'}`} value={r.lots} format={fmtLots} />
          <span class="muted">{t('lots.lotsUnit')}</span>
        </div>
        <div class="grid2" style="margin-top:12px">
          <div>
            <p class="label">{t('lots.realRisk')}</p>
            <p class="num" style="font-size:20px;font-weight:700">{fmtEur(r.actualRiskEur)}</p>
            <p class="muted num">{fmtPct(r.actualRiskPct)}</p>
          </div>
          <div>
            <p class="label">{t('lots.stopDistance')}</p>
            <p class="num" style="font-size:20px;font-weight:700">{fmtPrice(r.distance)}</p>
            <p class="muted num">{t('lots.perLot', { v: fmtMoney(r.lossPerLotCcy, ccy) })}</p>
          </div>
        </div>
        {r.tooWide && <p class="muted" style="margin-top:8px">{t('lots.belowMinNote', { lots: fmtLots(r.shownLots) })}</p>}
      </Card>

      {r.warnings.filter((w) => w.key !== 'warn.noSplit').map((w) => (
        <Banner tone={w.level}>{t(w.key, fmtW(w.params))}</Banner>
      ))}

      {!r.tooWide && <Card title={<><Target size={20} aria-hidden="true" style="color:var(--gold)" />{t('lots.targets')}</>}>
        {r.rr !== null && r.tpEur !== null && (
          <div class="list-row" style="padding-top:0">
            <span class="grow">
              <strong>{t('lots.yourTp')}</strong> <span class="muted num">{fmtPrice(parseNumber(d.tp)!)}</span>
            </span>
            <span class="num" style="text-align:right">
              <strong class="pos">+{fmtEur(r.tpEur)}</strong>
              <br />
              <span class="muted">R:R 1:{fmtNum(r.rr, 1, 2)}</span>
            </span>
          </div>
        )}
        {!r.canSplit && (
          <div style="margin-bottom:4px">
            <Banner tone="yellow">{t('warn.noSplit', { lots: fmtLots(r.lots) })}</Banner>
          </div>
        )}
        {r.tps.map((x) => (
          <div class="list-row">
            <span class="tp-badge">TP{x.r}</span>
            <span class="grow">
              <span class="num" style="font-weight:600">{fmtPrice(x.price)}</span>
              <br />
              <span class="muted">
                {x.closeLots !== null && x.closeShare !== null
                  ? t('lots.closeLots', { lots: fmtLots(x.closeLots), pct: fmtPct(x.closeShare * 100, 0), r: x.r })
                  : t('lots.allAt', { lots: fmtLots(r.lots), r: x.r })}
              </span>
            </span>
            <span class="num" style="text-align:right">
              {x.partialEur !== null ? (
                <>
                  <strong class="pos">+{fmtEur(x.partialEur)}</strong>
                  <br />
                  <span class="muted">{t('lots.ifAll', { v: fmtEur(x.fullEur) })}</span>
                </>
              ) : (
                <strong class="pos">+{fmtEur(x.fullEur)}</strong>
              )}
            </span>
          </div>
        ))}
        {r.canSplit && (
          <p class="muted" style="margin-top:8px">
            {t('lots.planTotal', {
              v: fmtEur(r.tps.reduce((a, x) => a + (x.partialEur ?? 0), 0)),
              r: fmtNum(r.tps.reduce((a, x) => a + (x.closeShare ?? 0) * x.r, 0), 1, 2),
            })}
          </p>
        )}
      </Card>}

      <Button variant="gold" block onClick={() => setShowCalc(!showCalc)} aria-expanded={showCalc}>
        {showCalc ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
        {t(showCalc ? 'lots.hideCalc' : 'lots.showCalc')}
      </Button>
      {showCalc && (
        <Card tight>
          <ol class="calc">
            <li>{t('calc.distance', { e: fmtPrice(parseNumber(d.entry)!), s: fmtPrice(parseNumber(d.stop)!), d: fmtPrice(r.distance) })}</li>
            <li>{t('calc.risk', { b: fmtEur(s.balance), p: fmtPct(s.riskPct), r: fmtEur(r.riskEur) })}</li>
            <li>
              {t('calc.perLot', { d: fmtPrice(r.distance), pv: fmtMoney(market.pointValue, ccy), l: fmtMoney(r.lossPerLotCcy, ccy) })}
              {ccy === 'USD' && <> {t('calc.convert', { l: fmtMoney(r.lossPerLotCcy, ccy), x: fmtNum(s.eurusd, 2, 5), e: fmtEur(r.lossPerLotEur) })}</>}
            </li>
            <li>{t('calc.lots', { r: fmtEur(r.riskEur), l: fmtEur(r.lossPerLotEur), raw: fmtNum(r.rawLots, 4, 4) })}</li>
            <li>
              {t('calc.floor', { step: fmtLots(market.lotStep), lots: fmtLots(round(Math.floor(r.rawLots / market.lotStep + 1e-9) * market.lotStep, 6)) })}
              {r.tooWide && <><br /><strong class="neg">{t('calc.belowMin', { min: fmtLots(market.minLot) })}</strong></>}
            </li>
            <li>{t('calc.real', { lots: fmtLots(r.shownLots), l: fmtEur(r.lossPerLotEur), v: fmtEur(r.actualRiskEur), p: fmtPct(r.actualRiskPct) })}</li>
            <li>{t('calc.tp', { e: fmtPrice(parseNumber(d.entry)!), sign: sign > 0 ? '+' : '−', d: fmtPrice(r.distance) })}</li>
          </ol>
        </Card>
      )}

      {r.lots > 0 ? (
        <>
          {d.checklistOk === null && (
            <Banner tone="yellow">{t('lots.noChecklist')}</Banner>
          )}
          <Button variant="primary" size="lg" block onClick={save}>
            <NotebookPen size={20} aria-hidden="true" />
            {t('lots.saveJournal')}
          </Button>
        </>
      ) : (
        <div class="row muted" style="justify-content:center;gap:8px;flex-wrap:nowrap">
          <ShieldAlert size={18} aria-hidden="true" style="color:var(--red)" />
          {t('lots.cannotSave')}
        </div>
      )}
      {d.checklistOk === true && r.lots > 0 && (
        <p class="row muted" style="justify-content:center;gap:6px">
          <ShieldCheck size={16} aria-hidden="true" style="color:var(--green)" />
          {t('lots.rulesOk')}
        </p>
      )}
    </>
  );
}

/** Barra in basso col risultato: lo vedi subito mentre scrivi i prezzi; toccala per scendere ai dettagli. */
function StickySummary({ r }: { r: LotResult }) {
  const [hidden, setHidden] = useState(false);
  const target = useRef<Element | null>(null);
  useEffect(() => {
    document.getElementById('main')?.classList.add('has-sticky');
    target.current = document.getElementById('lots-result');
    const io = new IntersectionObserver(([e]) => setHidden(e.isIntersecting || e.boundingClientRect.top < 0), { threshold: 0.4, rootMargin: '0px 0px -180px 0px' });
    if (target.current) io.observe(target.current);
    return () => {
      io.disconnect();
      document.getElementById('main')?.classList.remove('has-sticky');
    };
  }, []);
  if (hidden) return null;
  const bad = r.tooWide || r.warnings.some((w) => w.level === 'red');
  return (
    <div class="lots-sticky">
      <button onClick={() => target.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} aria-label={t('lots.goResult')}>
        <span class={`v ${r.tooWide ? 'neg' : 'pos'}`}>{fmtLots(r.lots)}</span>
        <span class="muted">{t('lots.lotsUnit')}</span>
        <span style="flex:1" />
        <span class={bad ? 'neg' : ''} style="font-weight:600">{fmtEur(r.actualRiskEur)} · {fmtPct(r.actualRiskPct)}</span>
        <ArrowDown size={20} aria-hidden="true" style="color:var(--text-2)" />
      </button>
    </div>
  );
}
