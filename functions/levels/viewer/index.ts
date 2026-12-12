type Ctx = EventContext<
	{
		GRAB_IMAGES_SERVER_URL: string;
		LEVEL_STATISTICS: DurableObjectNamespace;
		LEVEL_DB: KVNamespace;
		ASSETS: Fetcher;
	},
	never,
	Record<string, unknown>
>;

interface LevelInfo {
	identifier?: string;
	title?: string;
	creators?: string[];
	description?: string;
	tags?: string[];

	queued_for_verification?: boolean;
	verification_time?: number;

	creation_timestamp: number;
	update_timestamp: number;

	statistics?: {
		time?: number;
	};

	images?: {
		thumb?: {
			key?: string;
			width?: number;
			height?: number;
		};
	};
}

interface LevelStatistics {
	total_played_count?: number;
	played_count?: number;
	finished_count?: number;
}

function escapeHTML(unsafe: string | undefined) {
	return String(unsafe ?? '').replace(
		// eslint-disable-next-line no-control-regex
		/[\u0000-\u002F\u003A-\u0040\u005B-\u0060\u007B-\u00FF]/g,
		(c) => '&#' + ('000' + c.charCodeAt(0)).slice(-4) + ';',
	);
}

async function getLevelStatsInfo(context: Ctx, levelInfo: LevelInfo) {
	if (!levelInfo.identifier) return null;

	try {
		const levelStatsObjectID = context.env.LEVEL_STATISTICS.idFromName('level_stats:' + levelInfo.identifier);
		const statsObject = context.env.LEVEL_STATISTICS.get(levelStatsObjectID);

		const statsInfoRequest = new Request('https://durableobject/get_info', { method: 'GET' });
		const statsInfoResponse = await statsObject.fetch(statsInfoRequest);
		if (!statsInfoResponse.ok) return null;

		return await statsInfoResponse.json<LevelStatistics>();
	} catch (error) {
		console.warn('Failed to fetch level stats info', error);
		return null;
	}
}

function getVerifiedStatus(levelInfo: LevelInfo) {
	if (levelInfo.tags?.includes('ok')) return 'yes';
	if (levelInfo.queued_for_verification === true) return 'queued';
	return null;
}

function formatTime(value: number | undefined) {
	const time = Number(value);
	if (!Number.isFinite(time)) return null;

	return Math.round(time * 100) / 100 + 's';
}

export async function onRequest(context: Ctx) {
	const { url } = context.request;
	const finalURL = new URL(url);

	const levelID = finalURL.searchParams.get('level');
	if (levelID) {
		const levelIDComponents = levelID.split(':');
		if (levelIDComponents.length >= 2) {
			const lookupString = 'level_info:' + levelIDComponents[0] + ':' + levelIDComponents[1];
			const levelInfo = await context.env.LEVEL_DB.get<LevelInfo>(lookupString, { type: 'json' });

			if (levelInfo) {
				const statsInfoResponseJson = await getLevelStatsInfo(context, levelInfo);

				const lookupFile = new URL(context.request.url);
				lookupFile.pathname = '/levels/viewer/';
				const lookupReq = new Request(lookupFile.toString(), {
					cf: context.request.cf,
				});

				const asset = await context.env.ASSETS.fetch(lookupReq);
				let assetText = await asset.text();

				let metaDescription = '';
				if (levelInfo.creators && levelInfo.creators.length > 0) {
					metaDescription = 'By: ' + levelInfo.creators.join(',') + '\n';
				}
				if (levelInfo.description) metaDescription += 'Description: ' + levelInfo.description + '\n\n';

				const creationDate = new Date(levelInfo.creation_timestamp);
				const updatedDate = new Date(levelInfo.update_timestamp);
				metaDescription += 'Created: ' + creationDate.toDateString() + '\n';
				if (creationDate.toDateString() !== updatedDate.toDateString())
					metaDescription += 'Last Updated: ' + updatedDate.toDateString() + '\n';
				const verifiedStatus = getVerifiedStatus(levelInfo);
				if (verifiedStatus) metaDescription += 'verified: ' + verifiedStatus + '\n';
				const verificationTime = formatTime(levelInfo.verification_time);
				if (verificationTime) metaDescription += 'publish time: ' + verificationTime + '\n';
				const averageTime = formatTime(levelInfo.statistics?.time);
				if (averageTime) metaDescription += 'average time: ' + averageTime + '\n';

				if (statsInfoResponseJson) {
					if (
						'total_played_count' in statsInfoResponseJson &&
						(statsInfoResponseJson.total_played_count ?? 0) > 0
					) {
						metaDescription += 'Plays: ' + statsInfoResponseJson.total_played_count;

						if (
							'played_count' in statsInfoResponseJson &&
							'finished_count' in statsInfoResponseJson &&
							(statsInfoResponseJson.played_count ?? 0) > 0
						) {
							const difficulty =
								(statsInfoResponseJson.finished_count ?? 0) / (statsInfoResponseJson.played_count ?? 0);
							if (metaDescription.length > 0) metaDescription += '\n';
							metaDescription += 'Difficulty: ';
							if (difficulty < 0.01) {
								metaDescription += 'very hard';
							} else if (difficulty < 0.1) {
								metaDescription += 'hard';
							} else if (difficulty < 0.4) {
								metaDescription += 'medium';
							} else {
								metaDescription += 'easy';
							}
						}
					}
				}

				let levelThumbUrl = '';
				let levelThumbWidth = '0';
				let levelThumbHeight = '0';
				const levelThumb = levelInfo.images?.thumb;
				if (levelThumb?.key) {
					levelThumbUrl = context.env.GRAB_IMAGES_SERVER_URL + levelThumb.key;
					levelThumbWidth = '' + levelThumb.width;
					levelThumbHeight = '' + levelThumb.height;
				}

				assetText = assetText.replace(
					'<title>Not Found</title>',
					`<title>${escapeHTML(levelInfo.title)}</title>`,
				);
				assetText = assetText.replace(
					'<meta name="description" content="Not Found" />',
					`<meta name="description" content="${escapeHTML(metaDescription)}" />`,
				);
				assetText = assetText.replace('__PAGE_PREVIEW_IMAGE_URL__', escapeHTML(levelThumbUrl));
				assetText = assetText.replace('__PAGE_PREVIEW_IMAGE_WIDTH__', escapeHTML(levelThumbWidth));
				assetText = assetText.replace('__PAGE_PREVIEW_IMAGE_HEIGHT__', escapeHTML(levelThumbHeight));

				const response = new Response(assetText, {
					status: 200,
					headers: asset.headers,
				});

				return response;
			}
		}
	}

	return context.next();
	// return new Response('Not Found', { status: 404 });
}
