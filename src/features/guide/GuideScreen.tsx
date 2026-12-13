import { useState } from 'preact/hooks';
import { BookOpen, Check, ChevronRight, ExternalLink, Lock, PlayCircle, ShieldAlert, Wifi } from 'lucide-preact';
import { fmtR, lang, t } from '../../i18n';
import { Banner, Button, Card } from '../../ui/components';
import { useImageUrl } from '../../ui/image';
import { allLessons, markets, settings, trades, visibleMarkets } from '../../state/store';
import { lessonMatches, pick, progress } from '../../core/lessons';
import { TIMEFRAMES } from '../../core/timeframes';
import type { Timeframe, Trade } from '../../core/types';
import { go } from '../../router';
import { openView } from '../journal/state';
import { guideFilter, guideView, openGuide } from './state';
import { LessonView } from './LessonView';
import { AnimatedLesson } from './AnimatedLesson';
import { GuideEditor, LessonForm } from './GuideEditor';

export function GuideScreen() {
  const v = guideView.value;
  if (v.kind === 'lesson') return <LessonView id={v.id} />;
  if (v.kind === 'anim') return <AnimatedLesson />;
  if (v.kind === 'editor') return <GuideEditor />;
  if (v.kind === 'edit') return <LessonForm id={v.id} />;
  return <GuideHome />;
}

