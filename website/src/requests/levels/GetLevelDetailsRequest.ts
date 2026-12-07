import { SERVER_URL } from '../../configuration';
import { clean_level_id, request, safe_json } from '../RequestUtils';

export interface LevelObjectInfo {
	identifier: string;
	title?: string;
	description?: string;
	creators?: string[];
	format_version?: number;
	data_key: string;
}

export interface LevelDetails {
	identifier: string;
	data_key: string;

	title?: string;
	description?: string;
	creators?: string[];
	tags?: string[];

	complexity?: number;
	format_version?: number;
	iteration?: number;

	update_timestamp?: number;
	creation_timestamp?: number;

	verification_time?: number;
	hidden?: boolean;
	scheduled_for_deletion?: boolean;
	moderator_tag_ok_timestamp?: number;

	iteration_image?: number;
	images?: {
		full?: {
			key: string;
			width: number;
			height: number;
		};
		thumb?: {
			key: string;
			width: number;
			height: number;
		};
	};

	statistics?: {
		total_played?: number;
		difficulty?: number;
		time?: number;
		difficulty_string?: string;
	};

	object_info?: LevelObjectInfo;
}

export async function GetLevelDetailsRequest(level_id: string): Promise<LevelDetails | null> {
	level_id = clean_level_id(level_id, '/');
	const response = await request(`${SERVER_URL}details/${level_id}`, {}, false);
	return await safe_json(response);
}
