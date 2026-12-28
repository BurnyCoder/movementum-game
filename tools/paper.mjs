/** Builds reports/paper.pdf from reports/paper/movementum.tex with latexmk (https://ctan.org/pkg/latexmk). Run "npm run analysis" before, it writes the numbers. */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';

const from = 'reports/paper', out = '../../build/paper';
mkdirSync('build/paper', { recursive: true });
try { execFileSync('latexmk', ['-pdf', '-interaction=nonstopmode', '-halt-on-error', `-outdir=${out}`, 'movementum.tex'], { cwd: from, stdio: 'pipe' }); }
catch { console.error(readFileSync('build/paper/movementum.log', 'latin1').split('\n').filter((l) => l.startsWith('!') || l.startsWith('l.')).join('\n')); process.exit(1); }
const log = readFileSync('build/paper/movementum.log', 'latin1');
const pages = log.replace(/\r?\n/g, '').match(/Output written on .*?\((\d+) pages/)?.[1], wrong = [...new Set(log.split('\n').filter((l) => /undefined|Overfull \\hbox \((?:[2-9]\d|\d{3,})/.test(l)))];
copyFileSync('build/paper/movementum.pdf', 'reports/paper.pdf');
console.log(`reports/paper.pdf: ${pages} pages`, ...wrong.map((l) => `\n  ${l}`));
