import { browser } from '$app/env';
import { appendHistory } from '#lib/data/terminal';

const STORAGE_KEY = 'ridwan-os-terminal';

interface StoredTerminal {
	history?: unknown;
}

class TerminalStore {
	history = $state<string[]>([]);
	loaded = $state(false);

	load() {
		if (!browser || this.loaded) return;

		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const parsed = JSON.parse(raw) as StoredTerminal;
				if (Array.isArray(parsed.history)) {
					this.history = parsed.history
						.filter((item): item is string => typeof item === 'string')
						.slice(-50);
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
			localStorage.setItem(STORAGE_KEY, JSON.stringify({ history: this.history }));
		} catch {
			// storage may be unavailable
		}
	}

	record(command: string) {
		this.history = appendHistory(this.history, command);
		this.save();
	}
}

export const terminalStore = new TerminalStore();
