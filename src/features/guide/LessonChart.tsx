import type { ChartLayer, Direction } from '../../core/types';
import { t } from '../../i18n';

/**
 * Grafico didattico disegnato (non dati reali): discesa, minimo evidente,
 * sweep sotto il minimo, etichetta NSP, poi salita fino a 3R.
 * Per il SELL il disegno viene specchiato.
 */
interface Candle {
  o: number;
  h: number;
  l: number;
  c: number;
}

const CLOSES = [70, 66, 67, 61, 58, 55, 50, 44, 33, 38, 42, 40, 45, 43, 39, 35, 33, 31, 37, 40, 38, 45, 50, 48, 56, 64, 62, 71, 79, 83];
const LOW_IDX = 8; // minimo evidente
const SWEEP_IDX = 17; // candela dello sweep
const SIGNAL_IDX = 18; // candela con l'etichetta
const LIQ = 30; // livello del minimo
const ENTRY = 37;
const STOP = 22;
const R = ENTRY - STOP;

function buildCandles(): Candle[] {
  let prev = 72;
  return CLOSES.map((c, i) => {
    const o = prev;
    prev = c;
    let l = Math.min(o, c) - 1.5;
    const h = Math.max(o, c) + 1.5;
    if (i === LOW_IDX) l = LIQ;
    if (i === SWEEP_IDX) l = 24;
    return { o, h, l, c };
  });
}
const CANDLES = buildCandles();

const W = 360;
const H = 220;
const PAD_L = 8;
const PAD_R = 58;
const PAD_T = 14;
const PAD_B = 14;
const MIN = 15;
const MAX = 90;

export const ANIM_STEPS: { key: 'sweep' | 'signal' | 'entry' | 'stop' | 'tp'; layers: ChartLayer[]; upto: number }[] = [
  { key: 'sweep', layers: ['liquidity', 'sweep'], upto: SWEEP_IDX },
  { key: 'signal', layers: ['liquidity', 'sweep', 'zone', 'signal'], upto: SIGNAL_IDX },
  { key: 'entry', layers: ['liquidity', 'sweep', 'zone', 'signal', 'entry'], upto: SIGNAL_IDX },
  { key: 'stop', layers: ['liquidity', 'sweep', 'zone', 'signal', 'entry', 'stop'], upto: SIGNAL_IDX },
  { key: 'tp', layers: ['sweep', 'signal', 'entry', 'stop', 'tp'], upto: CANDLES.length - 1 },
];

