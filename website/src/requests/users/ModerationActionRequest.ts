import { SERVER_URL } from '../../configuration';
import { request } from '../RequestUtils';

export async function ModerationActionRequest(
	user_id: string,
	reason: string,
	duration?: string | number | null,
	message?: string | null,
) {
	const params = {
		...(message ? { message, reason: 'message' } : { reason }),
		...(duration && { duration, type: 'ban' }),
	};

	const response = await request(`${SERVER_URL}moderation_action/${user_id}`, params, true);
	return !!response;
}
