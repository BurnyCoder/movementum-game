/** Fails when the program (src/, comments aside) contains the name of a game or of a glitch. Such names may only stand in data/. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { loadAll, root } from './data';

/** Everyday words that some trick or game is also called; they carry no special case. */
const EVERYDAY = new Set((readFileSync(join(root, 'tools', 'everyday-words.txt'), 'utf8')).split(/\r?\n/).map((w) => w.trim().toLowerCase()).filter((w) => w && !w.startsWith('#')));
const names = new Set<string>();
for (const b of loadAll().data.blocks) for (const n of [...b.game.split(/[,(/]/), b.name.replace(/\(.*\)/, ''), b.id.replace(/-/g, ' ')]) { const x = n.replace(/[()]/g, '').trim().toLowerCase(); if (x.length > 3 && !EVERYDAY.has(x)) names.add(x); }

/** The text of a file without comments, taken from TypeScript's own scanner so that strings are kept. */
function codeOf(file: string): string {
  const text = readFileSync(file, 'utf8'), s = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS), parts: string[] = [];
  const visit = (n: ts.Node): void => { if (n.kind >= ts.SyntaxKind.FirstJSDocNode && n.kind <= ts.SyntaxKind.LastJSDocNode) return; if (n.getChildCount(s) === 0) parts.push(n.getText(s)); else n.getChildren(s).forEach(visit); };
  visit(s);
  return parts.join(' ').toLowerCase();
}
const files = (readdirSync(join(root, 'src'), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
let bad = 0;
for (const f of files) {
  const code = codeOf(join(root, 'src', f));
  for (const n of names) if (new RegExp(`(^|[^a-z])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(code)) { console.error(`src/${f.replace(/\\/g, '/')} contains the name "${n}"`); bad++; }
}
console.log(`${names.size} names looked for in ${files.length} files: ${bad ? `${bad} found` : 'none found'}`);
process.exitCode = bad ? 1 : 0;
