import { useState } from 'preact/hooks';
import { Check, X } from 'lucide-preact';
import { fmtInput, parseNumber, t, tIssue } from '../../i18n';
import { Banner, Button, Field, Segmented } from '../../ui/components';
import { success } from '../../ui/haptics';
import { showToast } from '../../ui/toast';
import { markets, newId, saveMarket } from '../../state/store';
import { validateMarket } from '../../core/settingsValidate';
import type { Currency, Market } from '../../core/types';

/** Modulo per aggiungere o modificare un mercato. */
export function MarketForm({ market, onDone }: { market: Market | null; onDone: () => void }) {
  const [name, setName] = useState(market?.name ?? '');
  const [pv, setPv] = useState(market ? fmtInput(market.pointValue) : '');
  const [ccy, setCcy] = useState<Currency>(market?.currency ?? 'USD');
  const [minLot, setMinLot] = useState(market ? fmtInput(market.minLot) : fmtInput(0.01));
  const [step, setStep] = useState(market ? fmtInput(market.lotStep) : fmtInput(0.01));
  const [spread, setSpread] = useState(market ? fmtInput(market.spread) : '');
  const [tv, setTv] = useState(market?.tvSymbol ?? '');
  const [tried, setTried] = useState(false);

  const draft = {
    id: market?.id,
    name: name.trim(),
    pointValue: parseNumber(pv) ?? NaN,
    currency: ccy,
    minLot: parseNumber(minLot) ?? NaN,
    lotStep: parseNumber(step) ?? NaN,
    spread: spread.trim() === '' ? 0 : (parseNumber(spread) ?? NaN),
  };
  const issues = validateMarket(draft, markets.value);
  const err = (f: string) => (tried ? tIssue(issues.find((i) => i.field === f)) : null);

  const submit = async () => {
    setTried(true);
    if (issues.length) return;
    const m: Market = {
      ...(market ?? {}),
      ...draft,
      id: market?.id ?? newId(),
      tvSymbol: tv.trim() || undefined,
    };
    await saveMarket(m);
    success();
    showToast(t('set.marketSaved', { name: m.name }));
    onDone();
  };

  return (
    <div class="card tight" style="background:var(--card-2)">
      <div class="stack">
        <strong style="font-size:18px">{market ? t('set.editMarket') : t('set.newMarket')}</strong>
        <Banner tone="gold">{t('set.marketHelp')}</Banner>
        <Field label={t('set.mName')} value={name} onInput={setName} inputMode="text" placeholder="NASDAQ" error={err('name')} />
        <Field
          label={t('set.mPointValue')}
          value={pv}
          onInput={setPv}
          placeholder="100"
          suffix={ccy === 'USD' ? '$' : '€'}
          hint={t('set.mPointValueHint')}
          error={err('pointValue')}
        />
        <div class="field">
          <span class="label">{t('set.mCurrency')}</span>
          <Segmented
            label={t('set.mCurrency')}
            value={ccy}
            options={[
              { value: 'USD', label: 'USD $' },
              { value: 'EUR', label: 'EUR €' },
            ]}
            onChange={setCcy}
          />
        </div>
        <div class="grid2">
          <Field label={t('set.mMinLot')} value={minLot} onInput={setMinLot} error={err('minLot')} />
          <Field label={t('set.mStep')} value={step} onInput={setStep} error={err('lotStep')} />
        </div>
        <Field label={t('set.mSpread')} value={spread} onInput={setSpread} placeholder="0,3" hint={t('set.mSpreadHint')} error={err('spread')} />
        <Field label={t('set.mTv')} value={tv} onInput={setTv} inputMode="text" placeholder="OANDA:XAUUSD" hint={t('set.mTvHint')} />
        <div class="grid2">
          <Button block onClick={onDone}>
            <X size={18} aria-hidden="true" />
            {t('action.cancel')}
          </Button>
          <Button variant="primary" block onClick={submit}>
            <Check size={18} aria-hidden="true" />
            {t('action.save')}
          </Button>
        </div>
      </div>
    </div>
  );
}
