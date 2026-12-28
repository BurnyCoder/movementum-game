/** The charts of the results page. Each draws finished numbers, shows more on hover or focus, and computes nothing new. */
import { signal } from '@preact/signals';
import type { ComponentChildren, TargetedFocusEvent, TargetedPointerEvent } from 'preact';

export interface Share { k: number; n: number; share: number; low: number; high: number }
export interface Point { x: number; tip: string[]; href?: string }

// ---------------------------------------------------------------- the note beside the pointer
const tip = signal<{ x: number; y: number; lines: string[] } | null>(null);
type Over = TargetedPointerEvent<SVGElement> | TargetedFocusEvent<SVGElement>;
function show(e: Over, lines: string[]): void {
  const box = e.currentTarget.getBoundingClientRect(), at = 'clientX' in e ? [e.clientX, e.clientY] : [box.right, box.bottom];
  tip.value = { x: Math.min(at[0]! + 14, innerWidth - 310), y: Math.min(at[1]! + 14, innerHeight - 40 - 20 * lines.length), lines };
}
const hide = (): void => { tip.value = null; };
const over = (lines: string[]) => ({ onPointerMove: (e: TargetedPointerEvent<SVGElement>) => show(e, lines), onPointerLeave: hide, onFocus: (e: TargetedFocusEvent<SVGElement>) => show(e, lines), onBlur: hide });
export function Tip() {
  const t = tip.value;
  return t && <div class="tip" role="status" style={{ left: `${t.x}px`, top: `${t.y}px` }}><b>{t.lines[0]}</b>{t.lines.slice(1).map((l) => <div key={l}>{l}</div>)}</div>;
}

/** Steps of 1, 2 or 5 times a power of ten, about five of them. */
function steps(low: number, high: number): number[] {
  const raw = (high - low) / 5, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw)!, out: number[] = [];
  for (let v = Math.ceil(low / step) * step; v <= high + step / 1e6; v += step) out.push(Math.round(v / step) * step);
  return out;
}
export const short = (v: number): string => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en') : String(Number(v.toPrecision(3)))).replace('-', '−');
const Figure = ({ title, children }: { title: string; children: ComponentChildren }) => <figure><figcaption>{title}</figcaption>{children}</figure>;
/** Labels wrap at a line break, because SVG text does not wrap by itself. */
const Label = ({ x, y, text }: { x: number; y: number; text: string }) => <text class="strong" text-anchor="end" x={x} y={y + 4 - 7 * (text.split('\n').length - 1)}>{text.split('\n').map((t, i) => <tspan key={t} x={x} dy={i ? 14 : 0}>{t}</tspan>)}</text>;

