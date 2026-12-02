import { videoConfig, type VideoItem } from '#lib/data/videos';
import { playerStates, type YouTubePlayer, type YouTubePlayerState } from '#lib/utils/youtube';

export type VideoPlayerStatus = 'idle' | 'loading' | 'ready' | 'error';

/** How long a user seek keeps its target before polling may take over again. */
const SEEK_LOCK_MS = 2500;
/** How close the player head must get to the seek target to release the lock. */
const SEEK_TOLERANCE_MS = 1500;

class VideoPlayerStore {
	status = $state<VideoPlayerStatus>('idle');
	errorMessage = $state<string | null>(null);
	videos = $state<VideoItem[]>(videoConfig.items);
	currentIndex = $state(0);
	isPlaying = $state(false);
	positionMs = $state(0);
	durationMs = $state(videoConfig.items[0]?.durationMs ?? 0);
	volume = $state(80);
	requested = $state(false);
	retryTick = $state(0);

	/** Non-reactive player handle managed by VideoPlayerApp. */
	player: YouTubePlayer | null = null;
	private pendingPlay = false;

	/**
	 * Seek lock. `seekTo` is asynchronous, so the next poll would read the
	 * pre-seek time and snap the progress bar back. Keep the requested target
	 * visible until the player reports a matching position (or we time out).
	 */
	private seekTarget: number | null = null;
	private seekDeadline = 0;

	get currentVideo(): VideoItem | null {
		return this.videos[this.currentIndex] ?? null;
	}

	get statusLabel(): string {
		switch (this.status) {
			case 'ready':
				return this.isPlaying ? 'Playing' : 'Ready';
			case 'loading':
				return 'Connecting to YouTube...';
			case 'error':
				return this.errorMessage ?? 'The YouTube player failed to start.';
			default:
				return 'Ready — press Play to load the video';
		}
	}

	/**
	 * Starts the click-to-load flow. Nothing is requested from YouTube until
	 * this runs, so the facade stays completely private.
	 */
	play() {
		if (this.status === 'error') {
			this.requestRetry();
			this.pendingPlay = true;
			return;
		}
		if (this.status === 'idle') {
			this.requested = true;
			this.beginLoading();
			return;
		}
		if (this.status === 'loading') {
			this.pendingPlay = true;
			return;
		}
		this.player?.playVideo();
	}

	pause() {
		this.player?.pauseVideo();
	}

	toggle() {
		if (this.isPlaying) this.pause();
		else this.play();
	}

	stop() {
		if (!this.player || this.status !== 'ready') return;
		this.player.stopVideo();
		this.player.seekTo(0, true);
		this.positionMs = 0;
		this.isPlaying = false;
		this.clearSeekLock();
	}

	next() {
		this.moveBy(1);
	}

	prev() {
		this.moveBy(-1);
	}

	select(index: number) {
		if (index < 0 || index >= this.videos.length || index === this.currentIndex) return;

		this.currentIndex = index;
		this.positionMs = 0;
		this.durationMs = this.videos[index].durationMs;
		this.clearSeekLock();

		if (this.status === 'ready' && this.player) {
			this.player.playVideoAt(index);
		} else if (this.status === 'loading') {
			this.pendingPlay = true;
		}
	}

	seek(positionMs: number) {
		if (!this.player || this.status !== 'ready') return;
		const clamped = Math.max(0, Math.min(positionMs, this.durationMs || positionMs));
		this.positionMs = clamped;
		this.seekTarget = clamped;
		this.seekDeadline = Date.now() + SEEK_LOCK_MS;
		this.player.seekTo(clamped / 1000, true);
	}

	setVolume(value: number) {
		const clamped = Math.max(0, Math.min(100, Math.round(value)));
		this.volume = clamped;
		this.player?.setVolume(clamped);
	}

	requestRetry() {
		this.retryTick += 1;
		this.requested = true;
	}

	beginLoading() {
		this.status = 'loading';
		this.errorMessage = null;
	}

	attach(player: YouTubePlayer) {
		this.player = player;
		player.setVolume(this.volume);
	}

	detach(player: YouTubePlayer | null) {
		if (player && this.player === player) this.player = null;
	}

