import { SERVER_URL } from '../../configuration';
import { clean_level_id, request, safe_json } from '../RequestUtils';

export interface LeaderboardEntry {
	user_id: string;
	is_verification?: boolean;
	position?: number;
	user_name: string;
	best_time: number;
	replay_key?: string;
}

export async function GetLevelLeaderboardRequest(level_id: string) {
	level_id = clean_level_id(level_id, '/');
	const response = await request(`${SERVER_URL}statistics_top_leaderboard/${level_id}`, {}, false);
	return await safe_json<LeaderboardEntry[]>(response);
}
