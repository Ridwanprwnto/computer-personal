import { musicConfig, type MusicTrack } from '#lib/data/music';
import type { SoundCloudSound, SoundCloudWidget, WidgetProgressEvent } from '#lib/utils/soundcloud';

export type PlayerStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface PlayerTrack {
	title: string;
	artist: string;
	durationMs: number;
	permalinkUrl: string;
	artworkUrl: string | null;
}

function mapSound(sound: SoundCloudSound, index: number): PlayerTrack {
	return {
		title: sound.title?.trim() || `Track ${index + 1}`,
		artist: sound.user?.username?.trim() || 'Unknown artist',
		durationMs: typeof sound.duration === 'number' ? sound.duration : 0,
		permalinkUrl: sound.permalink_url || musicConfig.playlistUrl,
		artworkUrl: sound.artwork_url ?? null
	};
}

function mapFallback(track: MusicTrack, index: number): PlayerTrack {
	return {
		title: track.title || `Track ${index + 1}`,
		artist: track.artist || 'Unknown artist',
		durationMs: track.durationMs ?? 0,
		permalinkUrl: track.permalinkUrl || musicConfig.playlistUrl,
		artworkUrl: null
	};
}

class PlayerStore {
	status = $state<PlayerStatus>('idle');
	errorMessage = $state<string | null>(null);
	tracks = $state<PlayerTrack[]>([]);
	currentIndex = $state(0);
	isPlaying = $state(false);
	positionMs = $state(0);
	durationMs = $state(0);
	volume = $state(80);
	requested = $state(false);
	retryTick = $state(0);

	/** Non-reactive widget handle managed by SoundCloudHost. */
	widget: SoundCloudWidget | null = null;
	private pendingPlay = false;

	get currentTrack(): PlayerTrack | null {
		return this.tracks[this.currentIndex] ?? null;
	}

	get statusLabel(): string {
		switch (this.status) {
			case 'ready':
				return this.isPlaying ? 'Playing' : 'Ready';
			case 'loading':
				return 'Connecting to SoundCloud...';
			case 'error':
				return this.errorMessage ?? 'The SoundCloud player failed to start.';
			default:
				return 'Idle';
		}
	}

	ensureLoaded() {
		this.requested = true;
	}

	requestRetry() {
		this.retryTick += 1;
		this.requested = true;
	}

	attach(widget: SoundCloudWidget) {
		this.widget = widget;
		widget.setVolume(this.volume);
	}

	detach(widget: SoundCloudWidget | null) {
		if (widget && this.widget === widget) this.widget = null;
	}

	beginLoading() {
		this.status = 'loading';
		this.errorMessage = null;
	}

	setReady(sounds: SoundCloudSound[], durationMs: number) {
		const mapped = sounds.map(mapSound);
		this.tracks = mapped.length > 0 ? mapped : musicConfig.fallbackTracks.map(mapFallback);
		this.currentIndex = 0;
		this.durationMs = durationMs || this.tracks[0]?.durationMs || 0;
		this.positionMs = 0;
		this.isPlaying = false;
		this.status = 'ready';
		this.errorMessage = null;

		if (this.pendingPlay) {
			this.pendingPlay = false;
			this.play();
		}
	}

	fail(message: string) {
		this.status = 'error';
		this.errorMessage = message;
		this.isPlaying = false;
	}

	play() {
		if (this.status === 'idle' || this.status === 'loading') {
			this.pendingPlay = true;
			return;
		}
		if (this.status !== 'ready' || !this.widget) return;
		this.widget.play();
	}

	pause() {
		this.widget?.pause();
	}

	toggle() {
		if (this.isPlaying) this.pause();
		else this.play();
	}

	toggleFromTray() {
		this.ensureLoaded();
		this.toggle();
	}

	stop() {
		if (!this.widget) return;
		this.widget.pause();
		this.widget.seekTo(0);
		this.positionMs = 0;
		this.isPlaying = false;
	}

	next() {
		this.widget?.next();
	}

	prev() {
		this.widget?.prev();
	}

	select(index: number) {
		if (index < 0 || index >= this.tracks.length || !this.widget) return;
		this.currentIndex = index;
		this.positionMs = 0;
		this.durationMs = this.tracks[index].durationMs || this.durationMs;
		this.widget.skip(index);
		this.widget.play();
	}

	seek(positionMs: number) {
		if (!this.widget || this.status !== 'ready') return;
		const clamped = Math.max(0, Math.min(positionMs, this.durationMs || positionMs));
		this.positionMs = clamped;
		this.widget.seekTo(clamped);
	}

	setVolume(value: number) {
		const clamped = Math.max(0, Math.min(100, Math.round(value)));
		this.volume = clamped;
		this.widget?.setVolume(clamped);
	}

	handlePlay() {
		this.isPlaying = true;
		this.syncCurrentIndex();
	}

	handlePause() {
		this.isPlaying = false;
	}

	handleFinish() {
		// The widget advances playlists on its own; only the last track stops here.
		if (this.currentIndex >= this.tracks.length - 1) {
			this.isPlaying = false;
			this.positionMs = this.durationMs;
		}
	}

	handleProgress(data?: WidgetProgressEvent) {
		if (typeof data?.currentPosition === 'number') {
			this.positionMs = data.currentPosition;
		} else if (typeof data?.relativePosition === 'number' && this.durationMs > 0) {
			this.positionMs = data.relativePosition * this.durationMs;
		}
	}

	private syncCurrentIndex() {
		const widget = this.widget;
		if (!widget) return;
		widget.getCurrentSoundIndex((index) => {
			if (
				Number.isFinite(index) &&
				index >= 0 &&
				index < this.tracks.length &&
				index !== this.currentIndex
			) {
				this.currentIndex = index;
				this.positionMs = 0;
				this.durationMs = this.tracks[index].durationMs || this.durationMs;
			}
		});
	}

	reset() {
		this.status = 'idle';
		this.errorMessage = null;
		this.tracks = [];
		this.currentIndex = 0;
		this.isPlaying = false;
		this.positionMs = 0;
		this.durationMs = 0;
		this.volume = 80;
		this.requested = false;
		this.retryTick = 0;
		this.widget = null;
		this.pendingPlay = false;
	}
}

export const player = new PlayerStore();
