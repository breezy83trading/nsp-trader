import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import {
  ChevronRight, Clock, ListChecks, Coins, Eye, EyeOff, Info, Languages, Palette, Pencil, Plus, RefreshCw, ShieldCheck, Sparkles, Trash2, Wallet, Timer,
} from 'lucide-preact';
import { fmtDate, fmtDateTime, fmtEur, fmtInput, fmtNum, lang, LANGS, parseNumber, t, tIssue } from '../../i18n';
import { go } from '../../router';
import { Banner, Button, Card, Field, NumField, Toggle } from '../../ui/components';
import { tap, success } from '../../ui/haptics';
import { showToast } from '../../ui/toast';
import { markets, removeMarket, saveMarket, settings, updateSettings } from '../../state/store';
import { APP_VERSION, isRateStale, riskLevel } from '../../core/defaults';
import { validateBalance, validateRate, validateRisk, validateWindow } from '../../core/settingsValidate';
import { TIMEFRAMES } from '../../core/timeframes';
import { DEFAULT_QUESTIONS, questionsOf } from '../../core/checklist';
import { questionText } from '../checklist/ChecklistScreen';
import type { Market, Rules, Settings } from '../../core/types';
import { MarketForm } from './MarketForm';
import { BackupCard } from './BackupCard';

const gold = 'color:var(--gold)';

export function SettingsScreen() {
  const s = settings.value;
  if (!s) return null;
  return (
    <>
      <AccountCard s={s} />
      <RateCard s={s} />
      <RulesCard rules={s.rules} />
      <QuestionsCard s={s} />
      <MarketsCard s={s} />
      <TimeframeCard s={s} />
      <LanguageCard />
      <div id="backup">
        <BackupCard />
      </div>
      <InfoCard />
    </>
  );
}

// ---------------- Conto ----------------
function AccountCard({ s }: { s: Settings }) {
  const [text, setText] = useState(fmtInput(s.balance, 2));
  const [err, setErr] = useState<string | null>(null);
  const parsed = parseNumber(text);
  const changed = parsed !== null && Math.abs(parsed - s.balance) > 1e-9;
  const level = riskLevel(s.riskPct);

  const saveBalance = () => {
    const e = tIssue(validateBalance(parsed));
    setErr(e);
    if (e || parsed === null) return;
    const history = [{ at: new Date().toISOString(), value: parsed }, ...s.balanceHistory].slice(0, 50);
    void updateSettings({ balance: parsed, balanceHistory: history });
    success();
    showToast(t('set.balanceSaved'));
  };

  return (
    <Card title={<><Wallet size={20} aria-hidden="true" style={gold} />{t('set.account')}</>}>
      <div class="stack">
        <Field
          label={t('set.balance')}
          value={text}
          suffix="€"
          error={err}
          onInput={(v) => {
            setText(v);
            setErr(null);
          }}
        />
        {changed && (
          <Button variant="primary" block onClick={saveBalance}>
            <RefreshCw size={18} aria-hidden="true" />
            {t('set.updateBalance')}
          </Button>
        )}
        {s.balanceHistory.length > 0 && (
          <details>
            <summary class="muted" style="min-height:44px;display:flex;align-items:center;cursor:pointer">
              {t('set.balanceHistory', { n: s.balanceHistory.length })}
            </summary>
            <div>
              {s.balanceHistory.slice(0, 10).map((h) => (
                <div class="list-row">
                  <span class="grow muted">{fmtDateTime(h.at)}</span>
                  <strong class="num">{fmtEur(h.value)}</strong>
                </div>
              ))}
            </div>
          </details>
        )}
        <hr class="divider" />
        <NumField
          label={t('set.risk')}
          value={s.riskPct}
          suffix="%"
          format={(v) => fmtInput(v, 2)}
          parse={parseNumber}
          validate={(v) => tIssue(validateRisk(v))}
          onCommit={(v) => updateSettings({ riskPct: v })}
          hint={level === 'ok' ? t('set.riskHint', { eur: fmtEur((s.balance * s.riskPct) / 100) }) : undefined}
        />
        {level !== 'ok' && (
          <Banner tone={level === 'red' ? 'red' : 'yellow'}>
            {t(level === 'red' ? 'set.riskRed' : 'set.riskYellow', { eur: fmtEur((s.balance * s.riskPct) / 100) })}
          </Banner>
        )}
      </div>
    </Card>
  );
}

