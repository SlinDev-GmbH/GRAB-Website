import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';
import { resolve } from 'path';
import postcssNesting from 'postcss-nesting';
import { defineConfig, type Plugin } from 'vite';
import mkcert from 'vite-plugin-mkcert';

// The level viewer is served at /levels/viewer separately
function levelViewerPage(): Plugin {
	const levelViewerSourcePath = 'src/pages/level-viewer';
	const levelViewerUrlPath = 'levels/viewer';

	return {
		name: 'grab-level-viewer-page',
		enforce: 'post',
		configureServer(server) {
			server.middlewares.use((req, _res, next) => {
				const url = req.url ?? '';
				const [pathname = '', search] = url.split('?');

				if (pathname === `/${levelViewerUrlPath}` || pathname.startsWith(`/${levelViewerUrlPath}/`)) {
					const rest = pathname.slice(`/${levelViewerUrlPath}`.length) || '/';
					req.url = `/${levelViewerSourcePath}${rest}${search ? `?${search}` : ''}`;
				}

				next();
			});
		},
		generateBundle(_options, bundle) {
			const source = `${levelViewerSourcePath}/index.html`;
			const target = `${levelViewerUrlPath}/index.html`;

			const entry = bundle[source];
			if (entry?.type !== 'asset') return;

			this.emitFile({
				type: 'asset',
				fileName: target,
				source: entry.source,
			});
			delete bundle[source];
		},
	};
}

// https://vitejs.dev/config/
export default defineConfig(() => {
	return {
		plugins: [vue(), mkcert(), levelViewerPage()],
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
					'levels/viewer': resolve(import.meta.dirname, 'src/pages/level-viewer/index.html'),
				},
				output: {
					codeSplitting: {
						groups: [
							{ name: 'three', test: /node_modules[\\/]three[\\/]/ },
							{
								name: 'protobuf',
								test: /node_modules[\\/](protobufjs|long)[\\/]|__vite-browser-external/,
							},
							{
								name: 'vue',
								test: /node_modules[\\/](@vue|vue)[\\/]|plugin-vue:export-helper/,
							},
							{ name: 'level-format', test: /packages[\\/]level-format[\\/]/ },
							{ name: 'level-loader', test: /packages[\\/]level-loader[\\/]/ },
						],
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
		preview: {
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
