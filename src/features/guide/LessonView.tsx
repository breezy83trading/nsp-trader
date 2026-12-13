import { useState } from 'preact/hooks';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-preact';
import { lang, t } from '../../i18n';
import { Banner, Button, Card, Segmented } from '../../ui/components';
import { success, tap } from '../../ui/haptics';
import { useImageUrl } from '../../ui/image';
import { allLessons, settings, updateSettings } from '../../state/store';
import { lessonMatches, markDone, pick } from '../../core/lessons';
import type { Direction } from '../../core/types';
import { LessonChart } from './LessonChart';
import { chartDir, guideFilter, openGuide } from './state';

export function LessonView({ id }: { id: string }) {
  const f = guideFilter.value;
  const list = allLessons.value.filter((l) => lessonMatches(l, f.marketId, f.timeframe));
  const idx = list.findIndex((l) => l.id === id);
  const l = list[idx] ?? allLessons.value.find((x) => x.id === id);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const img = useImageUrl(l?.imageId ?? null);
  if (!l) {
    openGuide({ kind: 'home' });
    return null;
  }
  const L = lang.value;
  const done = settings.value!.guideDone.includes(l.id);
  const next = idx >= 0 ? list[idx + 1] : undefined;
  const right = l.quiz && answer !== null ? answer === l.quiz.answer : null;

  const reply = (a: boolean) => {
    setAnswer(a);
    if (a === l.quiz!.answer) {
      success();
      void updateSettings({ guideDone: markDone(settings.value!.guideDone, l.id) });
    } else tap(20);
  };

  return (
    <>
      <div class="row" style="flex-wrap:nowrap">
        <button class="icon-btn" aria-label={t('action.back')} onClick={() => openGuide({ kind: 'home' })}>
          <ArrowLeft size={20} />
        </button>
        <span class="muted">{idx >= 0 ? t('guide.lessonN', { i: idx + 1, n: list.length }) : ''}</span>
      </div>

      <h2 style="font-size:24px;font-weight:800;line-height:1.2">{pick(l.title, L)}</h2>

      {l.chart && (
        <Card tight>
          <LessonChart direction={chartDir.value} layers={l.chart.layers} label={t('guide.chartAria', { t: pick(l.title, L) })} />
          <div style="margin-top:10px">
            <Segmented<Direction>
              label={t('common.direction')}
              value={chartDir.value}
              tone={chartDir.value === 'BUY' ? 'buy' : 'sell'}
              options={[
                { value: 'BUY', label: t('guide.exampleBuy') },
                { value: 'SELL', label: t('guide.exampleSell') },
              ]}
              onChange={(d) => (chartDir.value = d)}
            />
          </div>
        </Card>
      )}
      {img && <img class="example-img" src={img} alt={pick(l.title, L)} />}

      <Card>
        {pick(l.body, L)
          .split(/\n{2,}/)
          .map((p) => (
            <p class="lesson-body">{p}</p>
          ))}
      </Card>

      {l.quiz && (
        <Card title={t('guide.quiz')} glow={right ? 'green' : undefined}>
          <p style="font-size:18px;font-weight:600">{pick(l.quiz.q, L)}</p>
          <div class="grid2" style="margin-top:12px">
            <Button variant={answer === false ? (right ? 'primary' : 'danger') : 'secondary'} block onClick={() => reply(false)} aria-pressed={answer === false}>
              <X size={20} aria-hidden="true" />
              {t('common.no')}
            </Button>
            <Button variant={answer === true ? (right ? 'primary' : 'danger') : 'secondary'} block onClick={() => reply(true)} aria-pressed={answer === true}>
              <Check size={20} aria-hidden="true" />
              {t('common.yes')}
            </Button>
          </div>
          {right !== null && (
            <div style="margin-top:12px" aria-live="polite">
              <Banner tone={right ? 'green' : 'red'}>
                <strong>{t(right ? 'guide.right' : 'guide.wrong')}</strong> {pick(l.quiz.explain, L)}
              </Banner>
            </div>
          )}
        </Card>
      )}
      {!l.quiz && !done && (
        <Button
          block
          onClick={() => {
            success();
            void updateSettings({ guideDone: markDone(settings.value!.guideDone, l.id) });
          }}
        >
          <Check size={18} aria-hidden="true" />
          {t('guide.markRead')}
        </Button>
      )}

      {next ? (
        <Button variant={right || done ? 'primary' : 'secondary'} size="lg" block onClick={() => { setAnswer(null); openGuide({ kind: 'lesson', id: next.id }); }}>
          {t('guide.nextLesson')}
          <ArrowRight size={20} aria-hidden="true" />
        </Button>
      ) : (
        <Button variant="secondary" size="lg" block onClick={() => openGuide({ kind: 'home' })}>
          {t('guide.backToList')}
        </Button>
      )}
      <p class="muted" style="text-align:center">{t('guide.disclaimer')}</p>
    </>
  );
}
