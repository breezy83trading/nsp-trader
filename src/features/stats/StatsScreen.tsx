import { signal } from '@preact/signals';
import { BarChart3, Info, NotebookPen, Plus } from 'lucide-preact';
import { fmtEur, fmtNum, fmtPct, fmtR, t } from '../../i18n';
import { Banner, Button, Card, EmptyState, Segmented } from '../../ui/components';
import { DailyChart, EquityChart } from '../../ui/Chart';
import { go } from '../../router';
import { markets, settings, trades } from '../../state/store';
import { bestCombos, computeStats, equityCurve, filterForStats, groupBy, pnlByDay, startBalanceFor, type Period, type Stats, type StatsFilter } from '../../core/stats';
import { TIMEFRAMES } from '../../core/timeframes';
import { openView } from '../journal/state';

const filter = signal<StatsFilter>({ period: 'month', marketId: null, timeframe: null });
const NONE = '—';

const signed = (v: number) => (v > 0 ? '+' : '') + fmtEur(v);
const tone = (v: number | null) => (v === null || v === 0 ? '' : v > 0 ? 'pos' : 'neg');

export function StatsScreen() {
  const s = settings.value!;
  const all = trades.value;
  const f = filter.value;
  const set = (p: Partial<StatsFilter>) => (filter.value = { ...f, ...p });

  if (!all.some((x) => x.status === 'closed'))
    return (
      <EmptyState
        icon={<BarChart3 size={56} style="color:var(--gold)" strokeWidth={1.5} aria-hidden="true" />}
        title={t('stats.emptyTitle')}
        body={t('stats.emptyBody')}
        action={
          <Button
            variant="primary"
            size="lg"
            onClick={() => {
              openView({ kind: 'new' });
              go('journal');
            }}
          >
            <Plus size={20} aria-hidden="true" />
            {t('journal.add')}
          </Button>
        }
      />
    );

  const list = filterForStats(all, f, new Date());
  const start = startBalanceFor(list, s.balanceHistory, s.balance);
  const st = computeStats(list, start);
  const pts = equityCurve(list, start);
  // la curva parte dal saldo iniziale, poco prima del primo trade chiuso
  const firstClosed = list.filter((x) => x.status === 'closed').map((x) => x.openedAt).sort()[0];
  const curve = pts.length ? [{ at: firstClosed, value: start }, ...pts] : pts;
  const days = pnlByDay(list);
  const chip = (on: boolean, label: string, onClick: () => void) => (
    <button class="chip" aria-pressed={on} onClick={onClick}>
      {label}
    </button>
  );

  return (
    <>
      <Segmented<Period>
        label={t('stats.period')}
        value={f.period}
        options={[
          { value: 'week', label: t('stats.week') },
          { value: 'month', label: t('stats.month') },
          { value: 'all', label: t('stats.all') },
        ]}
        onChange={(period) => set({ period })}
      />
      <div class="hscroll" role="group" aria-label={t('common.market')}>
        {chip(f.marketId === null, t('stats.allMarkets'), () => set({ marketId: null }))}
        {markets.value.map((m) => chip(f.marketId === m.id, m.name, () => set({ marketId: m.id })))}
      </div>
      <div class="hscroll" role="group" aria-label={t('common.timeframe')}>
        {chip(f.timeframe === null, t('stats.allTf'), () => set({ timeframe: null }))}
        {TIMEFRAMES.map((x) => chip(f.timeframe === x, x, () => set({ timeframe: x })))}
      </div>

      {st.count === 0 ? (
        <EmptyState
          icon={<NotebookPen size={48} style="color:var(--text-2)" strokeWidth={1.5} aria-hidden="true" />}
          title={t('stats.noneInPeriod')}
          body={t('stats.noneInPeriodBody')}
        />
      ) : (
        <>
          {st.lowSample && <Banner tone="yellow">{t('stats.lowSample', { n: st.count })}</Banner>}
          <Numbers st={st} />

          <Card title={t('stats.equity')}>
            {curve.length >= 2 ? (
              <EquityChart points={curve} label={t('stats.equityAria', { from: fmtEur(start), to: fmtEur(curve[curve.length - 1].value) })} />
            ) : (
              <p class="muted">{t('stats.needTwo')}</p>
            )}
          </Card>

          <Card title={t('stats.daily')}>
            <DailyChart days={days} label={t('stats.dailyAria', { n: days.length })} />
          </Card>

          <Card title={t('stats.rulesTitle')}>
            <Bars
              rows={[true, false].map((r) => {
                const g = groupBy(list, (x) => String(x.rulesRespected)).find((x) => x.key === String(r));
                return { label: t(r ? 'journal.rulesYes' : 'journal.rulesNo'), g };
              })}
            />
          </Card>

          <Card title={t('stats.emotionTitle')}>
            <Bars
              rows={(['calm', 'rush', 'fear', 'anger'] as const).map((e) => ({
                label: t(`emotion.${e}`),
                g: groupBy(list, (x) => x.emotion).find((x) => x.key === e),
              }))}
            />
            {list.some((x) => x.status === 'closed' && !x.emotion) && <p class="muted" style="margin-top:8px">{t('stats.emotionMissing')}</p>}
          </Card>

          <Card title={t('stats.bestTitle')}>
            <Best list={list} />
          </Card>
        </>
      )}
    </>
  );
}

