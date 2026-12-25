/** Trial runs before the freeze. They only look at conditions whose outcome is known anyway: blocks alone, never rivals and never pairs. */
import type { Registry } from '../src/rows/registry';
import { causeExperiment } from './cause';
import { useTrialWord } from './draw';
import { eligible } from './pairs';
import { mapExperiment } from './map';

export async function pilot(reg: Registry): Promise<void> {
  useTrialWord();
  await causeExperiment(reg, 'results/pilot/cause', true);
  await eligible(reg, 'results/pilot/pairs', (b) => b.badge === 'model' && b.idea === true);
  await mapExperiment(reg, 'results/pilot/map', 2, 2000);
}
