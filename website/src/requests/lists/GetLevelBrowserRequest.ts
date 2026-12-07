import { SERVER_URL } from '../../configuration';
import { request, safe_json } from '../RequestUtils';

interface Section {
	title?: string;
	title_short?: string;
	list_key?: string;
	image?: string;
	font_size?: number;
	type?: string;
	size?: number;
	sections?: Section[];
}

interface LevelBrowser {
	title: string;
	sections: Section[];
	tags: string[];
}

export async function GetLevelBrowserRequest() {
	const response = await request(`${SERVER_URL}get_level_browser`, { version: 1 }, false);
	return await safe_json<LevelBrowser>(response);
}
