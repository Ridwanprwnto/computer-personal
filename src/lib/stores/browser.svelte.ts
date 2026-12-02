import { browser } from '$app/env';
import {
	mergeHistory,
	toggleFavorite,
	type GuestbookEntry,
	type WebFavorite,
	type WebHistoryEntry
} from '#lib/data/web';

const STORAGE_KEY = 'ridwan-os-browser';

interface StoredBrowser {
	favorites?: WebFavorite[];
	history?: WebHistoryEntry[];
	guestbook?: GuestbookEntry[];
}

function sanitizeFavorites(value: unknown): WebFavorite[] {
	if (!Array.isArray(value)) return [];
	return value
		.filter(
			(item): item is WebFavorite =>
				typeof item === 'object' &&
				item !== null &&
				typeof (item as WebFavorite).address === 'string' &&
				typeof (item as WebFavorite).title === 'string'
		)
		.slice(0, 40);
}

function sanitizeHistory(value: unknown): WebHistoryEntry[] {
	if (!Array.isArray(value)) return [];
	return value
		.filter(
			(item): item is WebHistoryEntry =>
				typeof item === 'object' &&
				item !== null &&
				typeof (item as WebHistoryEntry).address === 'string' &&
				typeof (item as WebHistoryEntry).title === 'string'
		)
		.slice(0, 20);
}

function sanitizeGuestbook(value: unknown): GuestbookEntry[] {
	if (!Array.isArray(value)) return [];
	return value
		.filter(
			(item): item is GuestbookEntry =>
				typeof item === 'object' &&
				item !== null &&
				typeof (item as GuestbookEntry).name === 'string' &&
				typeof (item as GuestbookEntry).message === 'string'
		)
		.slice(0, 50);
}

class BrowserStore {
	favorites = $state<WebFavorite[]>([]);
	history = $state<WebHistoryEntry[]>([]);
	guestbook = $state<GuestbookEntry[]>([]);
	pendingUrl = $state<string | null>(null);
	loaded = $state(false);

	load() {
		if (!browser || this.loaded) return;
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const parsed = JSON.parse(raw) as StoredBrowser;
				this.favorites = sanitizeFavorites(parsed.favorites);
				this.history = sanitizeHistory(parsed.history);
				this.guestbook = sanitizeGuestbook(parsed.guestbook);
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
					favorites: this.favorites,
					history: this.history,
					guestbook: this.guestbook
				})
			);
		} catch {
			// storage may be unavailable
		}
	}

	requestUrl(url: string) {
		this.pendingUrl = url;
	}

	consumePendingUrl(): string | null {
		const url = this.pendingUrl;
		this.pendingUrl = null;
		return url;
	}

	recordVisit(entry: WebFavorite) {
		this.history = mergeHistory(this.history, { ...entry, visitedAt: Date.now() });
		this.save();
	}

	addFavorite(entry: WebFavorite) {
		this.favorites = toggleFavorite(this.favorites, entry);
		this.save();
	}

	isFavorite(address: string): boolean {
		return this.favorites.some((item) => item.address === address);
	}

	signGuestbook(name: string, message: string) {
		const trimmedName = name.trim();
		const trimmedMessage = message.trim();
		if (!trimmedName || !trimmedMessage) return false;
		this.guestbook = [
			{
				name: trimmedName.slice(0, 40),
				message: trimmedMessage.slice(0, 300),
				createdAt: Date.now()
			},
			...this.guestbook
		].slice(0, 50);
		this.save();
		return true;
	}
}

export const browserStore = new BrowserStore();
