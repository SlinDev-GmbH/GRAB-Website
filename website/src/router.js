import { createRouter, createWebHistory } from 'vue-router';

const StartPage = () => import('./pages/homepage/StartPage.vue');
const LevelBrowser = () => import('./pages/level-browser/LevelBrowser.vue');
const PlayerViewer = () => import('./pages/player-viewer/PlayerViewer.vue');
const CurationPage = () => import('./pages/curation/CurationPage.vue');

const routes = [
	{ path: '/', component: StartPage },
	{ path: '/levels', component: LevelBrowser },
	{ path: '/player', component: PlayerViewer },
	{ path: '/curation', component: CurationPage },
	{ path: '/:pathMatch(.*)*', redirect: '/' },
	{ path: '/levels/:pathMatch(.*)*', redirect: '/levels' },
];

const router = createRouter({
	history: createWebHistory(),
	routes: routes,
});

export default router;
