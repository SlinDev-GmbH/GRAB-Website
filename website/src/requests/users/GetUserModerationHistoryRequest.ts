import { SERVER_URL } from '../../configuration';
import { request, safe_json } from '../RequestUtils';

interface ModerationHistory {
	moderation_history_length?: number;
	[key: `moderation_history_${number}`]: unknown;
}

export async function GetUserModerationHistoryRequest(user_id: string) {
	const response = await request(`${SERVER_URL}get_user_info_admin`, { user_id }, true);
	const json = await safe_json<ModerationHistory>(response);
	if (!json) return null;

	const len = json.moderation_history_length ?? 0;
	return Array.from({ length: len }, (_, i) => json[`moderation_history_${i}`]).filter(Boolean);
}
