import { SERVER_URL } from '../../configuration';
import { clean_level_id, request, safe_json } from '../RequestUtils';

interface Statistics {
	level_identifier: string;
	average_time?: number;
	finished_count?: number;
	liked_count?: number;
	played_count?: number;
	rated_count?: number;
	tipped_amount?: number;
	tipped_count?: number;
	total_finished_count?: number;
	total_played_count?: number;
}

export async function GetLevelStatisticsRequest(level_id: string) {
	level_id = clean_level_id(level_id, '/');
	const response = await request(`${SERVER_URL}statistics/${level_id}`, {}, false);
	return await safe_json<Statistics>(response);
}