function Numbers({ st }: { st: Stats }) {
  const pf = st.profitFactor === null ? NONE : st.profitFactor === Infinity ? '∞' : fmtNum(st.profitFactor, 2, 2);
  const cell = (label: string, value: string, cls = '', hint?: string) => (
    <div class="stat">
      <span class="label">
        {label}
        {hint && (
          <span class="tip" title={hint} aria-label={hint} role="note">
            <Info size={14} aria-hidden="true" />
          </span>
        )}
      </span>
      <strong class={`num ${cls}`}>{value}</strong>
    </div>
  );
  return (
    <Card glow={st.totalEur > 0 ? 'green' : undefined}>
      <span class="label">{t('stats.result')}</span>
      <p class={`big ${tone(st.totalEur)}`}>{signed(st.totalEur)}</p>
      <p class="muted num">{t('stats.tradesCount', { n: st.count, w: st.wins, l: st.losses })}</p>
      <div class="stats-grid">
        {cell(t('stats.winRate'), st.winRate === null ? NONE : fmtPct(st.winRate, 0))}
        {cell(t('stats.totalR'), fmtR(st.totalR), tone(st.totalR))}
        {cell(t('stats.avgR'), st.avgR === null ? NONE : fmtR(st.avgR), tone(st.avgR))}
        {cell(t('stats.pf'), pf, '', t('stats.pfHint'))}
        {cell(t('stats.dd'), st.maxDrawdownEur ? `${fmtEur(st.maxDrawdownEur)} · ${fmtPct(st.maxDrawdownPct, 1)}` : NONE, st.maxDrawdownEur ? 'neg' : '', t('stats.ddHint'))}
        {cell(t('stats.streak'), String(st.maxLossStreak), st.maxLossStreak >= 3 ? 'neg' : '')}
      </div>
    </Card>
  );
}

type Group = { count: number; eur: number; winRate: number } | undefined;

/** Barre orizzontali: lunghezza = |risultato|, verde o rosso. */
function Bars({ rows }: { rows: { label: string; g: Group }[] }) {
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.g?.eur ?? 0)));
  return (
    <ul class="hbars">
      {rows.map(({ label, g }) => (
        <li>
          <div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px">
            <span>{label}</span>
            <span class={`num ${g ? tone(g.eur) : 'muted'}`} style="font-weight:700">
              {g ? signed(g.eur) : NONE}
            </span>
          </div>
          <div class="hbar">
            <span class={g && g.eur < 0 ? 'neg' : 'pos'} style={`width:${g ? (Math.abs(g.eur) / max) * 100 : 0}%`} />
          </div>
          <span class="muted num">{g ? t('stats.groupLine', { n: g.count, w: fmtPct(g.winRate, 0) }) : t('stats.noTrades')}</span>
        </li>
      ))}
    </ul>
  );
}

function Best({ list }: { list: Parameters<typeof bestCombos>[0] }) {
  const rows = bestCombos(list).slice(0, 8);
  return (
    <div class="table-wrap">
      <table class="tbl">
        <thead>
          <tr>
            <th scope="col">{t('stats.colSetup')}</th>
            <th scope="col">{t('stats.colTime')}</th>
            <th scope="col" class="r">{t('stats.colTrades')}</th>
            <th scope="col" class="r">{t('stats.colResult')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const [m, tf, band] = r.key.split('|');
            return (
              <tr>
                <td>
                  <strong>{m}</strong> <span class="muted">{tf}</span>
                </td>
                <td class="num">{band}</td>
                <td class="num r">
                  {r.count} <span class="muted">· {fmtPct(r.winRate, 0)}</span>
                </td>
                <td class={`num r ${tone(r.eur)}`} style="font-weight:700">
                  {signed(r.eur)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p class="muted" style="margin-top:8px">{t('stats.bestHint')}</p>
    </div>
  );
}
