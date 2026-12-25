/** A small line chart with a crosshair: one series, one axis. */
import { useRef, useState } from 'preact/hooks';

interface Props { values: number[]; step: number; unit: string; title: string; height?: number }
const nice = (x: number): number => { const p = 10 ** Math.floor(Math.log10(Math.max(x, 1e-9))), m = x / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };

export function LineChart({ values, step, unit, title, height = 120 }: Props) {
  const [at, setAt] = useState<number | null>(null), svg = useRef<SVGSVGElement>(null);
  const W = 380, left = 40, bottom = 18, top = nice(Math.max(10, ...values)), n = Math.max(2, values.length);
  const x = (i: number): number => left + ((W - left - 6) * i) / (n - 1), y = (v: number): number => 6 + (height - bottom - 6) * (1 - v / top);
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const move = (e: MouseEvent): void => { const r = svg.current!.getBoundingClientRect(), i = Math.round((((e.clientX - r.left) / r.width) * W - left) / ((W - left - 6) / (n - 1))); setAt(i >= 0 && i < values.length ? i : null); };
  const seen = at === null ? null : values[at];
  return (
    <figure class="chart" style={{ margin: 0 }}>
      <figcaption class="row fine"><b class="grow">{title}</b><span class="dim">{seen !== null && seen !== undefined ? `${Math.round(seen)} ${unit}, ${((values.length - 1 - at!) * step).toFixed(1)} s ago` : unit}</span></figcaption>
      <svg ref={svg} viewBox={`0 0 ${W} ${height}`} role="img" aria-label={`${title}: now ${Math.round(values[values.length - 1] ?? 0)} ${unit}, highest ${Math.round(Math.max(0, ...values))} ${unit}`} onMouseMove={move} onMouseLeave={() => setAt(null)}>
        {[0, 0.5, 1].map((f) => <g key={f}><line x1={left} x2={W - 6} y1={y(top * f)} y2={y(top * f)} stroke="rgba(255,255,255,.14)" /><text x={left - 6} y={y(top * f) + 4} text-anchor="end">{Math.round(top * f).toLocaleString('en')}</text></g>)}
        <text x={left} y={height - 3}>{((n - 1) * step).toFixed(0)} s ago</text><text x={W - 6} y={height - 3} text-anchor="end">now</text>
        <path d={line} fill="none" stroke="var(--series-1)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
        {at !== null && seen !== undefined && seen !== null && <><line x1={x(at)} x2={x(at)} y1={6} y2={height - bottom} stroke="var(--ink-2)" /><circle cx={x(at)} cy={y(seen)} r={4.5} fill="var(--series-1)" stroke="#131a2a" stroke-width="2" /></>}
      </svg>
    </figure>
  );
}
