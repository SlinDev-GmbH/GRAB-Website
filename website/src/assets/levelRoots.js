import { load_root } from '@grab/level-format/root';

// cached RootProvider for LevelLoader
let root;

export const levelRoots = {
	load: () => (root ??= load_root()),
	unmodded_root: () => (root ??= load_root()),
};
