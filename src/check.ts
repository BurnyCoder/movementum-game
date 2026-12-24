/** The page check.html: plays every run that ships with the game in this browser and compares the final state with the stored fingerprint. */
import { Rerun } from './game/session';
import { solution } from './modes/finish';
import { reg } from './ui/store';

const rows = document.querySelector('#rows')!, sum = document.querySelector('#sum')!, seen: { level: string; same: boolean }[] = [];
for (const l of reg.data.levels) {
  const run = await solution(l.id);
  if (!run) continue;
  const same = new Rerun(reg, run.replay, l).check(), tr = document.createElement('tr');
  for (const text of [l.name, `${run.time.toFixed(2)} s`, same ? 'yes' : 'NO']) { const td = document.createElement('td'); td.textContent = text; tr.append(td); }
  rows.append(tr); seen.push({ level: l.id, same });
  sum.textContent = `${seen.length} runs so far …`;
  await new Promise((done) => setTimeout(done)); // lets the browser draw between two runs
}
const bad = seen.filter((x) => !x.same).length;
sum.textContent = bad ? `${bad} of ${seen.length} runs end somewhere else in this browser. Please report it with the name of your browser.` : `All ${seen.length} runs end exactly where they should.`;
document.body.dataset.done = String(seen.length - bad) + '/' + String(seen.length);
