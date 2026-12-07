declare module '*?raw' {
	const value: string;
	export default value;
}

declare module '*.css' {}

declare module '*.gltf' {
	const src: string;
	export default src;
}

declare module '*.glb' {
	const src: string;
	export default src;
}

declare module '*.png' {
	const src: string;
	export default src;
}

declare module '*.svg' {
	const src: string;
	export default src;
}

declare module '*.vue' {
	import type { DefineComponent } from 'vue';
	const component: DefineComponent<object, object, unknown>;
	export default component;
}

interface ImportMetaEnv {
	readonly GRAB_SERVER_URL: string;
	readonly GRAB_DATA_URL: string;
	readonly GRAB_IMAGES_SERVER_URL: string;
	readonly GRAB_LOGGING_URL: string;
	readonly GRAB_PAGE_URL: string;
	readonly GRAB_MAX_FORMAT_VERSION: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
