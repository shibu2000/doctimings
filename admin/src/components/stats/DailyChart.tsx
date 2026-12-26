import { useMemo, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { formatCount, plural, type Metric } from '../../lib/stats';
import { formatDate, formatDayMonth } from '../../lib/time';
import type { DailyStat } from '../../lib/types';
import { useElementWidth } from '../../lib/useElementWidth';

interface Props {
  daily: DailyStat[];
  metric: Metric;
  label: string;
  unit: string;
  height?: number;
}

const PAD = { top: 12, right: 8, bottom: 26, left: 40 };

const niceScale = (max: number) => {
  if (max <= 0) return { top: 4, ticks: [0, 2, 4] };
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map(m => m * power).find(s => s >= rough) ?? power * 10;
  const safeStep = Math.max(1, step);
  const top = Math.ceil(max / safeStep) * safeStep;
  const ticks = Array.from({ length: Math.round(top / safeStep) + 1 }, (_, i) => i * safeStep);
  return { top, ticks };
};

const barPath = (x: number, y: number, width: number, height: number) => {
  const r = Math.min(4, width / 2, height);
  return `M${x},${y + height}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${y + height}Z`;
};

export const DailyChart = ({ daily, metric, label, unit, height = 240 }: Props) => {
  const [containerRef, width] = useElementWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const [keyboard, setKeyboard] = useState(false);

  const values = useMemo(() => daily.map(d => d[metric]), [daily, metric]);
  const { top, ticks } = niceScale(Math.max(0, ...values));
  const plotWidth = Math.max(0, width - PAD.left - PAD.right);
  const plotHeight = height - PAD.top - PAD.bottom;
  const band = daily.length ? plotWidth / daily.length : 0;
  const barWidth = Math.max(1, Math.min(28, band - 2));
  const labelEvery = Math.max(1, Math.ceil(64 / Math.max(band, 1)));
  const y = (value: number) => PAD.top + plotHeight - (value / top) * plotHeight;
  const describe = (i: number) => `${formatDate(daily[i].date)}: ${plural(values[i], unit)}`;

  const onMove = (event: MouseEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const index = Math.floor((event.clientX - rect.left) / band);
    setKeyboard(false);
    setActive(Math.min(daily.length - 1, Math.max(0, index)));
  };

  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    const last = daily.length - 1;
    const current = active ?? last;
    const next =
      event.key === 'ArrowLeft' ? Math.max(0, current - 1)
      : event.key === 'ArrowRight' ? Math.min(last, current + 1)
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : null;
    if (next === null) return;
    event.preventDefault();
    setKeyboard(true);
    setActive(next);
  };

  const activeX = active === null ? 0 : PAD.left + band * active + band / 2;

  return (
    <div ref={containerRef} className="relative w-full" style={{ height }}>
      {width > 0 && daily.length > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`${label} per day, ${formatDayMonth(daily[0].date)} to ${formatDayMonth(daily[daily.length - 1].date)}. Use left and right arrow keys to read each day.`}
          tabIndex={0}
          onKeyDown={onKey}
          onFocus={() => {
            setKeyboard(true);
            setActive(current => current ?? daily.length - 1);
          }}
          onBlur={() => setActive(null)}
          className="block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {ticks.map(tick => (
            <g key={tick}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--color-border)" strokeDasharray={tick === 0 ? undefined : '3 3'} />
              <text x={PAD.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-subtle text-[11px] tabular-nums">
                {formatCount(tick)}
              </text>
            </g>
          ))}
          {daily.map((d, i) => {
            const value = values[i];
            const x = PAD.left + band * i + (band - barWidth) / 2;
            const barHeight = PAD.top + plotHeight - y(value);
            return (
              <g key={d.date}>
                {value > 0 && (
                  <path
                    d={barPath(x, y(value), barWidth, barHeight)}
                    fill={active === i ? 'var(--color-primary-dark)' : 'var(--color-primary)'}
                    opacity={active === null || active === i ? 1 : 0.55}
                  />
                )}
                {(i % labelEvery === 0 || i === daily.length - 1) && (i === daily.length - 1 || daily.length - 1 - i >= labelEvery / 2) && (
                  <text x={PAD.left + band * i + band / 2} y={height - 8} textAnchor="middle" className="fill-subtle text-[11px]">
                    {formatDayMonth(d.date)}
                  </text>
                )}
              </g>
            );
          })}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={plotWidth}
            height={plotHeight}
            fill="transparent"
            onMouseMove={onMove}
            onMouseLeave={() => setActive(null)}
          />
        </svg>
      )}
      {active !== null && daily[active] && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white shadow-lg whitespace-nowrap"
          style={{ left: Math.min(Math.max(activeX, 70), Math.max(70, width - 70)), top: Math.max(0, y(values[active]) - 46) }}
        >
          <p className="font-medium">{formatDate(daily[active].date)}</p>
          <p className="tabular-nums text-white/80">{plural(values[active], unit)}</p>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {keyboard && active !== null && daily[active] ? describe(active) : ''}
      </p>
    </div>
  );
};

export const DailyTable = ({ daily, caption }: { daily: DailyStat[]; caption: string }) => (
  <table className="sr-only">
    <caption>{caption}</caption>
    <thead>
      <tr>
        <th scope="col">Date</th>
        <th scope="col">Views</th>
        <th scope="col">Calls</th>
        <th scope="col">Directions</th>
        <th scope="col">Shares</th>
      </tr>
    </thead>
    <tbody>
      {daily.map(d => (
        <tr key={d.date}>
          <th scope="row">{formatDate(d.date)}</th>
          <td>{d.views}</td>
          <td>{d.calls}</td>
          <td>{d.directions}</td>
          <td>{d.shares}</td>
        </tr>
      ))}
    </tbody>
  </table>
);
