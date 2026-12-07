import { LevelLoader } from '@grab/level-loader/LevelLoader';

declare global {
	interface Window {
		_levelLoader?: LevelLoader;
		toast: (message: string, severity?: 'message' | 'error' | 'warning') => void;
	}
}
