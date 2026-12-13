import { signal } from '@preact/signals';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { Calculator, Check, CircleCheckBig, CircleX, Clock, OctagonAlert, RotateCcw, ShieldCheck, X } from 'lucide-preact';
import { t } from '../../i18n';
import { Banner, Button, Card, Ring, Segmented } from '../../ui/components';
import { success, tap } from '../../ui/haptics';
import { go } from '../../router';
import { settings, trades, visibleMarkets } from '../../state/store';
import { dayStatus, forbiddenWindowNow } from '../../core/rules';
import { higherTimeframe, TIMEFRAMES } from '../../core/timeframes';
import { isValidForceReason, questionsOf, verdict, type Answer } from '../../core/checklist';
import { isMarketClosed, romeParts } from '../../core/time';
import type { Direction, Timeframe } from '../../core/types';
import { lotsDraft, emptyDraft } from '../lots/draft';

interface ChecklistState {
  marketId: string | null;
  timeframe: Timeframe | null;
  direction: Direction;
  answers: Answer[];
}

/** Resta in memoria se cambi scheda; si azzera con "Ricomincia" o dopo "Calcola lotti". */
const state = signal<ChecklistState>({ marketId: null, timeframe: null, direction: 'BUY', answers: [] });
const patch = (p: Partial<ChecklistState>) => (state.value = { ...state.value, ...p });

/** Punteggio per l'anello piccolo nella barra in alto: compare quando l'anello grande esce dallo schermo. */
export const miniScore = signal<{ done: number; total: number } | null>(null);

