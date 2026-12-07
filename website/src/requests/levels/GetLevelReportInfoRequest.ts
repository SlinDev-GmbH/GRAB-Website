import { SERVER_URL } from '../../configuration';
import { clean_level_id, request, safe_json } from '../RequestUtils';
import { LevelObjectInfo } from './GetLevelDetailsRequest';

interface ReportInfo {
	reported_count: number;
	reported_score: number;
	reported_timestamp: number;
	object_type?: 'level';
	object_info?: LevelObjectInfo;
	images?: {
		key: string;
		camera_position: [number, number, number];
		camera_rotation: [number, number, number, number];
	}[];
}

export async function GetLevelReportInfoRequest(level_id: string) {
	level_id = clean_level_id(level_id, '/');
	const response = await request(`${SERVER_URL}report_info/${level_id}`, {}, true);
	return await safe_json<ReportInfo>(response);
}