function GuideHome() {
  const f = guideFilter.value;
  const s = settings.value!;
  const list = allLessons.value.filter((l) => lessonMatches(l, f.marketId, f.timeframe));
  const pr = progress(list, s.guideDone);
  const set = (p: Partial<typeof f>) => (guideFilter.value = { ...f, ...p });
  const examples = trades.value.filter((x) => x.guideExample && (!f.marketId || x.marketId === f.marketId) && (!f.timeframe || x.timeframe === f.timeframe));

  return (
    <>
      <Banner tone="yellow">{t('guide.disclaimer')}</Banner>

      <Card>
        <div class="row" style="justify-content:space-between;flex-wrap:nowrap">
          <span class="label">{t('guide.progress')}</span>
          <strong class="num">{t('guide.progressN', { d: pr.done, n: pr.total })}</strong>
        </div>
        <div class="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pr.pct} aria-label={t('guide.progress')}>
          <span style={`width:${pr.pct}%`} />
        </div>
        <div class="stack" style="margin-top:12px">
          <div class="hscroll" role="group" aria-label={t('common.market')}>
            <button class="chip" aria-pressed={f.marketId === null} onClick={() => set({ marketId: null })}>
              {t('stats.allMarkets')}
            </button>
            {markets.value.map((m) => (
              <button class="chip" aria-pressed={f.marketId === m.id} onClick={() => set({ marketId: m.id })}>
                {m.name}
              </button>
            ))}
          </div>
          <div class="hscroll" role="group" aria-label={t('common.timeframe')}>
            <button class="chip" aria-pressed={f.timeframe === null} onClick={() => set({ timeframe: null })}>
              {t('stats.allTf')}
            </button>
            {TIMEFRAMES.map((x) => (
              <button class="chip" aria-pressed={f.timeframe === x} onClick={() => set({ timeframe: x })}>
                {x}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <button class="anim-cta" onClick={() => openGuide({ kind: 'anim' })}>
        <PlayCircle size={32} aria-hidden="true" />
        <span class="grow">
          <strong>{t('guide.animTitle')}</strong>
          <span class="muted" style="display:block">{t('guide.animSub')}</span>
        </span>
        <ChevronRight size={20} aria-hidden="true" />
      </button>

      <h2 class="section-title">{t('guide.lessons')}</h2>
      {list.length === 0 ? (
        <p class="muted">{t('guide.noLessons')}</p>
      ) : (
        <ol class="lesson-list">
          {list.map((l, i) => {
            const done = s.guideDone.includes(l.id);
            return (
              <li>
                <button class="lesson-row" onClick={() => openGuide({ kind: 'lesson', id: l.id })}>
                  <span class={`lesson-num ${done ? 'done' : ''}`} aria-hidden="true">
                    {done ? <Check size={18} /> : i + 1}
                  </span>
                  <span class="grow" style="min-width:0">
                    <strong>{pick(l.title, lang.value)}</strong>
                    <span class="muted" style="display:block">
                      {done ? t('guide.done') : l.quiz ? t('guide.withQuiz') : t('guide.read')}
                      {!l.builtIn && ` · ${t('guide.mine')}`}
                    </span>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" style="color:var(--text-2);flex:none" />
                </button>
              </li>
            );
          })}
        </ol>
      )}

      <h2 class="section-title">{t('guide.examples')}</h2>
      {examples.length === 0 ? (
        <Card tight>
          <p class="muted">{t('guide.noExamples')}</p>
        </Card>
      ) : (
        <div class="stack">
          {examples.map((tr) => (
            <ExampleCard tr={tr} />
          ))}
        </div>
      )}

      <LiveChart />

      <Button variant="ghost" block onClick={() => openGuide({ kind: 'editor' })}>
        <Lock size={18} aria-hidden="true" />
        {t('guide.editor')}
      </Button>
    </>
  );
}

function ExampleCard({ tr }: { tr: Trade }) {
  const url = useImageUrl(tr.imageId);
  const r = tr.resultR;
  return (
    <Card tight>
      {url && <img class="example-img" src={url} alt={t('journal.photoAlt', { m: tr.marketName, tf: tr.timeframe })} />}
      <div class="row" style="justify-content:space-between;flex-wrap:nowrap;margin-top:8px">
        <div class="row" style="gap:8px;flex-wrap:nowrap">
          <span class={`dir-badge ${tr.direction === 'BUY' ? 'buy' : 'sell'}`}>{tr.direction}</span>
          <strong>{tr.marketName} · {tr.timeframe}</strong>
        </div>
        {tr.status === 'closed' && r !== null && <strong class={`num ${r > 0 ? 'pos' : r < 0 ? 'neg' : ''}`}>{fmtR(r)}</strong>}
      </div>
      {tr.note && <p style="margin-top:8px">{tr.note}</p>}
      {!tr.rulesRespected && (
        <p class="flag red" style="margin-top:8px">
          <ShieldAlert size={12} aria-hidden="true" /> {t('journal.rulesNotRespected')}
        </p>
      )}
      <Button
        variant="ghost"
        onClick={() => {
          openView({ kind: 'detail', id: tr.id });
          go('journal');
        }}
      >
        <BookOpen size={16} aria-hidden="true" />
        {t('guide.openInJournal')}
      </Button>
    </Card>
  );
}

const TV_INTERVAL: Record<Timeframe, string> = { '1m': '1', '3m': '3', '5m': '5', '15m': '15', '30m': '30', '1H': '60', '4H': '240', D: 'D', W: 'W' };

/**
 * Grafico gratuito di TradingView. È l'unica parte che usa internet e si carica
 * solo quando lo tocchi: a TradingView arriva soltanto il simbolo, nessun tuo dato.
 */
function LiveChart() {
  const list = visibleMarkets.value.filter((m) => m.tvSymbol);
  const s = settings.value!;
  const [marketId, setMarketId] = useState(list.find((m) => m.id === s.defaultMarketId)?.id ?? list[0]?.id ?? null);
  const [tf, setTf] = useState<Timeframe>(s.defaultTimeframe);
  const [show, setShow] = useState(false);
  const m = list.find((x) => x.id === marketId);
  if (!m) return null;
  const sym = encodeURIComponent(m.tvSymbol!);
  const src = `https://s.tradingview.com/widgetembed/?symbol=${sym}&interval=${TV_INTERVAL[tf]}&theme=dark&style=1&timezone=Europe%2FRome&locale=${lang.value}&hide_side_toolbar=1&allow_symbol_change=0&saveimage=0&toolbarbg=0B0F14`;
  const ext = `https://www.tradingview.com/chart/?symbol=${sym}`;
  return (
    <Card title={t('guide.live')}>
      <div class="stack">
        <div class="hscroll" role="group" aria-label={t('common.market')}>
          {list.map((x) => (
            <button class="chip" aria-pressed={x.id === marketId} onClick={() => setMarketId(x.id)}>
              {x.name}
            </button>
          ))}
        </div>
        <div class="hscroll" role="group" aria-label={t('common.timeframe')}>
          {TIMEFRAMES.map((x) => (
            <button class="chip" aria-pressed={x === tf} onClick={() => setTf(x)}>
              {x}
            </button>
          ))}
        </div>
        {show ? (
          navigator.onLine ? (
            <iframe class="tv-frame" src={src} title={t('guide.liveTitle', { m: m.name, tf })} loading="lazy" referrerpolicy="no-referrer" />
          ) : (
            <Banner tone="yellow">{t('guide.offline')}</Banner>
          )
        ) : (
          <Button block onClick={() => setShow(true)}>
            <Wifi size={18} aria-hidden="true" />
            {t('guide.loadLive')}
          </Button>
        )}
        <a class="btn ghost block" href={ext} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={18} aria-hidden="true" />
          {t('guide.openTv')}
        </a>
        <p class="muted">{t('guide.liveNote')}</p>
      </div>
    </Card>
  );
}
