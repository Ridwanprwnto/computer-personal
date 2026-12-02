import { browser } from '$app/env';

const SCRIPT_URL = 'https://www.youtube.com/iframe_api';

/** Privacy enhanced host: embedded views do not personalise the viewer's YouTube experience. */
export const NO_COOKIE_HOST = 'https://www.youtube-nocookie.com';

export type YouTubePlayerState = -1 | 0 | 1 | 2 | 3 | 5;

export const playerStates = {
	unstarted: -1,
	ended: 0,
	playing: 1,
	paused: 2,
	buffering: 3,
	cued: 5
} as const;

export interface YouTubePlayerVars {
	autoplay?: 0 | 1;
	controls?: 0 | 1;
	enablejsapi?: 0 | 1;
	fs?: 0 | 1;
	iv_load_policy?: 1 | 3;
	origin?: string;
	playsinline?: 0 | 1;
	rel?: 0 | 1;
}

export interface YouTubeVideoData {
	video_id?: string;
	title?: string;
	author?: string;
}

export interface YouTubePlayer {
	playVideo(): void;
	pauseVideo(): void;
	stopVideo(): void;
	seekTo(seconds: number, allowSeekAhead: boolean): void;
	setVolume(volume: number): void;
	getVolume(): number;
	getDuration(): number;
	getCurrentTime(): number;
	getPlayerState(): YouTubePlayerState;
	getPlaylist(): string[];
	getPlaylistIndex(): number;
	getVideoData(): YouTubeVideoData;
	loadVideoById(videoId: string, startSeconds?: number): void;
	cueVideoById(videoId: string, startSeconds?: number): void;
	playVideoAt(index: number): void;
	cuePlaylist(playlist: string | string[], index?: number, startSeconds?: number): void;
	loadPlaylist(playlist: string | string[], index?: number, startSeconds?: number): void;
	destroy(): void;
}

interface YouTubePlayerEvent<T> {
	data: T;
	target: YouTubePlayer;
}

export interface YouTubePlayerOptions {
	height?: string | number;
	width?: string | number;
	videoId?: string;
	/** Defaults to youtube.com; pass NO_COOKIE_HOST for privacy enhanced embeds. */
	host?: string;
	playerVars?: YouTubePlayerVars;
	events?: {
		onReady?: (event: YouTubePlayerEvent<void>) => void;
		onStateChange?: (event: YouTubePlayerEvent<YouTubePlayerState>) => void;
		onError?: (event: YouTubePlayerEvent<number>) => void;
	};
}

interface YouTubeGlobal {
	YT?: {
		Player: new (element: HTMLElement | string, options: YouTubePlayerOptions) => YouTubePlayer;
	};
}

let sdkPromise: Promise<void> | null = null;

function hasApi(): boolean {
	return typeof (window as YouTubeGlobal).YT?.Player === 'function';
}

/**
 * Loads the IFrame Player API once. The script is only requested when the
 * viewer presses Play, so nothing is fetched from Google while the facade
 * is on screen.
 */
export function loadYouTubeApi(): Promise<void> {
	if (!browser) return Promise.reject(new Error('YouTube API requires a browser environment'));
	if (sdkPromise) return sdkPromise;

	sdkPromise = new Promise<void>((resolve, reject) => {
		let poll = 0;
		let timer = 0;

		const fail = (message: string) => {
			window.clearInterval(poll);
			window.clearTimeout(timer);
			sdkPromise = null;
			reject(new Error(message));
		};

		if (hasApi()) {
			resolve();
			return;
		}

		timer = window.setTimeout(() => fail('The YouTube player timed out while loading.'), 15000);
		poll = window.setInterval(() => {
			if (!hasApi()) return;
			window.clearInterval(poll);
			window.clearTimeout(timer);
			resolve();
		}, 50);

		const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_URL}"]`);
		if (existing) return;

		const script = document.createElement('script');
		script.src = SCRIPT_URL;
		script.async = true;
		script.addEventListener('error', () => fail('Unable to load the YouTube player.'), {
			once: true
		});
		document.head.appendChild(script);
	});

	return sdkPromise;
}

export function buildPlayerVars(origin?: string): YouTubePlayerVars {
	const vars: YouTubePlayerVars = {
		controls: 0,
		enablejsapi: 1,
		fs: 1,
		iv_load_policy: 3,
		playsinline: 1,
		rel: 0
	};
	if (origin) vars.origin = origin;
	return vars;
}

export function createPlayer(element: HTMLElement, options: YouTubePlayerOptions): YouTubePlayer {
	const Player = (window as YouTubeGlobal).YT?.Player;
	if (typeof Player !== 'function') throw new Error('YouTube player API is not available');
	return new Player(element, options);
}

/**
 * Creates the player and resolves once `onReady` fires. Errors raised before
 * the player is ready reject the promise instead of resolving.
 */
export function createPlayerAndWait(
	element: HTMLElement,
	options: YouTubePlayerOptions,
	timeoutMs = 15000
): Promise<YouTubePlayer> {
	return new Promise<YouTubePlayer>((resolve, reject) => {
		let settled = false;
		const timer = window.setTimeout(() => {
			if (settled) return;
			settled = true;
			reject(new Error('The YouTube player timed out while loading.'));
		}, timeoutMs);

		const finish = (action: () => void) => {
			if (settled) return;
			settled = true;
			window.clearTimeout(timer);
			action();
		};

		createPlayer(element, {
			...options,
			events: {
				...options.events,
				onReady: (event) => {
					options.events?.onReady?.(event);
					finish(() => resolve(event.target));
				},
				onError: (event) => {
					options.events?.onError?.(event);
					finish(() => reject(new Error(youtubeErrorMessage(event.data))));
				}
			}
		});
	});
}

export function youtubeErrorMessage(code: number): string {
	switch (code) {
		case 2:
			return 'The video request was invalid.';
		case 5:
			return 'The video cannot be played by the HTML5 player.';
		case 100:
			return 'The video was not found or is private.';
		case 101:
		case 150:
			return 'The video owner has disabled embedding. Watch it on YouTube instead.';
		default:
			return 'The YouTube player reported an error.';
	}
}

/** Embedding is turned off by the uploader; the player cannot show it at all. */
export function isEmbeddingDisabled(code: number): boolean {
	return code === 101 || code === 150;
}
