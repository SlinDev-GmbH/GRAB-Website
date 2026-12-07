import { LevelDetails } from '@/requests/levels/GetLevelDetailsRequest';
import { defineStore } from 'pinia';
import { ListRequest } from '../requests/lists/ListRequest';

interface ActiveCustomizations {
	player_color_primary?: {
		color?: [number, number, number];
	};
	player_color_secondary?: {
		color?: [number, number, number];
	};
	items?: {
		checkpoint?: string;
		head?: string;
		body?: string;
		'head/hat'?: string;
		'body/badge/right'?: string;
		'body/backpack'?: string;
		'grapple/hook/left'?: string;
		'body/badge/left'?: string;
		'grapple/hook/right'?: string;
		'head/glasses'?: string;
	};
}

interface UserInfo {
	user_id: string;
	user_name?: string;

	is_admin?: boolean;
	is_supermoderator?: boolean;
	is_moderator?: boolean;
	is_creator?: boolean;
	is_developer?: boolean;
	is_verifier?: boolean;

	is_incognito?: boolean;
	grab_plus_active?: boolean;

	current_access_level?: string;
	is_attestation_exempt?: boolean;

	user_level_count?: number;
	user_prefab_count?: number;

	user_prefab_count_max?: number;
	user_prefab_complexity_max?: number;
	favorite_levels_max?: number;
	complexity_override?: number;

	active_customizations?: ActiveCustomizations;

	owned_products?: string[];

	owned_currency?: number;
	current_tips?: number;
	total_tips?: number;

	claimed_weekly_next_date: number;
	has_claimed_weekly: boolean;

	shop_rotation?: {
		next_date?: number;
		products?: string[];
		fee_reroll?: number;
	};

	report_score_levels?: number;
}

interface User {
	access_token: string;
	expiry: number;
	info: UserInfo;
	date: number;
}

interface State {
	user: User | null;
	expires: number;
	favoriteLevels: string[];
	listType: string | null;
	list: (LevelDetails & { visible: boolean })[];
	listIndex: number | null;
	processedList: Record<string, unknown[]>;
}

function accessToken(state: State) {
	return state.expires - Date.now() > 0 ? state.user?.access_token : undefined;
}

function isLoggedIn(state: State) {
	return !!accessToken(state)?.length;
}

export const useUserStore = defineStore('user', {
	state: (): State => ({
		user: null,
		expires: 0,
		favoriteLevels: [],
		listType: null,
		list: [],
		listIndex: null,
		processedList: {},
	}),

	getters: {
		accessToken: (state) => {
			return accessToken(state);
		},
		isLoggedIn: (state) => {
			return isLoggedIn(state);
		},
		isAdmin: (state) => {
			if (!isLoggedIn(state)) return false;
			return state.user?.info.is_admin === true;
		},
		isDeveloper: (state) => {
			if (!isLoggedIn(state)) return false;
			return state.user?.info.is_developer === true;
		},
		isSuperModerator: (state) => {
			if (!isLoggedIn(state)) return false;
			return state.user?.info.is_supermoderator === true || state.user?.info.is_admin === true;
		},
		isModerator: (state) => {
			if (!isLoggedIn(state)) return false;
			return (
				state.user?.info.is_moderator === true ||
				state.user?.info.is_supermoderator === true ||
				state.user?.info.is_admin === true
			);
		},
		isVerifier: (state) => {
			if (!isLoggedIn(state)) return false;
			return (
				state.user?.info.is_verifier === true ||
				state.user?.info.is_moderator === true ||
				state.user?.info.is_supermoderator === true ||
				state.user?.info.is_admin === true
			);
		},
		userID: (state) => {
			if (!isLoggedIn(state)) return undefined;
			return state.user?.info.user_id ?? undefined;
		},
		userInfo: (state) => {
			if (!isLoggedIn(state)) return undefined;
			return state.user?.info ?? undefined;
		},
	},

	actions: {
		async fetchUser(serverURL: string, authInfo: { org_scoped_id?: string; code?: string } | null) {
			if (authInfo !== null && 'org_scoped_id' in authInfo && 'code' in authInfo) {
				const response = await fetch(
					serverURL +
						'get_access_token?service_type=oculus_web_demo&service_user_token=' +
						authInfo.org_scoped_id +
						':' +
						authInfo.code,
				);
				if (response.status != 200) {
					const responseBody = await response.text();
					console.log(responseBody);

					// redirect may have been too fast, try again in a second
					await new Promise((resolve) => setTimeout(resolve, 1000));

					const newResponse = await fetch(
						serverURL +
							'get_access_token?service_type=oculus_web_demo&service_user_token=' +
							authInfo.org_scoped_id +
							':' +
							authInfo.code,
					);
					if (newResponse.status != 200) {
						const newResponseBody = await newResponse.text();
						console.log(newResponseBody);
					} else {
						const newNewResponseBody = (await newResponse.json()) as User;
						this.user = newNewResponseBody;
						this.expires = Date.now() + 2 * 60 * 60 * 1000; //valid for 2 hours
					}
				} else {
					const responseBody = (await response.json()) as User;
					this.user = responseBody;
					this.expires = Date.now() + 2 * 60 * 60 * 1000; //valid for 2 hours
				}
			}
		},
		async fetchUsersFavorites() {
			if (this.accessToken) {
				const favoriteLevels = (await ListRequest('tab_favorite_levels')) as LevelDetails[] | null;
				if (favoriteLevels) {
					this.favoriteLevels = favoriteLevels.map((level) => level.identifier);
				}
			}
		},
		isFavorited(level_id: string) {
			return this.favoriteLevels.includes(level_id);
		},
		removeFavoriteLevel(level_id: string) {
			const index = this.favoriteLevels.indexOf(level_id);
			if (index !== -1) {
				this.favoriteLevels.splice(index, 1);
			}
		},
		addFavoriteLevel(level_id: string) {
			if (!this.favoriteLevels.includes(level_id)) {
				this.favoriteLevels.push(level_id);
			}
		},
		getProcessedList(listType: string) {
			//reported levels, reported users just so it doesnt reshow
			return this.processedList[listType];
		},
		pushProcessedList(listType: string, item: LevelDetails & { visible: boolean }) {
			(this.processedList[listType] ??= []).push(item);
		},
		getListItem(index: number) {
			return this.list[index];
		},
		setList(type: string, content: (LevelDetails & { visible: boolean })[]) {
			this.list = content;
			this.listType = type;
		},
		getListType() {
			return this.listType;
		},
		setListIndex(index: number) {
			this.listIndex = index;
		},
	},
	persist: true,
});
