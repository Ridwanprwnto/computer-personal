import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { parsePlaylistId, videoConfig, type VideoItem } from '#lib/data/videos';
import { fetchPlaylistVideos } from '#lib/utils/youtubePlaylist';

/** The feed is cheap to read, but there is no need to hit YouTube per viewer. */
const CACHE_TTL_MS = 60 * 1000;

let cache: { items: VideoItem[]; at: number } | null = null;

export const GET: RequestHandler = async ({ fetch, setHeaders }) => {
	setHeaders({
		'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600'
	});

	const playlistId = parsePlaylistId(videoConfig.playlistUrl);
	let items = videoConfig.items;
	let source: 'playlist' | 'fallback' = 'fallback';

	if (playlistId) {
		if (cache && Date.now() - cache.at < CACHE_TTL_MS) {
			items = cache.items;
			source = 'playlist';
		} else {
			try {
				const fetched = await fetchPlaylistVideos(playlistId, fetch);
				cache = { items: fetched, at: Date.now() };
				items = fetched;
				source = 'playlist';
			} catch (error) {
				console.warn(`[api/videos] Falling back to the static playlist: ${String(error)}`);
			}
		}
	}

	return json({
		provider: videoConfig.provider,
		playlistUrl: videoConfig.playlistUrl,
		items,
		updatedAt: new Date().toISOString(),
		source
	});
};
