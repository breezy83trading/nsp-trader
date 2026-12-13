import { useState } from 'preact/hooks';
import { ChevronRight, DatabaseBackup, Filter, NotebookPen, Plus, ShieldAlert, Image as ImageIcon, X } from 'lucide-preact';
import { fmtDate, fmtTime, fmtEur, fmtLots, fmtNum, fmtR, locale, t } from '../../i18n';
import { Button, Card, EmptyState } from '../../ui/components';
import { tap } from '../../ui/haptics';
import { markets, settings, trades } from '../../state/store';
import { activeFilters, EMPTY_FILTER, filterTrades, monthsOf } from '../../core/journal';
import { tradeFlags } from '../../core/rules';
import { backupDue } from '../../core/backup';
import { go } from '../../router';
import { TIMEFRAMES } from '../../core/timeframes';
import type { Trade } from '../../core/types';
import { journalFilter, journalView, openView } from './state';
import { TradeForm } from './TradeForm';
import { TradeDetail } from './TradeDetail';

export const fmtPrice = (v: number) => fmtNum(v, 0, 6);

export function JournalScreen() {
  const v = journalView.value;
  if (v.kind === 'new') return <TradeForm trade={null} />;
  if (v.kind === 'edit') {
    const tr = trades.value.find((x) => x.id === v.id);
    return tr ? <TradeForm trade={tr} /> : <JournalList />;
  }
  if (v.kind === 'detail') {
    const tr = trades.value.find((x) => x.id === v.id);
    return tr ? <TradeDetail trade={tr} /> : <JournalList />;
  }
  return <JournalList />;
}

function monthLabel(key: string) {
  const [y, m] = key.split('-').map(Number);
  return new Intl.DateTimeFormat(locale.value, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 15)));
}

function JournalList() {
  const all = trades.value;
  const f = journalFilter.value;
  const [showFilters, setShowFilters] = useState(false);
  const list = filterTrades(all, f);
  const n = activeFilters(f);
  const closed = list.filter((x) => x.status === 'closed');
  const total = closed.reduce((a, x) => a + (x.resultEur ?? 0), 0);

  if (all.length === 0)
    return (
      <EmptyState
        icon={<NotebookPen size={56} style="color:var(--gold)" strokeWidth={1.5} aria-hidden="true" />}
        title={t('journal.emptyTitle')}
        body={t('journal.emptyBody')}
        action={
          <Button variant="primary" size="lg" onClick={() => openView({ kind: 'new' })}>
            <Plus size={20} aria-hidden="true" />
            {t('journal.add')}
          </Button>
        }
      />
    );

  const set = (p: Partial<typeof f>) => (journalFilter.value = { ...f, ...p });
  const chip = (on: boolean, label: string, onClick: () => void) => (
    <button class="chip" aria-pressed={on} onClick={() => { tap(); onClick(); }}>
      {label}
    </button>
  );

  const due = backupDue(settings.value!.lastBackupAt, all.length, new Date());

  return (
    <>
      {due && (
        <button
          class="backup-nudge"
          onClick={() => {
            go('settings');
            setTimeout(() => document.getElementById('backup')?.scrollIntoView({ block: 'start' }), 50);
          }}
        >
          <DatabaseBackup size={20} aria-hidden="true" />
          <span class="grow">{t('backup.nudge')}</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      )}
      <div class="row" style="justify-content:space-between;flex-wrap:nowrap">
        <div>
          <p class="label">{t('journal.count', { n: list.length })}</p>
          <p class={`num ${total > 0 ? 'pos' : total < 0 ? 'neg' : ''}`} style="font-size:22px;font-weight:700">
            {closed.length ? (total > 0 ? '+' : '') + fmtEur(total) : t('common.none')}
          </p>
        </div>
        <Button variant={n ? 'gold' : 'secondary'} onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters}>
          <Filter size={18} aria-hidden="true" />
          {n ? t('journal.filtersN', { n }) : t('journal.filters')}
        </Button>
      </div>

      {showFilters && (
        <Card tight>
          <div class="stack">
            <span class="label">{t('common.market')}</span>
            <div class="hscroll">
              {chip(f.marketId === null, t('journal.all'), () => set({ marketId: null }))}
              {markets.value.map((m) => chip(f.marketId === m.id, m.name, () => set({ marketId: m.id })))}
            </div>
            <span class="label">{t('common.timeframe')}</span>
            <div class="hscroll">
              {chip(f.timeframe === null, t('journal.all'), () => set({ timeframe: null }))}
              {TIMEFRAMES.map((x) => chip(f.timeframe === x, x, () => set({ timeframe: x })))}
            </div>
            <span class="label">{t('journal.month')}</span>
            <div class="hscroll">
              {chip(f.month === null, t('journal.all'), () => set({ month: null }))}
              {monthsOf(all).map((m) => chip(f.month === m, monthLabel(m), () => set({ month: m })))}
            </div>
            <span class="label">{t('journal.outcome')}</span>
            <div class="hscroll">
              {chip(f.outcome === null, t('journal.all'), () => set({ outcome: null }))}
              {chip(f.outcome === 'win', t('journal.winners'), () => set({ outcome: 'win' }))}
              {chip(f.outcome === 'loss', t('journal.losers'), () => set({ outcome: 'loss' }))}
              {chip(f.outcome === 'open', t('journal.openOnes'), () => set({ outcome: 'open' }))}
            </div>
            <span class="label">{t('journal.rules')}</span>
            <div class="hscroll">
              {chip(f.rules === null, t('journal.all'), () => set({ rules: null }))}
              {chip(f.rules === true, t('journal.rulesYes'), () => set({ rules: true }))}
              {chip(f.rules === false, t('journal.rulesNo'), () => set({ rules: false }))}
            </div>
            {n > 0 && (
              <Button variant="ghost" block onClick={() => (journalFilter.value = { ...EMPTY_FILTER })}>
                <X size={18} aria-hidden="true" />
                {t('journal.clearFilters')}
              </Button>
            )}
          </div>
        </Card>
      )}

      {list.length === 0 ? (
        <p class="muted" style="text-align:center;padding:24px 0">{t('journal.noMatch')}</p>
      ) : (
        <ul class="trade-list">
          {list.map((tr, i) => {
            const prev = list[i - 1];
            const day = fmtDate(tr.openedAt);
            const showDay = !prev || fmtDate(prev.openedAt) !== day;
            return (
              <>
                {showDay && <li class="day-sep">{day}</li>}
                <TradeRow tr={tr} />
              </>
            );
          })}
        </ul>
      )}

      <button class="fab" aria-label={t('journal.add')} onClick={() => { tap(); openView({ kind: 'new' }); }}>
        <Plus size={28} aria-hidden="true" />
      </button>
    </>
  );
}

