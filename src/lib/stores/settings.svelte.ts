import { browser } from '$app/env';

export type Wallpaper = 'teal' | 'navy' | 'black' | 'gray';

const STORAGE_KEY = 'ridwan-os-settings';

export const wallpaperColors: Record<Wallpaper, string> = {
	teal: '#008080',
	navy: '#000080',
	black: '#000000',
	gray: '#3a6ea5'
};

class SettingsStore {
	crt = $state(true);
	sound = $state(true);
	reduceMotion = $state(false);
	wallpaper = $state<Wallpaper>('teal');
	loaded = $state(false);

	load() {
		if (!browser || this.loaded) return;
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const parsed = JSON.parse(raw) as Partial<{
					crt: boolean;
					sound: boolean;
					reduceMotion: boolean;
					wallpaper: Wallpaper;
				}>;
				if (typeof parsed.crt === 'boolean') this.crt = parsed.crt;
				if (typeof parsed.sound === 'boolean') this.sound = parsed.sound;
				if (typeof parsed.reduceMotion === 'boolean') this.reduceMotion = parsed.reduceMotion;
				if (
					typeof parsed.wallpaper === 'string' &&
					Object.hasOwn(wallpaperColors, parsed.wallpaper)
				) {
					this.wallpaper = parsed.wallpaper;
				}
			}
		} catch {
			// ignore malformed storage
		}
		this.loaded = true;
	}

	save() {
		if (!browser) return;
		try {
			localStorage.setItem(
				STORAGE_KEY,
				JSON.stringify({
					crt: this.crt,
					sound: this.sound,
					reduceMotion: this.reduceMotion,
					wallpaper: this.wallpaper
				})
			);
		} catch {
			// storage may be unavailable
		}
	}

	setWallpaper(value: Wallpaper) {
		this.wallpaper = value;
		this.save();
	}

	toggleCrt() {
		this.crt = !this.crt;
		this.save();
	}

	toggleSound() {
		this.sound = !this.sound;
		this.save();
	}

	toggleReduceMotion() {
		this.reduceMotion = !this.reduceMotion;
		this.save();
	}
}

export const settings = new SettingsStore();
