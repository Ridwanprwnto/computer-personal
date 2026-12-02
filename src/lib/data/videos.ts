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
	/** Playlist permalink opened by the "Watch on YouTube" link. */
	playlistUrl: string;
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