export function LessonChart(props: { direction: Direction; layers: ChartLayer[]; upto?: number; label: string }) {
  const { direction, layers } = props;
  const upto = props.upto ?? CANDLES.length - 1;
  const sell = direction === 'SELL';
  const has = (l: ChartLayer) => layers.includes(l);

  const n = CANDLES.length;
  const step = (W - PAD_L - PAD_R) / n;
  const cw = step * 0.62;
  const x = (i: number) => PAD_L + step * i + step / 2;
  // per il SELL il prezzo viene capovolto: stessi disegni, direzione opposta
  const y = (p: number) => {
    const v = sell ? MAX + MIN - p : p;
    return PAD_T + ((MAX - v) / (MAX - MIN)) * (H - PAD_T - PAD_B);
  };
  const right = W - PAD_R;
  const level = (p: number, color: string, text: string, dash = '', cls = '') => (
    <g class={`ann ${cls}`}>
      <line x1={x(SIGNAL_IDX) - step / 2} x2={right} y1={y(p)} y2={y(p)} stroke={color} stroke-width="1.5" stroke-dasharray={dash} />
      <rect x={right + 3} y={y(p) - 9} width={PAD_R - 6} height="18" rx="5" fill={color} />
      <text x={right + 3 + (PAD_R - 6) / 2} y={y(p) + 4.5} text-anchor="middle" font-size="12" font-weight="700" fill="#0B0F14">
        {text}
      </text>
    </g>
  );
  const bullC = sell ? '#FF2E7E' : '#00FFC8';
  const bearC = sell ? '#00FFC8' : '#FF2E7E';

  return (
    <svg class="lesson-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={props.label}>
      <rect x="0" y="0" width={W} height={H} rx="14" fill="#0B0F14" />

      {has('zone') && (
        <g class="ann">
          <rect x={x(14) - step / 2} y={Math.min(y(34), y(24))} width={right - x(14) + step / 2} height={Math.abs(y(24) - y(34))} fill="rgba(212,175,55,0.14)" stroke="rgba(212,175,55,0.5)" stroke-dasharray="4 3" />
          <text x={x(14)} y={sell ? y(34) - 6 : y(24) + 14} font-size="12" font-weight="600" fill="#D4AF37">
            {t('guide.chart.zone')}
          </text>
        </g>
      )}

      {has('trend') && (
        <g class="ann">
          <path
            d={`M ${x(2)} ${y(sell ? 80 : 20)} Q ${x(14)} ${y(sell ? 55 : 45)} ${x(27)} ${y(sell ? 22 : 78)}`}
            fill="none"
            stroke="rgba(212,175,55,0.55)"
            stroke-width="3"
            stroke-dasharray="2 6"
            stroke-linecap="round"
          />
          <rect x={PAD_L + 4} y={PAD_T} width="92" height="22" rx="11" fill="rgba(212,175,55,0.18)" stroke="#D4AF37" />
          <text x={PAD_L + 50} y={PAD_T + 15} text-anchor="middle" font-size="12" font-weight="700" fill="#D4AF37">
            {t(sell ? 'guide.chart.trendDown' : 'guide.chart.trendUp')}
          </text>
        </g>
      )}

      {has('liquidity') && (
        <g class="ann">
          <line x1={x(LOW_IDX) - step / 2} x2={x(SIGNAL_IDX) + step} y1={y(LIQ)} y2={y(LIQ)} stroke="#D4AF37" stroke-width="1.5" stroke-dasharray="5 4" />
          <text x={x(LOW_IDX + 1)} y={sell ? y(LIQ) - 6 : y(LIQ) + 14} font-size="12" font-weight="600" fill="#D4AF37">
            {t('guide.chart.liquidity')}
          </text>
        </g>
      )}

      {CANDLES.map((k, i) => {
        if (i > upto) return null;
        const up = k.c >= k.o;
        const col = up ? bullC : bearC;
        const top = y(Math.max(k.o, k.c));
        const bot = y(Math.min(k.o, k.c));
        const yt = Math.min(top, bot);
        return (
          <g key={i}>
            <line x1={x(i)} x2={x(i)} y1={y(k.h)} y2={y(k.l)} stroke={col} stroke-width="1.3" />
            <rect x={x(i) - cw / 2} y={yt} width={cw} height={Math.max(1.5, Math.abs(bot - top))} rx="1" fill={col} />
          </g>
        );
      })}

      {has('sweep') && (
        <g class="ann">
          <circle cx={x(SWEEP_IDX)} cy={y(25)} r="10" fill="none" stroke="#FF465A" stroke-width="2" />
          <text x={x(SWEEP_IDX) - 14} y={sell ? y(25) - 16 : y(25) + 24} text-anchor="end" font-size="12" font-weight="700" fill="#FF465A">
            {t('guide.chart.sweep')}
          </text>
        </g>
      )}

      {has('signal') && (() => {
        // etichetta subito oltre la candela del segnale, spostata a destra per non coprire lo sweep
        const k = CANDLES[SIGNAL_IDX];
        const ly = sell ? y(k.l) - 4 - 18 : y(k.l) + 4;
        const lx = x(SIGNAL_IDX) + 4;
        return (
          <g class="ann">
            <rect x={lx} y={ly} width="36" height="18" rx="5" fill={sell ? '#FF2E7E' : '#00FFC8'} />
            <text x={lx + 18} y={ly + 13} text-anchor="middle" font-size="11" font-weight="800" fill="#0B0F14">
              {sell ? 'SELL' : 'BUY'}
            </text>
          </g>
        );
      })()}

      {has('tp') && [3, 2, 1].map((k) => level(ENTRY + R * k, '#00FFC8', `${k}R`, '6 4'))}
      {has('entry') && level(ENTRY, '#EBEEF5', t('guide.chart.entry'))}
      {has('stop') && level(STOP, '#FF465A', t('guide.chart.stop'))}
    </svg>
  );
}
