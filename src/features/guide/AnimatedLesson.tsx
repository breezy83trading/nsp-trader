import { useState } from 'preact/hooks';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-preact';
import { t } from '../../i18n';
import { Button, Card, Segmented } from '../../ui/components';
import { tap } from '../../ui/haptics';
import type { Direction } from '../../core/types';
import { ANIM_STEPS, LessonChart } from './LessonChart';
import { chartDir, openGuide } from './state';

/** Lezione animata: sweep → segnale → entrata → stop → target, un passo alla volta. */
export function AnimatedLesson() {
  const [i, setI] = useState(0);
  const st = ANIM_STEPS[i];
  const dir = chartDir.value;
  const last = i === ANIM_STEPS.length - 1;
  const move = (d: number) => {
    tap();
    setI(Math.min(ANIM_STEPS.length - 1, Math.max(0, i + d)));
  };
  return (
    <>
      <div class="row" style="flex-wrap:nowrap">
        <button class="icon-btn" aria-label={t('action.back')} onClick={() => openGuide({ kind: 'home' })}>
          <ArrowLeft size={20} />
        </button>
        <h2 style="font-size:20px;font-weight:700">{t('guide.animTitle')}</h2>
      </div>

      <Card tight>
        <LessonChart key={`${dir}-${i}`} direction={dir} layers={st.layers} upto={st.upto} label={t(`guide.step.${st.key}`)} />
        <ol class="steps" aria-label={t('guide.stepsAria')}>
          {ANIM_STEPS.map((s, k) => (
            <li class={k === i ? 'on' : k < i ? 'past' : ''}>
              <button onClick={() => setI(k)} aria-current={k === i ? 'step' : undefined} aria-label={t(`guide.stepName.${s.key}`)}>
                {k + 1}
              </button>
            </li>
          ))}
        </ol>
      </Card>

      <Card glow="gold">
        <p class="label">{t('guide.stepN', { i: i + 1, n: ANIM_STEPS.length })}</p>
        <p class="step-title" aria-live="polite">
          {t(`guide.stepName.${st.key}`)}
        </p>
        <p class="lesson-body">{t(`guide.step.${st.key}${dir === 'SELL' ? 'Sell' : ''}`)}</p>
      </Card>

      <div class="grid2">
        <Button block onClick={() => move(-1)} disabled={i === 0}>
          <ArrowLeft size={20} aria-hidden="true" />
          {t('guide.prev')}
        </Button>
        {last ? (
          <Button variant="primary" block onClick={() => setI(0)}>
            <RotateCcw size={20} aria-hidden="true" />
            {t('guide.again')}
          </Button>
        ) : (
          <Button variant="primary" block onClick={() => move(1)}>
            {t('guide.next')}
            <ArrowRight size={20} aria-hidden="true" />
          </Button>
        )}
      </div>
      <Segmented<Direction>
        label={t('common.direction')}
        value={dir}
        tone={dir === 'BUY' ? 'buy' : 'sell'}
        options={[
          { value: 'BUY', label: t('guide.exampleBuy') },
          { value: 'SELL', label: t('guide.exampleSell') },
        ]}
        onChange={(d) => {
          chartDir.value = d;
          setI(0);
        }}
      />
      <p class="muted" style="text-align:center">{t('guide.disclaimer')}</p>
    </>
  );
}
