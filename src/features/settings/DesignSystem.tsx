import { useState } from 'preact/hooks';
import { Calculator, Check, Trash2, X } from 'lucide-preact';
import { fmtEur, fmtPct, parseNumber, t } from '../../i18n';
import { Banner, Button, Card, CountUp, Field, Ring, Segmented } from '../../ui/components';
import { showToast } from '../../ui/toast';
import { success } from '../../ui/haptics';
import type { Direction } from '../../core/types';

const COLORS: [string, string][] = [
  ['#0B0F14', 'bg'],
  ['#141A24', 'card'],
  ['#262E3C', 'border'],
  ['#EBEEF5', 'text'],
  ['#828A9B', 'text 2'],
  ['#00FFC8', 'NSP'],
  ['#FF2E7E', 'SELL'],
  ['#D4AF37', 'gold'],
  ['#FF465A', 'loss'],
];

/** Vetrina del design system: tutti i mattoncini dell'app in un posto solo. */
export function DesignSystem() {
  const [dir, setDir] = useState<Direction>('BUY');
  const [balance, setBalance] = useState('995');
  const [risk, setRisk] = useState('1,5');
  const [stop, setStop] = useState('3730');
  const [result, setResult] = useState(184.5);
  const [answers, setAnswers] = useState<(boolean | null)[]>([true, true, true, null, true, true]);

  const riskN = parseNumber(risk);
  const riskTone = riskN === null ? null : riskN > 3 ? 'red' : riskN > 2 ? 'yellow' : null;
  const done = answers.filter((a) => a === true).length;
  const anyNo = answers.some((a) => a === false);

  return (
    <>
      <Card title={t('ds.colors')}>
        <div class="swatches">
          {COLORS.map(([hex, name]) => (
            <div class="swatch">
              <div style={`background:${hex}`} />
              <span>
                {name}
                <br />
                {hex}
              </span>
            </div>
          ))}
        </div>
      </Card>

      <Card title={t('ds.buttons')}>
        <div class="stack">
          <Segmented
            label={t('common.direction')}
            value={dir}
            tone={dir === 'BUY' ? 'buy' : 'sell'}
            options={[
              { value: 'BUY', label: t('common.buy') },
              { value: 'SELL', label: t('common.sell') },
            ]}
            onChange={setDir}
          />
          <Button variant="primary" size="lg" block onClick={() => success()}>
            <Calculator size={20} aria-hidden="true" />
            {t('ds.sample.primary')}
          </Button>
          <div class="stack" style="gap:8px">
            <Button variant="gold" block>{t('ds.sample.secondary')}</Button>
            <Button variant="danger" block onClick={() => showToast(t('ds.sample.deleted'), { undo: () => {} })}>
              <Trash2 size={18} aria-hidden="true" />
              {t('ds.sample.danger')}
            </Button>
          </div>
        </div>
      </Card>

      <Card title={t('ds.fields')}>
        <div class="stack">
          <Field label={t('ds.sample.balance')} value={balance} onInput={setBalance} suffix="€" />
          <Field label={t('ds.sample.risk')} value={risk} onInput={setRisk} suffix="%" hint={riskTone ? undefined : '1–2 %'} />
          {riskTone && <Banner tone={riskTone}>{fmtPct(riskN!)}</Banner>}
          <Field
            label="Stop loss"
            value={stop}
            onInput={setStop}
            error={dir === 'BUY' && (parseNumber(stop) ?? 0) >= 3721 ? t('err.stopBuy') : dir === 'SELL' && (parseNumber(stop) ?? 1e9) <= 3721 ? t('err.stopSell') : null}
            hint="Entry 3721"
          />
        </div>
      </Card>

      <Card title={t('ds.numbers')} glow="gold">
        <p class="label">{t('ds.sample.result')}</p>
        <CountUp class={`big ${result >= 0 ? 'pos' : 'neg'}`} value={result} format={fmtEur} />
        <div class="row" style="margin-top:12px">
          <Button onClick={() => setResult((v) => Math.round((v + 37.25) * 100) / 100)}>+37,25</Button>
          <Button onClick={() => setResult((v) => Math.round((v - 52.1) * 100) / 100)}>−52,10</Button>
        </div>
      </Card>

      <Card title={t('ds.feedback')}>
        <div class="stack">
          <Banner tone="red">{t('warn.tooWide', { lots: '0,01', eur: fmtEur(15.24), pct: fmtPct(1.53) })}</Banner>
          <Banner tone="yellow">{t('warn.lowRR', { rr: '1,2' })}</Banner>
          <Banner tone="gold">{t('guide.disclaimer')}</Banner>
        </div>
      </Card>

      {/* Anteprima della Checklist (bozza A) */}
      <Card title={t('checklist.title')} glow={done === 6 ? 'green' : undefined}>
        <div class="row" style="justify-content:space-between;margin-bottom:12px">
          <span class="label">ORO · 15m · {dir}</span>
          <Ring
            value={done}
            total={6}
            size={56}
            ariaLabel={t('checklist.score', { done, total: 6 })}
            label={<strong class="num" style="font-size:15px">{done}/6</strong>}
          />
        </div>
        <div class="stack" style="gap:8px">
          {answers.map((a, i) => (
            <div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:12px">
              <span style="font-size:15px">{t(`checklist.q${i + 1}`, { dir, tf: '15m', htf: '1H' })}</span>
              <div class="row" style="flex:none;flex-wrap:nowrap;gap:6px">
                <button
                  class="icon-btn"
                  aria-label={t('common.no')}
                  aria-pressed={a === false}
                  style={a === false ? 'background:var(--red-a);color:var(--red);border-color:var(--red)' : ''}
                  onClick={() => setAnswers((s) => s.map((v, j) => (j === i ? false : v)))}
                >
                  <X size={20} />
                </button>
                <button
                  class="icon-btn"
                  aria-label={t('common.yes')}
                  aria-pressed={a === true}
                  style={a === true ? 'background:var(--green);color:var(--green-ink);border-color:var(--green)' : ''}
                  onClick={() => setAnswers((s) => s.map((v, j) => (j === i ? true : v)))}
                >
                  <Check size={20} />
                </button>
              </div>
            </div>
          ))}
        </div>
        <div style="margin-top:16px">
          {done === 6 ? (
            <Banner tone="green">{t('checklist.canEnter')}</Banner>
          ) : anyNo ? (
            <Banner tone="red">{t('checklist.dontEnter')}</Banner>
          ) : (
            <p class="label">{t('checklist.missing', { n: 6 - done })}</p>
          )}
        </div>
      </Card>
    </>
  );
}
