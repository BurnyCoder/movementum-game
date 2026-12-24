/** Loads all data files into the bundle (Vite's import.meta.glob, https://vite.dev/guide/features.html#glob-import). */
import { Registry, type Data, type PieceKind } from './registry';
import type { Block, BodyData, LevelData } from './schema';

const all = <T>(files: Record<string, unknown>): T[] => Object.keys(files).sort().flatMap((k) => files[k] as T | T[]);
export const loadData = (): Data => ({
  blocks: all<Block>(import.meta.glob('../../data/tricks/*.json', { eager: true, import: 'default' })),
  bodies: all<BodyData>(import.meta.glob('../../data/bodies/*.json', { eager: true, import: 'default' })),
  levels: all<LevelData>(import.meta.glob('../../data/levels/*.json', { eager: true, import: 'default' })),
  kinds: all<PieceKind>(import.meta.glob('../../data/world/*.json', { eager: true, import: 'default' })),
});
export const registry = new Registry(loadData());
