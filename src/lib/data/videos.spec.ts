import { describe, expect, it } from 'vitest';
import { parsePlaylistId, videoConfig, watchUrl } from './videos';

describe('videos - config', () => {
	it('lists unique, well formed YouTube video ids', () => {
		expect(videoConfig.items.length).toBeGreaterThan(0);

		const ids = videoConfig.items.map((item) => item.videoId);
		expect(new Set(ids).size).toBe(ids.length);

		for (const item of videoConfig.items) {
			expect(item.videoId).toMatch(/^[A-Za-z0-9_-]{11}$/);
			expect(item.title.trim().length).toBeGreaterThan(0);
			expect(item.channel.trim().length).toBeGreaterThan(0);
			expect(item.durationMs).toBeGreaterThan(0);
		}
	});

	it('points the playlist link at a YouTube playlist', () => {
		expect(videoConfig.provider).toBe('youtube');
		expect(videoConfig.playlistUrl).toContain('list=');
	});
});

describe('videos - parsePlaylistId', () => {
	it('extracts the list parameter from the configured playlist url', () => {
		expect(parsePlaylistId(videoConfig.playlistUrl)).toBe('PLN51GbIlXfdU');
	});

	it('returns null for invalid urls', () => {
		expect(parsePlaylistId('not a url')).toBeNull();
	});
});

describe('videos - watchUrl', () => {
	it('builds a watch link for a video id', () => {
		expect(watchUrl('goAU0lY64Qk')).toBe('https://www.youtube.com/watch?v=goAU0lY64Qk');
	});
});
