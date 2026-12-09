import { defineStore } from 'pinia';

// persisted viewer settings
export const useViewerStore = defineStore('viewer', {
	state: () => ({
		// whether levelNodeLight lighting is enabled
		lightsEnabled: true,
	}),

	actions: {
		toggleLights() {
			this.lightsEnabled = !this.lightsEnabled;
		},
	},

	persist: true,
});
