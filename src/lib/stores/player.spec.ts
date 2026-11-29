import { beforeEach, describe, expect, it, vi } from 'vitest';
import { player } from './player.svelte';
import { musicConfig } from '#lib/data/music';
import type { SoundCloudSound, SoundCloudWidget, WidgetProgressEvent } from '#lib/utils/soundcloud';

function createMockWidget(): SoundCloudWidget {
	const listeners = new Map<string, Array<(data?: WidgetProgressEvent) => void>>();

	return {
		bind: vi.fn((event: string, listener: (data?: WidgetProgressEvent) => void) => {
			const list = listeners.get(event) ?? [];
			list.push(listener);
			listeners.set(event, list);
		}),
		unbind: vi.fn((event: string, listener: (data?: WidgetProgressEvent) => void) => {
			const list = listeners.get(event) ?? [];
			listeners.set(
				event,
				list.filter((entry) => entry !== listener)
			);
		}),
		play: vi.fn(),
		pause: vi.fn(),
		toggle: vi.fn(),
		next: vi.fn(),
		prev: vi.fn(),
		skip: vi.fn(),
		seekTo: vi.fn(),
		setVolume: vi.fn(),
		getVolume: vi.fn((callback: (volume: number) => void) => callback(80)),
		getDuration: vi.fn((callback: (durationMs: number) => void) => callback(180000)),
		getPosition: vi.fn((callback: (positionMs: number) => void) => callback(0)),
		getSounds: vi.fn((callback: (sounds: SoundCloudSound[]) => void) => callback([])),
		getCurrentSound: vi.fn((callback: (sound: SoundCloudSound) => void) =>
			callback({ title: 'Track' })
		),
		getCurrentSoundIndex: vi.fn((callback: (index: number) => void) => callback(0)),
		isPaused: vi.fn((callback: (paused: boolean) => void) => callback(true)),
		load: vi.fn()
	};
}

describe('player store', () => {
	beforeEach(() => {
		player.reset();
	});

	it('starts idle without tracks', () => {
		expect(player.status).toBe('idle');
		expect(player.tracks).toHaveLength(0);
		expect(player.currentTrack).toBeNull();
		expect(player.isPlaying).toBe(false);
	});

	it('maps widget sounds into playlist tracks', () => {
		const sounds: SoundCloudSound[] = [
			{
				title: 'Song A',
				duration: 120000,
				permalink_url: 'https://soundcloud.com/example/song-a',
				artwork_url: null,
				user: { username: 'DJ Example' }
			},
			{
				title: 'Song B',
				duration: 95000,
				permalink_url: 'https://soundcloud.com/example/song-b',
				user: { username: 'DJ Example' }
			}
		];

		player.setReady(sounds, 120000);

		expect(player.status).toBe('ready');
		expect(player.tracks).toHaveLength(2);
		expect(player.tracks[0]).toMatchObject({
			title: 'Song A',
			artist: 'DJ Example',
			durationMs: 120000,
			permalinkUrl: 'https://soundcloud.com/example/song-a'
		});
		expect(player.currentTrack?.title).toBe('Song A');
		expect(player.durationMs).toBe(120000);
	});

	it('falls back to static tracks when the widget returns no sounds', () => {
		player.setReady([], 0);

		expect(player.status).toBe('ready');
		expect(player.tracks).toHaveLength(musicConfig.fallbackTracks.length);
		expect(player.tracks[0].title).toBe(musicConfig.fallbackTracks[0].title);
		expect(player.tracks[0].artist).toBe(musicConfig.fallbackTracks[0].artist);
	});

	it('defers playback until the widget is ready', () => {
		player.play();
		expect(player.isPlaying).toBe(false);

		const widget = createMockWidget();
		player.attach(widget);
		player.setReady([{ title: 'Song A' }], 1000);

		expect(widget.play).toHaveBeenCalledTimes(1);

		player.handlePlay();
		expect(player.isPlaying).toBe(true);
	});

	it('clamps volume to the widget range', () => {
		const widget = createMockWidget();
		player.attach(widget);

		player.setVolume(150);
		expect(player.volume).toBe(100);
		expect(widget.setVolume).toHaveBeenLastCalledWith(100);

		player.setVolume(-5);
		expect(player.volume).toBe(0);
		expect(widget.setVolume).toHaveBeenLastCalledWith(0);
	});

	it('selects and plays a playlist entry', () => {
		player.setReady([{ title: 'Song A' }, { title: 'Song B' }], 2000);
		const widget = createMockWidget();
		player.attach(widget);

		player.select(1);

		expect(widget.skip).toHaveBeenCalledWith(1);
		expect(widget.play).toHaveBeenCalledTimes(1);
		expect(player.currentIndex).toBe(1);
		expect(player.durationMs).toBe(2000);
	});

	it('keeps playing after a mid-playlist finish and stops on the last track', () => {
		player.setReady([{ title: 'Song A' }, { title: 'Song B' }], 2000);
		player.handlePlay();
		expect(player.isPlaying).toBe(true);

		player.handleFinish();
		expect(player.isPlaying).toBe(true);

		player.currentIndex = 1;
		player.handleFinish();
		expect(player.isPlaying).toBe(false);
		expect(player.positionMs).toBe(2000);
	});

	it('tracks progress from widget events', () => {
		player.setReady([{ title: 'Song A' }], 10000);

		player.handleProgress({ currentPosition: 4200 });
		expect(player.positionMs).toBe(4200);

		player.handleProgress({ relativePosition: 0.5 });
		expect(player.positionMs).toBe(5000);
	});

	it('syncs the current index when the widget changes track', () => {
		player.setReady([{ title: 'Song A' }, { title: 'Song B' }], 2000);
		const widget = createMockWidget();
		widget.getCurrentSoundIndex = vi.fn((callback: (index: number) => void) => callback(1));
		player.attach(widget);

		player.handlePlay();

		expect(player.currentIndex).toBe(1);
		expect(player.positionMs).toBe(0);
	});

	it('marks the player as failed and ignores playback commands', () => {
		const widget = createMockWidget();
		player.attach(widget);
		player.fail('boom');

		expect(player.status).toBe('error');
		expect(player.statusLabel).toBe('boom');

		player.play();
		expect(widget.play).not.toHaveBeenCalled();
	});

	it('requests a reload after a failure', () => {
		player.fail('boom');
		expect(player.retryTick).toBe(0);

		player.requestRetry();

		expect(player.retryTick).toBe(1);
		expect(player.requested).toBe(true);
		expect(player.status).toBe('error');
	});
});
