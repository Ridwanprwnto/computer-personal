import { browser } from '$app/env';

const SCRIPT_URL = 'https://w.soundcloud.com/player/api.js';

export interface SoundCloudSound {
	id?: number | string;
	title?: string;
	duration?: number;
	permalink_url?: string;
	artwork_url?: string | null;
	user?: { username?: string };
}

export interface WidgetProgressEvent {
	currentPosition?: number;
	relativePosition?: number;
	loadedProgress?: number;
}

export interface SoundCloudWidget {
	bind(event: string, listener: (data?: WidgetProgressEvent) => void): void;
	unbind(event: string, listener: (data?: WidgetProgressEvent) => void): void;
	play(): void;
	pause(): void;
	toggle(): void;
	next(): void;
	prev(): void;
	skip(index: number): void;
	seekTo(positionMs: number): void;
	setVolume(volume: number): void;
	getVolume(callback: (volume: number) => void): void;
	getDuration(callback: (durationMs: number) => void): void;
	getPosition(callback: (positionMs: number) => void): void;
	getSounds(callback: (sounds: SoundCloudSound[]) => void): void;
	getCurrentSound(callback: (sound: SoundCloudSound) => void): void;
	getCurrentSoundIndex(callback: (index: number) => void): void;
	isPaused(callback: (paused: boolean) => void): void;
	load(url: string, options?: Record<string, string | boolean>): void;
}

/**
 * Exact event names emitted by the widget, mirroring `SC.Widget.Events`
 * inside `w.soundcloud.com/player/api.js` (progress events are camelCase).
 */
export const widgetEvents = {
	ready: 'ready',
	loadProgress: 'loadProgress',
	play: 'play',
	pause: 'pause',
	finish: 'finish',
	playProgress: 'playProgress',
	seek: 'seek',
	error: 'error'
} as const;

interface SoundCloudGlobal {
	SC?: { Widget: (target: HTMLIFrameElement | string) => SoundCloudWidget };
}

let sdkPromise: Promise<void> | null = null;

function hasSdk(): boolean {
	return typeof (window as SoundCloudGlobal).SC?.Widget === 'function';
}

export function loadSoundCloudSdk(): Promise<void> {
	if (!browser) return Promise.reject(new Error('SoundCloud SDK requires a browser environment'));
	if (sdkPromise) return sdkPromise;

	sdkPromise = new Promise<void>((resolve, reject) => {
		const fail = (message: string) => {
			sdkPromise = null;
			reject(new Error(message));
		};

		const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_URL}"]`);
		if (existing) {
			if (hasSdk()) {
				resolve();
				return;
			}
			existing.addEventListener('load', () => resolve(), { once: true });
			existing.addEventListener('error', () => fail('Unable to load the SoundCloud player.'), {
				once: true
			});
			return;
		}

		const script = document.createElement('script');
		script.src = SCRIPT_URL;
		script.async = true;
		script.addEventListener(
			'load',
			() => {
				if (hasSdk()) resolve();
				else fail('SoundCloud player loaded without the expected API.');
			},
			{ once: true }
		);
		script.addEventListener('error', () => fail('Unable to load the SoundCloud player.'), {
			once: true
		});
		document.head.appendChild(script);
	});

	return sdkPromise;
}

export function createWidget(iframe: HTMLIFrameElement): SoundCloudWidget {
	const create = (window as SoundCloudGlobal).SC?.Widget;
	if (typeof create !== 'function') throw new Error('SoundCloud player API is not available');
	return create(iframe);
}

export function buildEmbedUrl(playlistUrl: string): string {
	const params = new URLSearchParams({
		url: playlistUrl,
		auto_play: 'false',
		visual: 'false',
		show_artwork: 'false',
		show_user: 'false',
		show_reposts: 'false',
		show_comments: 'false',
		hide_related: 'true'
	});
	return `https://w.soundcloud.com/player/?${params.toString()}`;
}

export function waitForReady(widget: SoundCloudWidget, timeoutMs = 15000): Promise<void> {
	return new Promise<void>((resolve, reject) => {
		const onReady = () => {
			window.clearTimeout(timer);
			widget.unbind(widgetEvents.ready, onReady);
			resolve();
		};
		const timer = window.setTimeout(() => {
			widget.unbind(widgetEvents.ready, onReady);
			reject(new Error('The SoundCloud player timed out while loading.'));
		}, timeoutMs);
		widget.bind(widgetEvents.ready, onReady);
	});
}

function delay(ms: number): Promise<void> {
	return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function readWithTimeout<T>(
	read: (callback: (value: T) => void) => void,
	isUsable: (value: T) => boolean,
	timeoutMs = 2000
): Promise<T | null> {
	return new Promise((resolve) => {
		let settled = false;
		const finish = (value: T | null) => {
			if (settled) return;
			settled = true;
			window.clearTimeout(timer);
			resolve(value);
		};
		const timer = window.setTimeout(() => finish(null), timeoutMs);
		read((value) => finish(isUsable(value) ? value : null));
	});
}

function hasTitle(sound: SoundCloudSound): boolean {
	return typeof sound.title === 'string' && sound.title.trim().length > 0;
}

/**
 * Right after READY the widget answers with an array whose trailing entries
 * still lack metadata, so keep polling until every sound has a title while
 * keeping the best non-empty result as a fallback.
 */
export async function readSounds(
	widget: SoundCloudWidget,
	attempts = 12
): Promise<SoundCloudSound[]> {
	let best: SoundCloudSound[] = [];
	for (let attempt = 0; attempt < attempts; attempt++) {
		const sounds = await readWithTimeout<SoundCloudSound[]>(
			(callback) => widget.getSounds(callback),
			(value) => Array.isArray(value) && value.length > 0
		);
		if (sounds) {
			best = sounds;
			if (sounds.every(hasTitle)) return sounds;
		}
		await delay(250);
	}
	return best;
}

export function readDuration(widget: SoundCloudWidget): Promise<number> {
	return new Promise((resolve) => {
		widget.getDuration((durationMs) => resolve(Number.isFinite(durationMs) ? durationMs : 0));
	});
}