/** Ora attuale aggiornata ogni 30 secondi, per la risposta automatica sull'orario. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function questionText(q: string, dir: Direction, tf: Timeframe): string {
  if (!q.startsWith('@')) return q;
  const htf = higherTimeframe(tf);
  if (q === '@q3' && !htf) return t('checklist.q3top');
  return t(`checklist.${q.slice(1)}`, { dir, tf, htf: htf ?? '' });
}

export function ChecklistScreen() {
  const s = settings.value!;
  const st = state.value;
  const now = useNow();
  const list = visibleMarkets.value;
  const market = list.find((m) => m.id === (st.marketId ?? s.defaultMarketId)) ?? list[0];
  const tf = st.timeframe ?? s.defaultTimeframe;
  const qs = questionsOf(s.checklistQuestions);
  const answers: Answer[] = qs.map((_, i) => st.answers[i] ?? null);

  const forbidden = forbiddenWindowNow(now, s.rules);
  const day = dayStatus(trades.value, s.rules, s.balance, now);
  const closed = isMarketClosed(now);
  const v = verdict(answers, { forbidden, closed, day });
  const ringRef = useRef<HTMLDivElement>(null);
  const [ringOut, setRingOut] = useState(false);
  useEffect(() => {
    const el = ringRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    // la barra in alto copre circa 80px: l'anello conta come "fuori" quando ci finisce sotto
    const io = new IntersectionObserver(([e]) => setRingOut(!e.isIntersecting), { rootMargin: '-80px 0px 0px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    miniScore.value = ringOut ? { done: v.done, total: v.total } : null;
  }, [ringOut, v.done, v.total]);
  useEffect(() => () => void (miniScore.value = null), []);
  const p = romeParts(now);
  const hhmm = `${String(p.hh).padStart(2, '0')}:${String(p.mm).padStart(2, '0')}`;

  const answer = (i: number, a: boolean) => {
    tap(a ? 10 : 18);
    const next = [...answers];
    next[i] = next[i] === a ? null : a;
    patch({ answers: next });
  };

  const toLots = (ok: boolean, reason: string | null) => {
    success();
    lotsDraft.value = {
      ...emptyDraft(),
      marketId: market?.id ?? null,
      timeframe: tf,
      direction: st.direction,
      checklistOk: ok,
      forceReason: reason,
    };
    state.value = { ...st, answers: [] };
    go('lots');
  };

  return (
    <>
      <Card>
        <div class="row" style="justify-content:space-between;flex-wrap:nowrap;margin-bottom:12px">
          <div style="min-width:0">
            <p class="label">{t('checklist.setup')}</p>
            <p style="font-size:20px;font-weight:700" class="num">
              {market?.name} · {tf} · <span style={`color:${st.direction === 'BUY' ? 'var(--green)' : 'var(--pink)'}`}>{st.direction}</span>
            </p>
          </div>
          <div ref={ringRef}>
          <Ring
            value={v.done}
            total={v.total}
            size={60}
            ariaLabel={t('checklist.scoreAria', { done: v.done, total: v.total })}
            label={<strong class="num" style="font-size:15px">{v.done}/{v.total}</strong>}
          />
          </div>
        </div>
        <div class="stack">
          <div class="hscroll" role="group" aria-label={t('common.market')}>
            {list.map((m) => (
              <button class="chip" aria-pressed={market?.id === m.id} onClick={() => patch({ marketId: m.id })}>
                {m.name}
              </button>
            ))}
          </div>
          <div class="hscroll" role="group" aria-label={t('common.timeframe')}>
            {TIMEFRAMES.map((x) => (
              <button class="chip" aria-pressed={tf === x} onClick={() => patch({ timeframe: x, answers: [] })}>
                {x}
              </button>
            ))}
          </div>
          <Segmented
            label={t('common.direction')}
            value={st.direction}
            tone={st.direction === 'BUY' ? 'buy' : 'sell'}
            options={[
              { value: 'BUY', label: t('common.buy') },
              { value: 'SELL', label: t('common.sell') },
            ]}
            onChange={(d) => patch({ direction: d, answers: [] })}
          />
        </div>
      </Card>

      <Card tight>
        <ul class="qlist">
          {qs.map((q, i) => {
            const a = answers[i];
            const text = questionText(q, st.direction, tf);
            return (
              <li class={`q ${a === false ? 'is-no' : a === true ? 'is-yes' : ''}`}>
                <span class="q-text">{text}</span>
                <div class="yn" role="group" aria-label={text}>
                  <button class="yn-no" aria-pressed={a === false} aria-label={t('common.no')} onClick={() => answer(i, false)}>
                    <X size={22} aria-hidden="true" />
                  </button>
                  <button class="yn-yes" aria-pressed={a === true} aria-label={t('common.yes')} onClick={() => answer(i, true)}>
                    <Check size={22} aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
          <AutoRow
            text={t('checklist.q5')}
            ok={!forbidden && !closed}
            detail={closed ? t('checklist.timeClosed', { time: hhmm }) : forbidden ? t('checklist.timeNo', { time: hhmm, start: forbidden.start, end: forbidden.end }) : t('checklist.timeYes', { time: hhmm })}
          />
          <AutoRow
            text={t('checklist.q6')}
            ok={day.allowed}
            detail={t('checklist.limitsDetail', { n: day.tradesToday, max: s.rules.maxTradesPerDay, l: day.lossesToday })}
          />
        </ul>
      </Card>

      <VerdictCard v={v} qs={qs} dir={st.direction} tf={tf} onGo={toLots} />

      {answers.some((a) => a !== null) && (
        <Button variant="ghost" block onClick={() => patch({ answers: [] })}>
          <RotateCcw size={18} aria-hidden="true" />
          {t('checklist.restart')}
        </Button>
      )}
    </>
  );
}

function AutoRow({ text, ok, detail }: { text: string; ok: boolean; detail: string }) {
  return (
    <li class={`q auto ${ok ? 'is-yes' : 'is-no'}`}>
      <span class="q-text">
        {text}
        <span class="q-detail">
          <Clock size={14} aria-hidden="true" /> {t('common.auto')} · {detail}
        </span>
      </span>
      <span class={`auto-pill ${ok ? 'yes' : 'no'}`}>{ok ? t('common.yes') : t('common.no')}</span>
    </li>
  );
}

function VerdictCard(props: {
  v: ReturnType<typeof verdict>;
  qs: string[];
  dir: Direction;
  tf: Timeframe;
  onGo: (ok: boolean, reason: string | null) => void;
}) {
  const { v } = props;
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const id = useId();

  if (v.kind === 'pending')
    return <p class="muted" style="text-align:center">{t('checklist.missing', { n: v.missing })}</p>;

  if (v.kind === 'go')
    return (
      <section class="verdict go" aria-live="polite">
        <CircleCheckBig size={40} aria-hidden="true" />
        <h2>{t('checklist.canEnter')}</h2>
        <Button variant="primary" size="lg" block onClick={() => props.onGo(true, null)}>
          <Calculator size={20} aria-hidden="true" />
          {t('checklist.calcLots')}
        </Button>
      </section>
    );

  if (v.kind === 'no')
    return (
      <section class="verdict no" aria-live="polite">
        <CircleX size={40} aria-hidden="true" />
        <h2>{t('checklist.dontEnter')}</h2>
        <ul class="reasons">
          {v.noIndexes.map((i) => (
            <li>{t('checklist.because', { q: questionText(props.qs[i], props.dir, props.tf) })}</li>
          ))}
        </ul>
        <p class="muted">{t('checklist.noAdvice')}</p>
      </section>
    );

  // bloccato: regole del giorno o orario
  const valid = isValidForceReason(reason);
  // weekend: il mercato è chiuso, non c'è niente da forzare
  const closed = v.reasons.some((r) => r.key === 'block.marketClosed');
  return (
    <section class="verdict blocked" aria-live="polite">
      <OctagonAlert size={40} aria-hidden="true" />
      <h2>{t(closed ? 'block.closedTitle' : 'block.title')}</h2>
      <ul class="reasons">
        {v.reasons.map((r) => (
          <li>{t(r.key, r.params)}</li>
        ))}
      </ul>
      {!closed && (
      <details class="force">
        <summary>{t('checklist.forceOpen')}</summary>
        <div class="stack" style="margin-top:12px">
          <Banner tone="red">{t('checklist.forceWarn')}</Banner>
          <div class="field">
            <label for={id}>{t('checklist.forceReason')}</label>
            <textarea
              id={id}
              class="textarea"
              rows={3}
              value={reason}
              aria-invalid={tried && !valid ? 'true' : undefined}
              onInput={(e) => setReason((e.target as HTMLTextAreaElement).value)}
              placeholder={t('checklist.forcePlaceholder')}
            />
            {tried && !valid && <p class="error" role="alert">{t('checklist.forceTooShort')}</p>}
          </div>
          <Button
            variant="danger"
            block
            onClick={() => {
              setTried(true);
              if (valid) props.onGo(false, reason.trim());
            }}
          >
            {t('checklist.forceGo')}
          </Button>
        </div>
      </details>
      )}
      {!closed && (
        <p class="row muted" style="gap:6px;justify-content:center">
          <ShieldCheck size={16} aria-hidden="true" />
          {t('checklist.blockAdvice')}
        </p>
      )}
    </section>
  );
}