/** Shares with their 95% intervals. */
export function Shares({ title, rows, needed }: { title: string; rows: [string, Share][]; needed?: number }) {
  const W = 480, left = 172, right = 80, H = 34 * rows.length + 46, x = (v: number): number => left + (W - left - right) * v;
  return <Figure title={title}><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. ${rows.map(([l, s]) => `${l}: ${s.k} of ${s.n}`).join('; ')}`}>
    {[0, 0.25, 0.5, 0.75, 1].map((v) => <g key={v}><line class="grid" x1={x(v)} x2={x(v)} y1={16} y2={H - 22} /><text x={x(v)} y={H - 6} text-anchor="middle">{100 * v}%</text></g>)}
    {needed !== undefined && <><line class="mark" x1={x(needed)} x2={x(needed)} y1={16} y2={H - 22} /><text x={x(needed)} y={11} text-anchor="middle">needed: {100 * needed}%</text></>}
    {rows.map(([label, s], i) => { const y = 34 + 34 * i; return <g key={label} tabindex={0} {...over([label.replace('\n', ' '), `${s.k} of ${s.n} (${Math.round(100 * s.share)}%)`, `95% interval: ${Math.round(100 * s.low)} to ${Math.round(100 * s.high)}%`])}>
      <rect x={0} y={y - 17} width={W} height={34} fill="transparent" /><Label x={left - 12} y={y} text={label} />
      <line x1={x(s.low)} x2={x(s.high)} y1={y} y2={y} stroke="var(--series-1)" stroke-width={3} stroke-linecap="round" opacity={0.5} /><circle cx={x(s.share)} cy={y} r={6} fill="var(--series-1)" stroke="var(--card)" stroke-width={2} />
      <text class="strong" x={W - right + 10} y={y + 4}>{s.k} of {s.n}</text></g>; })}
  </svg></Figure>;
}

/** Rows of dots, one dot per trick or seed, with a line at the median. Values beyond the axis sit at its ends. */
export function Dots({ title, rows, low, high, marks = [], unit, colors, note }: { title: string; rows: [string, Point[]][]; low: number; high: number; marks?: number[]; unit: string; colors?: string[]; note?: string }) {
  const W = 480, left = 150, row = 52, H = row * rows.length + 40, held = (v: number): number => Math.min(high, Math.max(low, v)), x = (v: number): number => left + ((W - left - 14) * (held(v) - low)) / (high - low);
  const middle = (p: Point[]): number => { const s = p.map((q) => q.x).sort((a, b) => a - b), h = s.length / 2; return s.length % 2 ? s[Math.floor(h)]! : (s[h - 1]! + s[h]!) / 2; };
  return <Figure title={title}><svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={title}>
    {steps(low, high).map((v) => <g key={v}><line class="grid" x1={x(v)} x2={x(v)} y1={8} y2={H - 30} /><text x={x(v)} y={H - 14} text-anchor="middle">{short(v)}{unit === '%' ? '%' : ''}</text></g>)}
    {marks.map((m) => <line key={m} class="mark" x1={x(m)} x2={x(m)} y1={8} y2={H - 30} />)}
    {rows.map(([label, points], i) => { const y = 8 + row * (i + 0.5); return <g key={label}><Label x={left - 12} y={y} text={label} />
      {points.map((p, j) => { const dot = <circle cx={x(p.x)} cy={y + ((((j * 7919) % 97) / 96) - 0.5) * (row - 20)} r={4} fill={colors?.[i] ?? 'var(--series-1)'} fill-opacity={0.65} stroke="transparent" stroke-width={8} {...over(p.tip)} />; return p.href ? <a key={p.tip[0]} href={p.href} aria-label={p.tip.join(', ')}>{dot}</a> : <g key={j}>{dot}</g>; })}
      {points.length > 0 && <line x1={x(middle(points))} x2={x(middle(points))} y1={y - row / 2 + 5} y2={y + row / 2 - 5} stroke="var(--ink)" stroke-width={2} pointer-events="none" />}</g>; })}
  </svg>{note && <p class="fine dim">{note}</p>}</Figure>;
}

/** Lines over a common axis with a band for the middle half, and a crosshair that reads all lines at once. */
export function Curves({ title, series, across, up }: { title: string; series: { name: string; color: string; points: number[][] }[]; across: string; up: string }) {
  const W = 480, H = 280, left = 50, bottom = 40, xs = series[0]!.points.map((p) => p[0]!), end = xs.at(-1)!, top = Math.max(...series.flatMap((s) => s.points.map((p) => p[3]!))) * 1.05, at = signal<number | null>(null);
  const x = (v: number): number => left + ((W - left - 24) * v) / end, y = (v: number): number => 10 + (H - bottom - 10) * (1 - v / top), path = (s: number[][], k: number): string => s.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]!).toFixed(1)} ${y(p[k]!).toFixed(1)}`).join('');
  const Cross = () => at.value === null ? null : <line x1={x(xs[at.value]!)} x2={x(xs[at.value]!)} y1={10} y2={H - bottom} stroke="var(--ink-2)" />;
  const move = (e: TargetedPointerEvent<SVGElement>): void => {
    const box = e.currentTarget.getBoundingClientRect(), v = (((e.clientX - box.left) / box.width) * W - left) / (W - left - 24) * end, i = xs.reduce((best, q, k) => (Math.abs(q - v) < Math.abs(xs[best]! - v) ? k : best), 0);
    at.value = i; show(e, [`${short(xs[i]!)} ${across.toLowerCase()}`, ...series.map((s) => `${s.name}: ${short(s.points[i]![2]!)}`)]);
  };
  return <Figure title={title}><div class="legend">{series.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}</div>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. At the end: ${series.map((s) => `${s.name} ${short(s.points.at(-1)![2]!)}`).join(', ')}`} onPointerMove={move} onPointerLeave={() => { at.value = null; hide(); }}>
      {steps(0, top).map((v) => <g key={v}><line class="grid" x1={left} x2={W - 24} y1={y(v)} y2={y(v)} /><text x={left - 7} y={y(v) + 4} text-anchor="end">{short(v)}</text></g>)}
      {steps(0, end).map((v) => <text key={v} x={x(v)} y={H - bottom + 17} text-anchor="middle">{short(v)}</text>)}<text x={(W + left) / 2} y={H - 5} text-anchor="middle">{across}</text><text x={4} y={8}>{up}</text>
      {series.map((s) => <g key={s.name}><path d={`${path(s.points, 1)}${path([...s.points].reverse(), 3).replace('M', 'L')}Z`} fill={s.color} opacity={0.16} /><path d={path(s.points, 2)} fill="none" stroke={s.color} stroke-width={2} stroke-linejoin="round" /></g>)}<Cross />
    </svg></Figure>;
}

/** All pairs as a square of coloured cells: blue is above zero, orange below, grey is zero. */
export function Matrix({ title, names, groups, value, tips, top }: { title: string; names: string[]; groups: string[]; value: (a: number, b: number) => number | null; tips: (a: number, b: number) => string[]; top: number }) {
  const n = names.length, W = 640, left = 158, size = (W - left - 4) / n, mix = (v: number): string => `color-mix(in oklab, ${v < 0 ? '#e76624' : '#338ced'} ${Math.round(100 * Math.min(1, Math.abs(v) / top))}%, #3a4152)`;
  const starts = groups.flatMap((g, i) => (i === 0 || groups[i - 1] !== g ? [i] : []));
  return <Figure title={title}><svg viewBox={`0 0 ${W} ${size * n + 8}`} role="group" aria-label={title}>
    {names.map((_, a) => names.map((__, b) => { const v = b <= a ? value(a, b) : null; return v === null ? null : <rect key={b} x={left + b * size + 0.5} y={a * size + 0.5} width={size - 1} height={size - 1} rx={1.5} fill={mix(v)} {...over(tips(a, b))} />; }))}
    {starts.map((s, k) => { const e = starts[k + 1] ?? n; return <g key={s}><text class="strong" x={left - 10} y={((s + e) / 2) * size + 4} text-anchor="end">{groups[s]}</text>{s > 0 && <line class="grid" x1={left - 150} x2={left + s * size} y1={s * size} y2={s * size} />}<path d={`M${left + s * size} ${s * size}V${e * size}H${left + e * size}`} fill="none" stroke="var(--ink)" stroke-width={1} /></g>; })}
  </svg><div class="legend"><span><i style={{ background: '#338ced', height: '10px' }} />faster together than if the gains multiplied</span><span><i style={{ background: '#e76624', height: '10px' }} />slower</span><span class="dim">framed triangles: pairs with the same cause; full colour: {Math.round(Math.exp(top))} times or more</span></div></Figure>;
}

export function Table({ label, head, rows }: { label: string; head: string[]; rows: (string | number | null)[][] }) {
  return <details><summary>{label}</summary><div class="scroll"><table><thead><tr>{head.map((h, i) => <th key={h} class={typeof rows[0]?.[i] === 'number' ? 'n' : ''}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} class={typeof c === 'number' ? 'n' : ''}>{typeof c === 'number' ? short(c) : c}</td>)}</tr>)}</tbody></table></div></details>;
}
