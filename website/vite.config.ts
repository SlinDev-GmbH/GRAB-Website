import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';
import { resolve } from 'path';
import postcssNesting from 'postcss-nesting';
import { defineConfig } from 'vite';
import mkcert from 'vite-plugin-mkcert';

// https://vitejs.dev/config/
export default defineConfig(() => {
	return {
		plugins: [vue(), mkcert()],
		resolve: {
			alias: {
				'@': fileURLToPath(new URL('./src/', import.meta.url)),
				'@grab/level-format': fileURLToPath(new URL('../packages/level-format/src/', import.meta.url)),
				'@grab/level-loader': fileURLToPath(new URL('../packages/level-loader/src/', import.meta.url)),
			},
		},
		assetsInclude: ['**/*.gltf', '**/*.glb'],
		build: {
			emptyOutDir: true,
			chunkSizeWarningLimit: 800,
			target: 'es2020',
			outDir: resolve(import.meta.dirname, '../public'),
			rollupOptions: {
				input: {
					main: resolve(import.meta.dirname, 'index.html'),
					'levels/viewer': resolve(import.meta.dirname, 'levels/viewer/index.html'),
				},
				output: {
					manualChunks(path) {
						if (!path.includes('node_modules')) return;
						const name = path.toString().split('node_modules/')[1]!.split('/')[0]!.toString();

						if (name.includes('three')) return 'three';
					},
					entryFileNames: 'assets/[name]-[hash].js',
					chunkFileNames: 'assets/[name]-[hash].js',
					assetFileNames: 'assets/[name]-[hash][extname]',
				},
			},
		},
		server: {
			https: {},
			port: 5173,
			strictPort: true,
		},
		envPrefix: ['VITE_', 'GRAB_'],
		css: {
			postcss: {
				plugins: [postcssNesting],
			},
		},
		clearScreen: false,
		envDir: '..',
	};
});
