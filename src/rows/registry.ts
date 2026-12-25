/** All rows, bodies and levels, looked up by id. The loaders differ (browser bundle or Node files); this part is shared. */
import type { Block, BodyData, ControlsData, LevelData, PieceData } from './schema';
import type { Stack, StackBlock } from './compile';
import { morph } from './morph';

export interface PieceKind extends Partial<PieceData> { id: string; name: string; plain: string }
export interface Data { blocks: Block[]; bodies: BodyData[]; levels: LevelData[]; kinds: PieceKind[] }

/** A block switched on by the player: which one, how strong, which sliders were changed, and how far it is morphed into another block. */
export interface Chosen { id: string; strength: number; edits?: Record<string, unknown>; own?: Block; morph?: { to: string; t: number } }

export class Registry {
  private byId = new Map<string, Block>();
  kinds = new Map<string, PieceKind>();
  constructor(public data: Data) {
    for (const b of data.blocks) { if (this.byId.has(b.id)) throw new Error(`Two blocks are called "${b.id}"`); this.byId.set(b.id, b); }
    for (const k of data.kinds) this.kinds.set(k.id, k);
  }
  has(id: string): boolean { return this.byId.has(id); }
  block(id: string): Block { const b = this.byId.get(id); if (!b) throw new Error(`No block "${id}"`); return b; }
  body(id: string): BodyData { return this.data.bodies.find((b) => b.id === id) ?? this.data.bodies[0]!; }
  level(id: string): LevelData | undefined { return this.data.levels.find((l) => l.id === id); }

  /** Home-made blocks join the catalogue under their own id. */
  add(b: Block): void { this.remove(b.id); this.byId.set(b.id, b); this.data.blocks.push(b); }
  remove(id: string): void { this.byId.delete(id); this.data.blocks = this.data.blocks.filter((b) => b.id !== id); }

  /** The rows of a chosen block with the player's slider changes and morph applied. */
  resolve(c: Chosen): Block {
    const b = this.edited(c);
    return c.morph && c.morph.t > 0 && this.has(c.morph.to) ? morph(b, this.block(c.morph.to), c.morph.t) : b;
  }
  /** Changes are keyed "rule.slider" or "controls.slider" and so on. The value null takes a slider back to neutral, as in the controls of the demos. */
  edited(c: Chosen): Block {
    const b = structuredClone(c.own ?? this.block(c.id));
    for (const [path, v] of Object.entries(c.edits ?? {})) {
      const [head, ...rest] = path.split('.');
      let at: Record<string, unknown> = /^\d+$/.test(head!) ? (b.rules[Number(head)] as Record<string, unknown>) : ((b as unknown as Record<string, Record<string, unknown>>)[head!] ??= {});
      for (const k of rest.slice(0, -1)) at = (at[k] ??= {}) as Record<string, unknown>;
      const last = rest[rest.length - 1]!;
      if (at !== undefined) { if (v === null) delete at[last]; else at[last] = v; }
    }
    return b;
  }
  /** Everything the simulation needs, without a single name. */
  stack(chosen: Chosen[], body = 'person', controls: ControlsData = {}): Stack {
    const blocks = chosen.filter((c) => c.strength > 0).map((c): StackBlock => {
      const b = this.resolve(c);
      return { strength: c.strength, units: b.units, rules: b.rules, controls: b.controls, body: b.body, things: b.things, rate: b.rate, replaces: b.replaces };
    });
    return { body: this.body(body), controls, blocks };
  }
  /** Fill in world pieces that refer to a named kind: { kind: "booster", at: [...] }. */
  expand(level: LevelData): LevelData {
    return { ...level, pieces: level.pieces.map((p) => {
      if (!p.kind) return p;
      const k = this.kinds.get(p.kind);
      if (!k) throw new Error(`No world piece "${p.kind}"`);
      return { ...k, ...p, tags: [...(k.tags ?? []), ...(p.tags ?? [])] };
    }) };
  }
}
