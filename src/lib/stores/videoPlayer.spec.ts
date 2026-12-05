import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { videoConfig } from '#lib/data/videos';
import { playerStates, type YouTubePlayer, type YouTubePlayerState } from '#lib/utils/youtube';
import { videoPlayer } from './videoPlayer.svelte';

function createMockPlayer(): YouTubePlayer {
	return {
		playVideo: vi.fn(),
		pauseVideo: vi.fn(),
		stopVideo: vi.fn(),
		seekTo: vi.fn(),
		setVolume: vi.fn(),
		getVolume: vi.fn(() => 80),
		getDuration: vi.fn(() => 626),
		getCurrentTime: vi.fn(() => 10),
		getPlayerState: vi.fn((): YouTubePlayerState => playerStates.playing),
		getPlaylist: vi.fn(() => videoConfig.items.map((item) => item.videoId)),
		getPlaylistIndex: vi.fn(() => 0),
		getVideoData: vi.fn(() => ({})),
		loadVideoById: vi.fn(),
		cueVideoById: vi.fn(),
		playVideoAt: vi.fn(),
		cuePlaylist: vi.fn(),
		loadPlaylist: vi.fn(),
		destroy: vi.fn()
	};
}

describe('videoPlayer store', () => {
	beforeEach(() => {
		videoPlayer.unmount();
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	it('starts idle with the configured playlist', () => {
		expect(videoPlayer.status).toBe('idle');
		expect(videoPlayer.videos).toHaveLength(videoConfig.items.length);
		expect(videoPlayer.currentVideo?.videoId).toBe(videoConfig.items[0].videoId);
		expect(videoPlayer.requested).toBe(false);
		expect(videoPlayer.isPlaying).toBe(false);
	});

	it('only asks for the player once Play is pressed', () => {
		videoPlayer.play();

		expect(videoPlayer.requested).toBe(true);
		expect(videoPlayer.status).toBe('loading');
		expect(videoPlayer.statusLabel).toBe('Connecting to YouTube...');
	});

	it('defers playback until the player reports ready', () => {
		videoPlayer.play();
		videoPlayer.play();

		const player = createMockPlayer();
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		expect(videoPlayer.status).toBe('ready');
		expect(player.cuePlaylist).toHaveBeenCalledWith(
			videoConfig.items.map((item) => item.videoId),
			0
		);
		expect(player.playVideo).toHaveBeenCalledTimes(1);
	});

	it('applies the stored volume when a player attaches', () => {
		videoPlayer.setVolume(45);
		const player = createMockPlayer();
		videoPlayer.attach(player);

		expect(player.setVolume).toHaveBeenCalledWith(45);
	});

	it('clamps volume to the player range', () => {
		const player = createMockPlayer();
		videoPlayer.attach(player);

		videoPlayer.setVolume(150);
		expect(videoPlayer.volume).toBe(100);
		expect(player.setVolume).toHaveBeenLastCalledWith(100);

		videoPlayer.setVolume(-5);
		expect(videoPlayer.volume).toBe(0);
		expect(player.setVolume).toHaveBeenLastCalledWith(0);
	});

	it('moves the selection without touching the player while idle', () => {
		videoPlayer.select(1);

		expect(videoPlayer.currentIndex).toBe(1);
		expect(videoPlayer.durationMs).toBe(videoConfig.items[1].durationMs);
		expect(videoPlayer.status).toBe('idle');
	});

	it('jumps straight to a playlist entry while playing', () => {
		const player = createMockPlayer();
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		videoPlayer.select(1);

		expect(player.playVideoAt).toHaveBeenCalledWith(1);
		expect(videoPlayer.currentIndex).toBe(1);
		expect(videoPlayer.positionMs).toBe(0);
	});

	it('clamps seeking to the current duration', () => {
		const player = createMockPlayer();
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		videoPlayer.seek(99999999);
		expect(videoPlayer.positionMs).toBe(videoPlayer.durationMs);
		expect(player.seekTo).toHaveBeenLastCalledWith(videoPlayer.durationMs / 1000, true);

		videoPlayer.seek(-1000);
		expect(videoPlayer.positionMs).toBe(0);
		expect(player.seekTo).toHaveBeenLastCalledWith(0, true);
	});

	it('advances the position from the player while polling', () => {
		const player = createMockPlayer();
		let seconds = 10;
		player.getCurrentTime = vi.fn(() => seconds);
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		videoPlayer.handleStateChange(playerStates.playing);
		expect(videoPlayer.isPlaying).toBe(true);

		videoPlayer.syncFromPlayer();
		expect(videoPlayer.positionMs).toBe(10000);

		seconds = 12;
		videoPlayer.syncFromPlayer();
		expect(videoPlayer.positionMs).toBe(12000);
	});

	it('keeps the seek target visible while the player catches up', () => {
		const player = createMockPlayer();
		player.getCurrentTime = vi.fn(() => 10);
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		videoPlayer.seek(300000);
		expect(videoPlayer.positionMs).toBe(300000);
		expect(player.seekTo).toHaveBeenLastCalledWith(300, true);

		// The player still reports the pre-seek head: do not snap the bar back.
		videoPlayer.syncFromPlayer();
		expect(videoPlayer.positionMs).toBe(300000);
	});

	it('resumes following the player once the seek completes', () => {
		const player = createMockPlayer();
		player.getCurrentTime = vi.fn(() => 10);
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		videoPlayer.seek(300000);

		player.getCurrentTime = vi.fn(() => 301);
		videoPlayer.syncFromPlayer();
		expect(videoPlayer.positionMs).toBe(301000);

		player.getCurrentTime = vi.fn(() => 302);
		videoPlayer.syncFromPlayer();
		expect(videoPlayer.positionMs).toBe(302000);
	});

	it('releases the seek lock when the player never reaches the target', () => {
		vi.useFakeTimers();
		vi.setSystemTime(0);

		const player = createMockPlayer();
		player.getCurrentTime = vi.fn(() => 10);
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		videoPlayer.seek(300000);
		expect(videoPlayer.positionMs).toBe(300000);

		vi.setSystemTime(3000);
		videoPlayer.syncFromPlayer();

		expect(videoPlayer.positionMs).toBe(10000);
	});

	it('clears the seek lock when playback stops', () => {
		const player = createMockPlayer();
		player.getCurrentTime = vi.fn(() => 10);
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		videoPlayer.seek(300000);
		videoPlayer.stop();
		expect(videoPlayer.positionMs).toBe(0);

		player.getCurrentTime = vi.fn(() => 12);
		videoPlayer.syncFromPlayer();
		expect(videoPlayer.positionMs).toBe(12000);
	});

	it('clears the seek lock when the selection changes', () => {
		const player = createMockPlayer();
		player.getPlaylistIndex = vi.fn(() => 1);
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		videoPlayer.seek(300000);
		videoPlayer.select(1);
		expect(videoPlayer.positionMs).toBe(0);

		player.getCurrentTime = vi.fn(() => 301);
		videoPlayer.syncFromPlayer();
		expect(videoPlayer.positionMs).toBe(301000);
	});

	it('stops playback and rewinds to the start', () => {
		const player = createMockPlayer();
		videoPlayer.attach(player);
		videoPlayer.setReady(player);
		videoPlayer.handleStateChange(playerStates.playing);
		expect(videoPlayer.isPlaying).toBe(true);

		videoPlayer.stop();

		expect(player.stopVideo).toHaveBeenCalledTimes(1);
		expect(player.seekTo).toHaveBeenLastCalledWith(0, true);
		expect(videoPlayer.isPlaying).toBe(false);
		expect(videoPlayer.positionMs).toBe(0);
	});

	it('follows the playlist while playing without resetting the playhead', () => {
		const player = createMockPlayer();
		player.getCurrentTime = vi.fn(() => 120);
		player.getVideoData = vi.fn(() => ({ video_id: videoConfig.items[1].videoId }));
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		videoPlayer.handleStateChange(playerStates.playing);

		expect(videoPlayer.positionMs).toBe(120000);
		expect(videoPlayer.currentIndex).toBe(1);
		expect(videoPlayer.isPlaying).toBe(true);
	});

	it('follows the playlist when the player reports the next video', () => {
		const player = createMockPlayer();
		player.getVideoData = vi.fn(() => ({ video_id: videoConfig.items[1].videoId }));
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		videoPlayer.handleStateChange(playerStates.ended);

		expect(videoPlayer.currentIndex).toBe(1);
		expect(videoPlayer.durationMs).toBe(videoConfig.items[1].durationMs);
		expect(videoPlayer.isPlaying).toBe(false);
	});

	it('moves the highlight when the player auto-advances on the playing event', () => {
		const player = createMockPlayer();
		player.getVideoData = vi.fn(() => ({ video_id: videoConfig.items[0].videoId }));
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		// Real embeds still report the finished video when `ended` fires.
		videoPlayer.handleStateChange(playerStates.ended);
		expect(videoPlayer.currentIndex).toBe(0);

		// The next video has actually started, so the highlight must follow it.
		player.getVideoData = vi.fn(() => ({ video_id: videoConfig.items[1].videoId }));
		player.getDuration = vi.fn(() => videoConfig.items[1].durationMs / 1000);
		videoPlayer.handleStateChange(playerStates.playing);

		expect(videoPlayer.currentIndex).toBe(1);
		expect(videoPlayer.currentVideo?.videoId).toBe(videoConfig.items[1].videoId);
		expect(videoPlayer.isPlaying).toBe(true);
		expect(videoPlayer.durationMs).toBe(videoConfig.items[1].durationMs);
	});

	it('reads time and duration from the player while polling', () => {
		const player = createMockPlayer();
		player.getCurrentTime = vi.fn(() => 120);
		player.getDuration = vi.fn(() => 640);
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		videoPlayer.syncFromPlayer();

		expect(videoPlayer.positionMs).toBe(120000);
		expect(videoPlayer.durationMs).toBe(640000);
		expect(videoPlayer.videos[0].durationMs).toBe(640000);
	});

	it('keeps the paused playhead while polling', () => {
		const player = createMockPlayer();
		player.getPlayerState = vi.fn(() => playerStates.paused);
		player.getCurrentTime = vi.fn(() => 120);
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		videoPlayer.syncFromPlayer();

		expect(videoPlayer.positionMs).toBe(120000);
		expect(videoPlayer.isPlaying).toBe(false);
	});

	it('stops on the last video when it finishes', () => {
		const last = videoConfig.items.length - 1;
		const player = createMockPlayer();
		player.getPlaylistIndex = vi.fn(() => last);
		videoPlayer.attach(player);
		videoPlayer.setReady(player);
		videoPlayer.currentIndex = last;

		videoPlayer.handleStateChange(playerStates.ended);

		expect(videoPlayer.isPlaying).toBe(false);
		expect(videoPlayer.currentIndex).toBe(last);
		expect(videoPlayer.positionMs).toBe(videoPlayer.durationMs);
	});

	it('retries the load after a failure', () => {
		const player = createMockPlayer();
		videoPlayer.attach(player);
		videoPlayer.fail('boom');

		expect(videoPlayer.status).toBe('error');
		expect(videoPlayer.statusLabel).toBe('boom');

		videoPlayer.play();
		expect(videoPlayer.requested).toBe(true);
		expect(videoPlayer.retryTick).toBe(1);
	});

	it('returns to the facade when the window closes', () => {
		const player = createMockPlayer();
		videoPlayer.attach(player);
		videoPlayer.setReady(player);

		videoPlayer.unmount();

		expect(videoPlayer.status).toBe('idle');
		expect(videoPlayer.requested).toBe(false);
		expect(videoPlayer.player).toBeNull();
		expect(videoPlayer.isPlaying).toBe(false);
	});

	it('refreshes the playlist from the server and keeps the selection', async () => {
		videoPlayer.select(1);

		const fetchMock = vi.fn(
			() =>
				new Response(
					JSON.stringify({
						items: [
							{ videoId: 'aaaaaaaaaaa', title: 'A', channel: 'Channel', durationMs: 0 },
							{
								videoId: videoConfig.items[1].videoId,
								title: 'B',
								channel: 'Channel',
								durationMs: 0
							},
							{ videoId: 'bbbbbbbbbbb', title: 'C', channel: 'Channel', durationMs: 0 }
						]
					}),
					{ status: 200, headers: { 'content-type': 'application/json' } }
				)
		);
		vi.stubGlobal('fetch', fetchMock);

		await videoPlayer.refreshVideos();

		expect(fetchMock).toHaveBeenCalledWith('/api/videos', expect.anything());
		expect(videoPlayer.videos).toHaveLength(3);
		expect(videoPlayer.currentVideo?.videoId).toBe(videoConfig.items[1].videoId);
		expect(videoPlayer.videos[1].durationMs).toBe(videoConfig.items[1].durationMs);
	});

	it('applies durations returned by the endpoint to every row', async () => {
		const fetchMock = vi.fn(
			() =>
				new Response(
					JSON.stringify({
						items: [
							{ videoId: 'aaaaaaaaaaa', title: 'A', channel: 'Channel', durationMs: 61000 },
							{ videoId: 'bbbbbbbbbbb', title: 'B', channel: 'Channel', durationMs: 62000 },
							{ videoId: 'ccccccccccc', title: 'C', channel: 'Channel', durationMs: 63000 }
						]
					}),
					{ status: 200, headers: { 'content-type': 'application/json' } }
				)
		);
		vi.stubGlobal('fetch', fetchMock);

		await videoPlayer.refreshVideos();

		expect(videoPlayer.videos.map((video) => video.durationMs)).toEqual([61000, 62000, 63000]);
	});

	it('keeps the fallback list when the endpoint fails', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(() => new Response('nope', { status: 502 }))
		);

		await videoPlayer.refreshVideos();

		expect(videoPlayer.videos).toHaveLength(videoConfig.items.length);
		expect(videoPlayer.currentVideo?.videoId).toBe(videoConfig.items[0].videoId);
	});
});
