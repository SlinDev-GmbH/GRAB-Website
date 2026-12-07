import { SERVER_URL } from '../../configuration';
import { clean_level_id, request, safe_json } from '../RequestUtils';
import { LeaderboardEntry } from './GetLevelLeaderboardRequest';

export async function GetBestTimeReplayRequest(level_id: string, user_id: string) {
	level_id = clean_level_id(level_id, '/');
	const response = await request(`${SERVER_URL}best_time_replay/${level_id}`, { user_id }, false);
	return await safe_json<LeaderboardEntry>(response);
}
