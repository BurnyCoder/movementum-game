// Turns the raw research logs (research/raw, private, not committed) into clean files that can be published.
// Why a script: the raw logs hold local paths and chat context. Only the listed fields are copied, then every string is scrubbed.
// Run: node tools/import-research.mjs   (only works on the machine that has research/raw)
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

const RAW = 'research/raw/workflows/';
const load = (id) => JSON.parse(readFileSync(`${RAW}${id}.json`, 'utf8')).result;

// Local paths, e-mail addresses and session ids never belong in a public repository.
const scrub = (text) =>
  text
    .replace(/[A-Za-z]:[\\/]+Users[\\/]+[^\s`'")\]]+/g, '(local file)')
    .replace(/\/(?:c\/Users|tmp)\/[^\s`'")\]]+/g, '(local file)')
    .replace(/[\w.+-]+@[\w-]+\.[a-z]{2,}(?:\.[a-z]{2,})?/gi, (m) => (/@(?:types|v?\d)/.test(m) ? m : '(address removed)'))
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, '(id)');
const clean = (value) =>
  typeof value === 'string' ? scrub(value)
  : Array.isArray(value) ? value.map(clean)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clean(v)]))
  : value;
const save = (file, value) => {
  writeFileSync(`research/${file}`, JSON.stringify(clean(value), null, 1) + '\n');
  console.log(new Date().toISOString(), 'wrote', file);
};

// 1. Mechanics and glitches: each research entry next to the verdict of the reviewer who tried to disprove it.
const withReview = (key, research, review) =>
  research.mechanics.map((m) => ({ family: key, ...m, review: review.verdicts.find((v) => v.id === m.id) ?? null }));
const first = load('wr47ekg1i').families;
const second = load('wybz0y0kj');
save('mechanics.json', [...first, ...second].flatMap((f) => withReview(f.key, f.research, f.review)));
save('missing-and-unresolved.json', [...first, ...second].map((f) => ({ family: f.key, missing: f.review.missing, unresolved: f.research.unresolved })));
save('world-pieces-and-modes.json', second.map((f) => ({ family: f.key, worldPieces: f.research.worldPieces, modes: f.research.modes })));

// 2. The 154 claims that separate agents tried to disprove.
save('checked-claims.json', ['wat0g0btj', 'wo3c4kt3l', 'wrpbp37u4', 'w9yk28a2p', 'wjuo66cdw'].flatMap((id) =>
  load(id).batches.flatMap((b) => b.verdicts.map((v) => ({ batch: b.batch, ...v })))));

// 3. The general forms and the 500 draft rows, with the problems found in them.
const forms = load('whwfyftiv');
save('general-forms-draft.json', forms.merged);
save('rows-draft.json', forms.parts.flatMap((p) => p.map.entries.map((e) => ({ family: p.part, ...e }))));
save('rows-problems.json', forms.parts.map((p) => ({ family: p.part, checked: p.attack.checked, problems: p.attack.problems, disguisedCode: p.attack.disguisedCode, missingEntries: p.attack.missingEntries, ran: p.attack.ran })));

// 4. New ideas (novelty search, independent simulation, fit to the forms) and the earlier fit test.
const ideas = load('w8gxqfu8m');
save('new-ideas.json', { novelty: ideas.novelty, play: ideas.play, fit: ideas.fit });
save('earlier-ideas.json', load('wriw37l8j').families.map((f) => ({ family: f.family, newGlitches: f.newGlitches })));
const fit = load('wsv9usspp');
save('fit-test-of-earlier-version.json', { agreement: fit.agreement, ratings: fit.ratings, synthesis: fit.synthesis });

// 5. Written reports of the research and search agents.
mkdirSync('research/reports', { recursive: true });
for (const f of readdirSync('research/raw/reports')) {
  writeFileSync(`research/reports/${f}`, scrub(readFileSync(`research/raw/reports/${f}`, 'utf8')).trimEnd() + '\n');
}
console.log(new Date().toISOString(), 'wrote', readdirSync('research/reports').length, 'reports');