	setReady(player: YouTubePlayer) {
		player.cuePlaylist(
			this.videos.map((video) => video.videoId),
			this.currentIndex
		);

		this.status = 'ready';
		this.errorMessage = null;
		this.positionMs = 0;
		this.durationMs = this.videos[this.currentIndex]?.durationMs ?? 0;

		if (this.pendingPlay) {
			this.pendingPlay = false;
			player.playVideo();
		}
	}

	fail(message: string) {
		this.status = 'error';
		this.errorMessage = message;
		this.isPlaying = false;
		this.pendingPlay = false;
	}

	handleStateChange(state: YouTubePlayerState) {
		switch (state) {
			case playerStates.playing:
				this.isPlaying = true;
				this.syncFromPlayer();
				break;
			case playerStates.paused:
			case playerStates.cued:
				this.isPlaying = false;
				break;
			case playerStates.ended:
				this.isPlaying = false;
				this.positionMs = this.durationMs;
				this.syncIndex();
				this.clearSeekLock();
				break;
			case playerStates.buffering:
				break;
			default:
				break;
		}
	}

	/**
	 * The IFrame API has no progress event, so the app polls this. It is the
	 * source of truth for the playhead: never gated on the player state, because
	 * some embeds report a stale state while the head keeps moving.
	 */
	syncFromPlayer() {
		const player = this.player;
		if (!player || this.status !== 'ready') return;

		let current: number;
		let duration: number;
		try {
			current = Math.round(player.getCurrentTime() * 1000);
			duration = player.getDuration();
		} catch {
			return;
		}

		// The IFrame API spells this `getPlayerState`; a missing or throwing
		// getter must not freeze the playhead.
		let state: YouTubePlayerState | undefined;
		try {
			state = player.getPlayerState();
		} catch {
			state = undefined;
		}

		const advanced = current > this.positionMs;
		if (state === playerStates.playing || state === playerStates.buffering) {
			this.isPlaying = true;
		} else if (
			state === playerStates.paused ||
			state === playerStates.cued ||
			state === playerStates.ended
		) {
			this.isPlaying = false;
		} else if (advanced) {
			// An unknown state with a moving head still means playback.
			this.isPlaying = true;
		}

		if (duration > 0) this.durationMs = Math.round(duration * 1000);

		// A seek is still settling: keep the requested target on the bar instead
		// of snapping back to the pre-seek position.
		if (this.seekTarget !== null) {
			const reached = Math.abs(current - this.seekTarget) <= SEEK_TOLERANCE_MS;
			if (!reached && Date.now() < this.seekDeadline) return;
			this.seekTarget = null;
		}

		this.positionMs = current;
	}

	private clearSeekLock() {
		this.seekTarget = null;
		this.seekDeadline = 0;
	}

	/**
	 * Follows the playlist only when the player reports a finished video.
	 * Reading the index on every poll used to snap the playhead back to zero.
	 */
	private syncIndex() {
		const player = this.player;
		if (!player) return;

		let videoId: string | undefined;
		try {
			videoId = player.getVideoData().video_id;
		} catch {
			return;
		}

		const index = this.videos.findIndex((video) => video.videoId === videoId);
		if (index >= 0 && index !== this.currentIndex) {
			this.currentIndex = index;
			this.durationMs = this.videos[index].durationMs;
		}
	}

	private moveBy(step: number) {
		const target = this.currentIndex + step;
		if (target < 0 || target >= this.videos.length) return;

		if (this.status === 'ready' && this.player) {
			this.player.playVideoAt(target);
			this.currentIndex = target;
			this.positionMs = 0;
			this.durationMs = this.videos[target].durationMs;
			this.clearSeekLock();
			return;
		}

		this.select(target);
	}

	/** Called when the window closes: the player is destroyed with the app. */
	unmount() {
		this.player = null;
		this.requested = false;
		this.retryTick = 0;
		this.status = 'idle';
		this.errorMessage = null;
		this.isPlaying = false;
		this.currentIndex = 0;
		this.positionMs = 0;
		this.durationMs = this.videos[0]?.durationMs ?? 0;
		this.pendingPlay = false;
		this.clearSeekLock();
	}
}

export const videoPlayer = new VideoPlayerStore();
