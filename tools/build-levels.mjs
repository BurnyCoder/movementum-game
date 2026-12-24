/** Writes data/levels/*.json from the level scripts. Run: node tools/build-levels.mjs */
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
const dir = new URL('./levels/', import.meta.url), out = new URL('../data/levels/', import.meta.url);
mkdirSync(out, { recursive: true });
for (const f of readdirSync(dir).filter((x) => x.endsWith('.mjs') && x !== 'parts.mjs').sort()) {
  const made = (await import(new URL(f, dir))).default;
  for (const l of [made].flat()) {
    const { pieces, ...head } = l;
    writeFileSync(new URL(`${l.id}.json`, out), `${JSON.stringify(head).slice(0, -1)},"pieces":[\n${pieces.map((p) => JSON.stringify(p)).join(',\n')}\n]}\n`);
    console.log(`${l.id}: ${pieces.length} pieces`);
  }
}
