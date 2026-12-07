import { load_root, Root } from '@grab/level-format/root';

// cached RootProvider for LevelLoader
let root: Root | undefined;

export const levelRoots = {
	load: () => (root ??= load_root()),
	unmodded_root: () => (root ??= load_root()),
};
