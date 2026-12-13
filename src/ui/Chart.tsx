import { useEffect, useRef } from 'preact/hooks';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { fmtEur, locale } from '../i18n';

const C = {
  grid: 'rgba(38,46,60,0.9)',
  axis: '#828A9B',
  green: '#00FFC8',
  red: '#FF465A',
  gold: '#D4AF37',
};

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Etichetta corta del giorno: "14 dic". */
function dayLabel(ts: number) {
  return new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'short', timeZone: 'Europe/Rome' }).format(new Date(ts * 1000));
}

/** Euro compatto per l'asse: "1.020 €". */
const axisEur = (v: number) => fmtEur(v).replace(/,00(?=\s|$)/, '');

function useUplot(build: (width: number) => uPlot.Options, data: uPlot.AlignedData, deps: unknown[]) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!;
    const w = Math.max(200, el.clientWidth);
    const u = new uPlot(build(w), data, el);
    const ro = new ResizeObserver(() => u.setSize({ width: Math.max(200, el.clientWidth), height: u.height }));
    ro.observe(el);
    return () => {
      ro.disconnect();
      u.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return box;
}

const axes = (yFmt: (v: number) => string): uPlot.Axis[] => [
  {
    stroke: C.axis,
    grid: { show: false },
    ticks: { stroke: C.grid },
    font: '13px Inter Variable, Inter, system-ui',
    values: (_u, vals) => vals.map((v) => dayLabel(v)),
    space: 70,
  },
  {
    stroke: C.axis,
    grid: { stroke: C.grid, width: 1 },
    ticks: { show: false },
    font: '13px Inter Variable, Inter, system-ui',
    values: (_u, vals) => vals.map(yFmt),
    size: 72,
    space: 36,
  },
];

/** Curva del conto: una linea dorata con area sfumata. */
export function EquityChart({ points, label }: { points: { at: string; value: number }[]; label: string }) {
  const xs = points.map((p) => Date.parse(p.at) / 1000);
  const ys = points.map((p) => p.value);
  const key = JSON.stringify(points) + locale.value;
  const box = useUplot(
    (width) => ({
      width,
      height: 200,
      legend: { show: false },
      cursor: { show: false },
      scales: { x: { time: true } },
      axes: axes(axisEur),
      series: [
        {},
        {
          stroke: C.gold,
          width: 2.5,
          points: { show: points.length < 30, size: 6, fill: C.gold, stroke: C.gold },
          fill: (u: uPlot) => {
            const g = u.ctx.createLinearGradient(0, u.bbox.top, 0, u.bbox.top + u.bbox.height);
            g.addColorStop(0, 'rgba(212,175,55,0.30)');
            g.addColorStop(1, 'rgba(212,175,55,0)');
            return g;
          },
        },
      ],
    }),
    [xs, ys],
    [key],
  );
  return <div ref={box} class={`chart ${reduced() ? '' : 'chart-in'}`} role="img" aria-label={label} />;
}

/** Risultato per giorno: barre verdi o rosse. */
export function DailyChart({ days, label }: { days: { day: string; eur: number }[]; label: string }) {
  // mezzogiorno UTC del giorno, così l'etichetta resta sul giorno giusto
  const xs = days.map((d) => Date.parse(d.day + 'T12:00:00Z') / 1000);
  const ys = days.map((d) => d.eur);
  const key = JSON.stringify(days) + locale.value;
  const bars = uPlot.paths.bars!({ size: [0.6, 40], radius: 0.25 });
  const box = useUplot(
    (width) => ({
      width,
      height: 180,
      legend: { show: false },
      cursor: { show: false },
      scales: {
        x: {
          time: true,
          range: (_u, min, max) => (min === max ? [min - 86400, max + 86400] : [min - 43200, max + 43200]),
        },
        y: {
          range: (_u, min, max) => {
            const m = Math.max(Math.abs(min), Math.abs(max), 1) * 1.15;
            return [Math.min(0, min * 1.15, -m * 0.1), Math.max(0, max * 1.15, m * 0.1)];
          },
        },
      },
      axes: axes(axisEur),
      series: [
        {},
        { paths: bars, points: { show: false }, fill: C.green, stroke: C.green, width: 0 },
        { paths: bars, points: { show: false }, fill: C.red, stroke: C.red, width: 0 },
      ],
      hooks: {
        // linea dello zero
        draw: [
          (u: uPlot) => {
            const ctx = u.ctx;
            const y0 = Math.round(u.valToPos(0, 'y', true)) + 0.5;
            ctx.save();
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(u.bbox.left, y0);
            ctx.lineTo(u.bbox.left + u.bbox.width, y0);
            ctx.stroke();
            ctx.restore();
          },
        ],
      },
    }),
    [xs, ys.map((v) => (v >= 0 ? v : null)), ys.map((v) => (v < 0 ? v : null))],
    [key],
  );
  return <div ref={box} class={`chart ${reduced() ? '' : 'chart-in'}`} role="img" aria-label={label} />;
}
