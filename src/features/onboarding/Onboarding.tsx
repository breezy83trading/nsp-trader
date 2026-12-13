import { useState } from 'preact/hooks';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, ListChecks, Calculator, NotebookPen, BarChart3, Lock } from 'lucide-preact';
import { fmtEur, fmtInput, parseNumber, t, tIssue } from '../../i18n';
import { Banner, Button, Field } from '../../ui/components';
import { Logo } from '../../ui/Logo';
import { success, tap } from '../../ui/haptics';
import { markets, saveMarket, settings, updateSettings } from '../../state/store';
import { riskLevel } from '../../core/defaults';
import { validateBalance, validateRisk } from '../../core/settingsValidate';
import { TIMEFRAMES } from '../../core/timeframes';
import { LanguagePicker } from '../settings/SettingsScreen';
import type { Timeframe } from '../../core/types';

/** Benvenuto alla prima apertura: cosa fa l'app → saldo e rischio → mercati. */
export function Onboarding() {
  const s = settings.value!;
  const [page, setPage] = useState(0);
  const [balance, setBalance] = useState(fmtInput(s.balance, 2));
  const [risk, setRisk] = useState(fmtInput(s.riskPct, 2));
  const [tf, setTf] = useState<Timeframe>(s.defaultTimeframe);
  const [tried, setTried] = useState(false);

  const bErr = tIssue(validateBalance(parseNumber(balance)));
  const rErr = tIssue(validateRisk(parseNumber(risk)));
  const visible = markets.value.filter((m) => !m.hidden);

  const next = async () => {
    if (page === 1) {
      setTried(true);
      if (bErr || rErr) return;
      const b = parseNumber(balance)!;
      const history = b !== s.balance ? [{ at: new Date().toISOString(), value: b }, ...s.balanceHistory] : s.balanceHistory;
      await updateSettings({ balance: b, balanceHistory: history, riskPct: parseNumber(risk)! });
    }
    if (page === 2) {
      const def = visible.some((m) => m.id === s.defaultMarketId) ? s.defaultMarketId : visible[0]?.id ?? 'gold';
      await updateSettings({ onboarded: true, defaultTimeframe: tf, defaultMarketId: def });
      success();
      return;
    }
    tap();
    setPage(page + 1);
  };

  const riskN = parseNumber(risk);
  const level = riskN !== null && !rErr ? riskLevel(riskN) : 'ok';

  return (
    <main class="onb">
      <div class="onb-top">
        <div class="onb-dots" role="img" aria-label={t('onb.step', { n: page + 1, total: 3 })}>
          {[0, 1, 2].map((i) => (
            <span class={i === page ? 'on' : i < page ? 'done' : ''} />
          ))}
        </div>
      </div>

      <div class="onb-body" key={page}>
        {page === 0 && (
          <>
            <div style="display:flex;justify-content:center;margin:8px 0 4px">
              <Logo size={96} />
            </div>
            <h1 class="onb-title">{t('onb.p1.title')}</h1>
            <p class="onb-text">{t('onb.p1.body')}</p>
            <div class="stack" style="gap:10px">
              {[
                [ListChecks, 'onb.f1'],
                [Calculator, 'onb.f2'],
                [NotebookPen, 'onb.f3'],
                [BarChart3, 'onb.f4'],
                [Lock, 'onb.f5'],
              ].map(([Icon, key]) => {
                const I = Icon as typeof Lock;
                return (
                  <div class="row" style="flex-wrap:nowrap;gap:12px">
                    <span class="onb-ico"><I size={20} aria-hidden="true" /></span>
                    <span>{t(key as string)}</span>
                  </div>
                );
              })}
            </div>
            <div class="stack" style="margin-top:8px">
              <span class="label">{t('settings.language')}</span>
              <LanguagePicker />
            </div>
          </>
        )}

        {page === 1 && (
          <>
            <h1 class="onb-title">{t('onb.p2.title')}</h1>
            <p class="onb-text">{t('onb.p2.body')}</p>
            <Field label={t('set.balance')} value={balance} onInput={setBalance} suffix="€" error={tried ? bErr : null} />
            <Field
              label={t('set.risk')}
              value={risk}
              onInput={setRisk}
              suffix="%"
              error={tried ? rErr : null}
              hint={!rErr && !bErr ? t('set.riskHint', { eur: fmtEur((parseNumber(balance)! * riskN!) / 100) }) : undefined}
            />
            {level !== 'ok' && (
              <Banner tone={level === 'red' ? 'red' : 'yellow'}>
                {t(level === 'red' ? 'set.riskRed' : 'set.riskYellow', { eur: fmtEur((parseNumber(balance)! * riskN!) / 100) })}
              </Banner>
            )}
          </>
        )}

        {page === 2 && (
          <>
            <h1 class="onb-title">{t('onb.p3.title')}</h1>
            <p class="onb-text">{t('onb.p3.body')}</p>
            <div class="stack" style="gap:8px">
              {markets.value.map((m) => (
                <button
                  class="card tight row"
                  style={`flex-wrap:nowrap;text-align:left;width:100%;color:var(--text);${m.hidden ? '' : 'border-color:var(--green)'}`}
                  aria-pressed={!m.hidden}
                  onClick={() => {
                    tap();
                    void saveMarket({ ...m, hidden: !m.hidden });
                  }}
                >
                  <span class="grow" style="font-weight:600;flex:1">{m.name}</span>
                  {m.hidden ? <EyeOff size={20} style="color:var(--text-2)" aria-hidden="true" /> : <Eye size={20} style="color:var(--green)" aria-hidden="true" />}
                </button>
              ))}
            </div>
            <p class="muted">{t('onb.moreMarkets')}</p>
            <span class="label">{t('set.timeframe')}</span>
            <div class="chip-grid">
              {TIMEFRAMES.map((x) => (
                <button class="chip" aria-pressed={tf === x} onClick={() => setTf(x)}>
                  {x}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div class="onb-actions">
        {page > 0 ? (
          <Button onClick={() => setPage(page - 1)} aria-label={t('action.back')}>
            <ArrowLeft size={20} aria-hidden="true" />
          </Button>
        ) : (
          <span />
        )}
        <Button variant="primary" size="lg" block onClick={next}>
          {page === 2 ? t('action.start') : t('action.next')}
          {page === 2 ? <Check size={20} aria-hidden="true" /> : <ArrowRight size={20} aria-hidden="true" />}
        </Button>
      </div>
      <p class="disclaimer" style="padding-bottom:calc(var(--safe-b) + 12px)">{t('app.disclaimer')}</p>
    </main>
  );
}
