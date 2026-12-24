/** Family view: one form, every trick that uses it, and where each of them sits on each slider. */
import { useState } from 'preact/hooks';
import { FORMS } from '../forms/vocabulary';
import { asPlain, show } from '../rows/sliders';
import { kindOf } from '../rows/pairs';
import type { Block, RuleData } from '../rows/schema';
import { familyOf, openCard, panel, reg } from './store';
import { Side } from './Panels';

interface Row { b: Block; r: RuleData; x: number | null; text: string }
export function FamilyPanel() {
  const f = familyOf.value, [slider, setSlider] = useState<string | null>(null);
  if (!f) return null;
  const all = reg.data.blocks.flatMap((b) => b.rules.filter((r) => r.form === f.form && String(r.tag ?? r.form) === f.tag).map((r) => ({ b, r })));
  const count = (k: string): number => all.filter(({ r }) => r[k] !== undefined).length;
  /** Sliders that tell the tricks apart come first. */
  const spread = (k: string): number => new Set(all.map(({ r }) => JSON.stringify(r[k] ?? null))).size;
  const names = [...new Set(all.flatMap(({ r }) => Object.keys(r)))].filter((k) => k in FORMS[f.form].sliders && k !== 'parts' && k !== 'name' && count(k) > 1).sort((a, b) => spread(b) - spread(a) || count(b) - count(a)), now = slider && names.includes(slider) ? slider : names[0];
  const rows: Row[] = now ? all.filter(({ r }) => r[now] !== undefined).map(({ b, r }) => { const p = asPlain(r[now], b.units); return { b, r, x: p ? p.x * p.size : null, text: p ? `${show(p.x)}${p.unit ? ` ${p.unit}` : ''}` : typeof r[now] === 'string' ? (r[now] as string) : JSON.stringify(r[now]) }; }) : [];
  rows.sort((a, b) => (a.x ?? Infinity) - (b.x ?? Infinity) || a.text.localeCompare(b.text));
  const most = Math.max(1e-9, ...rows.map((r) => Math.abs(r.x ?? 0))), title = (k: string): string => k.replace(/([A-Z])/g, ' $1').toLowerCase();
  return (
    <Side title={`${FORMS[f.form].title}: ${f.tag}`}>
      <p class="fine dim">{FORMS[f.form].plain} The same rule in {new Set(all.map(({ b }) => b.game)).size} games. Bars start at zero and share one scale.</p>
      <div class="chips">{names.map((k) => <button key={k} class={`small ${k === now ? 'on' : ''}`} onClick={() => setSlider(k)}>{title(k)}</button>)}</div>
      {now && <p class="fine">{FORMS[f.form].sliders[now]!.help}</p>}
      <div class="family">{rows.map((r, i) => (
        <button key={`${r.b.id}${i}`} class="quiet" onClick={() => (openCard.value = r.b.id)} title={r.b.plain}>
          <span class="row fine"><span class="grow">{r.b.name} <span class="dim">{r.b.game}</span></span>{r.x !== null && <span>{r.text}</span>}</span>
          {r.x === null && <span class="formula">{r.text}</span>}
          {r.x !== null && kindOf(f.form, now!) === 'number' && <i style={{ width: `${(100 * Math.abs(r.x)) / most}%` }} class={r.x < 0 ? 'neg' : ''} />}
        </button>))}</div>
      <button onClick={() => (panel.value = 'stack')}>Back to your stack</button>
    </Side>
  );
}