// ---------------- Cambio ----------------
function RateCard({ s }: { s: Settings }) {
  const stale = isRateStale(s.eurusdDate);
  return (
    <Card title={<><Coins size={20} aria-hidden="true" style={gold} />{t('set.rate')}</>}>
      <div class="stack">
        <NumField
          label="EUR/USD"
          value={s.eurusd}
          format={(v) => fmtInput(v, 5)}
          parse={parseNumber}
          validate={(v) => tIssue(validateRate(v))}
          onCommit={(v) => updateSettings({ eurusd: v, eurusdDate: new Date().toISOString() })}
          hint={t('set.rateHint', { usd: fmtNum(s.eurusd, 2, 5) })}
        />
        <div class="row" style="justify-content:space-between">
          <span class="muted">{t('set.rateDate', { date: fmtDate(s.eurusdDate) })}</span>
          <Button
            variant="ghost"
            onClick={() => {
              void updateSettings({ eurusdDate: new Date().toISOString() });
              showToast(t('set.rateConfirmed'));
            }}
          >
            {t('set.rateStillValid')}
          </Button>
        </div>
        {stale && <Banner tone="yellow">{t('set.rateStale')}</Banner>}
      </div>
    </Card>
  );
}

// ---------------- Regole ----------------
function RulesCard({ rules }: { rules: Rules }) {
  const set = (patch: Partial<Rules>) => updateSettings({ rules: { ...rules, ...patch } });
  const int = (v: number | null, min: number, max: number) =>
    v === null || !Number.isInteger(v) || v < min || v > max ? t('err.intRange', { min, max }) : null;
  const pct = (v: number | null) => (v === null || !(v > 0) || v > 100 ? t('err.pctRange') : null);

  return (
    <Card title={<><ShieldCheck size={20} aria-hidden="true" style={gold} />{t('set.rules')}</>}>
      <div class="stack">
        <p class="muted">{t('set.rulesIntro')}</p>
        <div class="grid2">
          <NumField
            label={t('set.maxTrades')}
            value={rules.maxTradesPerDay}
            inputMode="numeric"
            format={(v) => String(v)}
            parse={parseNumber}
            validate={(v) => int(v, 1, 50)}
            onCommit={(v) => set({ maxTradesPerDay: v })}
          />
          <NumField
            label={t('set.maxLots')}
            value={rules.maxLots}
            format={(v) => fmtInput(v, 4)}
            parse={parseNumber}
            validate={(v) => (v === null || !(v > 0) ? t('err.positive') : null)}
            onCommit={(v) => set({ maxLots: v })}
          />
          <NumField
            label={t('set.maxDaily')}
            value={rules.maxDailyLossPct}
            suffix="%"
            format={(v) => fmtInput(v, 2)}
            parse={parseNumber}
            validate={pct}
            onCommit={(v) => set({ maxDailyLossPct: v })}
          />
          <NumField
            label={t('set.maxWeekly')}
            value={rules.maxWeeklyLossPct}
            suffix="%"
            format={(v) => fmtInput(v, 2)}
            parse={parseNumber}
            validate={pct}
            onCommit={(v) => set({ maxWeeklyLossPct: v })}
          />
        </div>
        <Toggle
          label={t('set.stopAfterLoss')}
          hint={t('set.stopAfterLossHint')}
          checked={rules.stopAfterLoss}
          onChange={(v) => set({ stopAfterLoss: v })}
        />
        <hr class="divider" />
        <div class="row" style="gap:8px">
          <Clock size={18} aria-hidden="true" style={gold} />
          <strong>{t('set.forbidden')}</strong>
        </div>
        <p class="muted">{t('set.forbiddenHint')}</p>
        {rules.forbiddenWindows.map((w, i) => {
          const err = tIssue(validateWindow(w));
          const update = (patch: Partial<typeof w>) =>
            set({ forbiddenWindows: rules.forbiddenWindows.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
          return (
            <div class="stack" style="gap:4px">
              <div class="row" style="flex-wrap:nowrap">
                <input
                  class="time-input"
                  type="time"
                  aria-label={t('set.from')}
                  value={w.start}
                  onInput={(e) => update({ start: (e.target as HTMLInputElement).value })}
                />
                <span class="muted">–</span>
                <input
                  class="time-input"
                  type="time"
                  aria-label={t('set.to')}
                  value={w.end}
                  onInput={(e) => update({ end: (e.target as HTMLInputElement).value })}
                />
                <button
                  class="icon-btn"
                  style="margin-left:auto"
                  aria-label={t('set.removeWindow')}
                  onClick={() => {
                    tap();
                    const before = rules.forbiddenWindows;
                    void set({ forbiddenWindows: before.filter((_, j) => j !== i) });
                    showToast(t('set.windowRemoved'), { undo: () => updateSettings({ rules: { ...settings.value!.rules, forbiddenWindows: before } }) });
                  }}
                >
                  <Trash2 size={18} />
                </button>
              </div>
              {err && <p class="error" role="alert" style="color:var(--red);font-size:14px">{err}</p>}
            </div>
          );
        })}
        <Button block onClick={() => set({ forbiddenWindows: [...rules.forbiddenWindows, { start: '14:00', end: '15:00' }] })}>
          <Plus size={18} aria-hidden="true" />
          {t('set.addWindow')}
        </Button>
        <NumField
          label={t('set.newsBuffer')}
          value={rules.newsBufferMin}
          inputMode="numeric"
          suffix="min"
          format={(v) => String(v)}
          parse={parseNumber}
          validate={(v) => int(v, 0, 240)}
          onCommit={(v) => set({ newsBufferMin: v })}
          hint={t('set.newsBufferHint')}
        />
      </div>
    </Card>
  );
}

// ---------------- Mercati ----------------
function MarketsCard({ s }: { s: Settings }) {
  const [editing, setEditing] = useState<Market | 'new' | null>(null);
  const list = markets.value;

  const remove = (m: Market) => {
    void removeMarket(m.id);
    if (s.defaultMarketId === m.id) void updateSettings({ defaultMarketId: list.find((x) => x.id !== m.id)?.id ?? 'gold' });
    showToast(t('set.marketRemoved', { name: m.name }), { undo: () => saveMarket(m) });
  };

  return (
    <Card title={<><Sparkles size={20} aria-hidden="true" style={gold} />{t('set.markets')}</>}>
      <div class="stack">
        <div>
          {list.map((m) => (
            <div class="list-row">
              <div class="grow">
                <div class="row" style="gap:8px">
                  <strong style={m.hidden ? 'color:var(--text-2)' : ''}>{m.name}</strong>
                  {s.defaultMarketId === m.id && <span class="badge">{t('set.default')}</span>}
                </div>
                <p class="muted num">
                  {t('set.marketLine', {
                    v: fmtNum(m.pointValue, 0, 4),
                    ccy: m.currency === 'USD' ? '$' : '€',
                    min: fmtNum(m.minLot, 0, 4),
                    step: fmtNum(m.lotStep, 0, 4),
                    spread: fmtNum(m.spread, 0, 5),
                  })}
                </p>
              </div>
              <button
                class="icon-btn"
                aria-label={m.hidden ? t('set.show') : t('set.hide')}
                aria-pressed={!m.hidden}
                onClick={() => {
                  tap();
                  void saveMarket({ ...m, hidden: !m.hidden });
                }}
              >
                {m.hidden ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
              <button class="icon-btn" aria-label={t('set.edit', { name: m.name })} onClick={() => setEditing(m)}>
                <Pencil size={18} />
              </button>
              {!m.builtIn && (
                <button class="icon-btn" aria-label={t('set.delete', { name: m.name })} onClick={() => remove(m)}>
                  <Trash2 size={18} />
                </button>
              )}
            </div>
          ))}
        </div>
        {editing ? (
          <MarketForm
            market={editing === 'new' ? null : editing}
            onDone={() => setEditing(null)}
          />
        ) : (
          <Button variant="gold" block onClick={() => setEditing('new')}>
            <Plus size={18} aria-hidden="true" />
            {t('set.addMarket')}
          </Button>
        )}
        <hr class="divider" />
        <span class="label">{t('set.defaultMarket')}</span>
        <div class="chip-grid" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr))">
          {list
            .filter((m) => !m.hidden)
            .map((m) => (
              <button class="chip" aria-pressed={s.defaultMarketId === m.id} onClick={() => updateSettings({ defaultMarketId: m.id })}>
                {m.name}
              </button>
            ))}
        </div>
      </div>
    </Card>
  );
}

// ---------------- Timeframe ----------------
function TimeframeCard({ s }: { s: Settings }) {
  return (
    <Card title={<><Timer size={20} aria-hidden="true" style={gold} />{t('set.timeframe')}</>}>
      <div class="chip-grid" role="group" aria-label={t('set.timeframe')}>
        {TIMEFRAMES.map((tf) => (
          <button
            class="chip"
            aria-pressed={s.defaultTimeframe === tf}
            onClick={() => {
              tap();
              void updateSettings({ defaultTimeframe: tf });
            }}
          >
            {tf}
          </button>
        ))}
      </div>
    </Card>
  );
}

// ---------------- Lingua ----------------
export function LanguagePicker() {
  return (
    <div class="seg" role="group" aria-label={t('settings.language')}>
      {LANGS.map((l) => (
        <button
          type="button"
          lang={l.code}
          aria-pressed={lang.value === l.code}
          onClick={() => {
            tap();
            lang.value = l.code;
          }}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

function LanguageCard() {
  return (
    <Card title={<><Languages size={20} aria-hidden="true" style={gold} />{t('settings.language')}</>}>
      <LanguagePicker />
    </Card>
  );
}

// ---------------- Info ----------------
function InfoCard() {
  const row = (icon: ComponentChildren, label: string, onClick: () => void, extra?: string) => (
    <button class="list-row" style="width:100%;background:none;border-left:0;border-right:0;border-top:0;text-align:left;color:var(--text);min-height:var(--tap)" onClick={onClick}>
      {icon}
      <span class="grow" style="font-weight:500">{label}</span>
      {extra && <span class="muted">{extra}</span>}
      <ChevronRight size={20} aria-hidden="true" style="color:var(--text-2)" />
    </button>
  );
  return (
    <Card title={<><Info size={20} aria-hidden="true" style={gold} />{t('set.info')}</>}>
      {row(<Sparkles size={20} aria-hidden="true" style={gold} />, t('set.whatsNew'), () => go('whatsnew'), `v${APP_VERSION}`)}
      {row(<Palette size={20} aria-hidden="true" style={gold} />, t('ds.title'), () => go('design'))}
      <p class="muted" style="margin-top:12px">{t('set.privacy')}</p>
    </Card>
  );
}

// ---------------- Domande della checklist ----------------
function QuestionsCard({ s }: { s: Settings }) {
  const qs = questionsOf(s.checklistQuestions);
  const custom = s.checklistQuestions.length > 0;
  // le domande predefinite si mostrano tradotte; se le modifichi diventano testo tuo
  const shown = (q: string) => (q.startsWith('@') ? questionText(q, 'BUY', s.defaultTimeframe) : q);
  const save = (list: string[]) => updateSettings({ checklistQuestions: list });
  return (
    <Card title={<><ListChecks size={20} aria-hidden="true" style={gold} />{t('set.questions')}</>}>
      <div class="stack">
        <p class="muted">{t('set.questionsHint')}</p>
        {qs.map((q, i) => (
          <div class="row" style="flex-wrap:nowrap">
            <span class="num muted" style="width:20px;flex:none">{i + 1}</span>
            <input
              class="input"
              style="font-size:16px;font-weight:500;min-height:48px"
              aria-label={t('set.questionN', { n: i + 1 })}
              value={shown(q)}
              onChange={(e) => {
                const v = (e.target as HTMLInputElement).value;
                const list = qs.map((x, j) => (j === i ? v : x));
                void save(list.map((x) => x.trim()).filter(Boolean));
              }}
            />
            <button
              class="icon-btn"
              aria-label={t('set.removeQuestion', { n: i + 1 })}
              onClick={() => {
                tap();
                const before = s.checklistQuestions;
                const next = qs.filter((_, j) => j !== i);
                if (next.length === 0) return;
                void save(next);
                showToast(t('set.questionRemoved'), { undo: () => updateSettings({ checklistQuestions: before }) });
              }}
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
        <Button block onClick={() => save([...qs, t('set.newQuestion')])}>
          <Plus size={18} aria-hidden="true" />
          {t('set.addQuestion')}
        </Button>
        {custom && JSON.stringify(qs) !== JSON.stringify(DEFAULT_QUESTIONS) && (
          <Button variant="ghost" block onClick={() => save([])}>
            <RefreshCw size={18} aria-hidden="true" />
            {t('set.resetQuestions')}
          </Button>
        )}
        <p class="muted">{t('set.questionsAuto')}</p>
      </div>
    </Card>
  );
}
