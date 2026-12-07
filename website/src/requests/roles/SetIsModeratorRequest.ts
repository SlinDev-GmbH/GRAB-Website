import { SERVER_URL } from '../../configuration';
import { request } from '../RequestUtils';

export async function SetIsModeratorRequest(user_id: string, is_moderator: boolean) {
	const url = `${SERVER_URL}set_user_info_admin/${user_id}`;
	const response = await request(url, { is_moderator }, true);
	return !!response;
}
