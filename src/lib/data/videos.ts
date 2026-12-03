export interface VideoItem {
	/** Eleven character YouTube video id. */
	videoId: string;
	title: string;
	channel: string;
	durationMs: number;
	/** Optional locally hosted poster shown by the click-to-load facade. */
	poster?: string;
}

export interface VideoConfig {
	provider: 'youtube';
	/**
	 * Playlist permalink. The Video Player fetches the live playlist at runtime
	 * through `/api/videos`, so videos added on YouTube appear automatically.
	 */
	playlistUrl: string;
	/** Fallback shown if the playlist feed cannot be read. */
	items: VideoItem[];
}

export const videoConfig: VideoConfig = {
	provider: 'youtube',
	playlistUrl: 'https://www.youtube.com/playlist?list=PLN51GbIlXfdU',
	items: [
		{
			videoId: 'goAU0lY64Qk',
			title: 'The Backrooms - The Dark Water Nightmare',
			channel: 'VAPORAMA VISION',
			durationMs: 626000
		},
		{
			videoId: 'LpU_iHQLtpg',
			title: 'The Poolrooms - Lost in the Sunken Purgatory',
			channel: 'VAPORAMA VISION',
			durationMs: 640000
		}
	]
};

export function watchUrl(videoId: string): string {
	return `https://www.youtube.com/watch?v=${videoId}`;
}

/** Extracts the `list` parameter from a YouTube playlist URL. */
export function parsePlaylistId(playlistUrl: string): string | null {
	try {
		return new URL(playlistUrl).searchParams.get('list');
	} catch {
		return null;
	}
}