function TradeRow({ tr }: { tr: Trade }) {
  const flags = tradeFlags(tr, trades.value, settings.value!.rules);
  const closed = tr.status === 'closed';
  const res = tr.resultEur ?? 0;
  return (
    <li>
      <button class="trade-row" onClick={() => openView({ kind: 'detail', id: tr.id })}>
        <span class={`dir-badge ${tr.direction === 'BUY' ? 'buy' : 'sell'}`}>{tr.direction}</span>
        <span class="grow" style="min-width:0">
          <span class="row" style="gap:6px;flex-wrap:nowrap">
            <strong>{tr.marketName}</strong>
            <span class="muted" style="white-space:nowrap">· {tr.timeframe} · {fmtTime(tr.openedAt)}</span>
            {tr.imageId && <ImageIcon size={14} aria-hidden="true" style="color:var(--text-2);flex:none" />}
          </span>
          <span class="muted num" style="display:block">
            {fmtPrice(tr.entry)} → {closed && tr.exit !== null ? fmtPrice(tr.exit) : closed ? '€' : '…'} · {fmtLots(tr.lots)}
          </span>
        </span>
        <span class="num" style="text-align:right;flex:none">
          {closed ? (
            <>
              <strong class={res > 0 ? 'pos' : res < 0 ? 'neg' : ''}>{(res > 0 ? '+' : '') + fmtEur(res)}</strong>
              <br />
              <span class="muted">{fmtR(tr.resultR ?? 0)}</span>
            </>
          ) : (
            <span class="badge">{t('journal.open')}</span>
          )}
        </span>
        <ChevronRight size={18} aria-hidden="true" style="color:var(--text-2);flex:none" />
        {(!tr.rulesRespected || flags.length > 0) && (
          <span class="row-flags">
            {!tr.rulesRespected && <span class="flag red"><ShieldAlert size={12} aria-hidden="true" /> {t('journal.rulesNotRespected')}</span>}
            {flags.map((k) => (
              <span class="flag yellow">{t(k)}</span>
            ))}
          </span>
        )}
      </button>
    </li>
  );
}
