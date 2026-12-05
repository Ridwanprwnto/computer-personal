import { browser } from '$app/env';
import {
	ACHIEVEMENTS_VERSION,
	getAchievement,
	sanitizeAchievements,
	type Achievement,
	type AchievementId
} from '#lib/utils/achievements';
import { playSound } from '#lib/utils/sounds';

const STORAGE_KEY = 'ridwan-os-achievements';
const COLLECTOR_TARGET = 5;
const TERMINAL_TARGET = 5;

class AchievementsStore {
	unlocked = $state<Record<string, string>>({});
	seenApps = $state<string[]>([]);
	termCommands = $state(0);
	/** Queue of achievements waiting to be shown as a toast. */
	toasts = $state<Achievement[]>([]);
	loaded = $state(false);

	load() {
		if (!browser || this.loaded) return;
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const stored = sanitizeAchievements(JSON.parse(raw));
				this.unlocked = stored.unlocked;
				this.seenApps = stored.seenApps;
				this.termCommands = stored.termCommands;
			}
		} catch {
			// malformed storage: start fresh
		}
		this.loaded = true;
	}

	save() {
		if (!browser) return;
		try {
			localStorage.setItem(
				STORAGE_KEY,
				JSON.stringify({
					version: ACHIEVEMENTS_VERSION,
					unlocked: this.unlocked,
					seenApps: this.seenApps,
					termCommands: this.termCommands
				})
			);
		} catch {
			// storage may be unavailable
		}
	}

	isUnlocked(id: AchievementId): boolean {
		return Object.hasOwn(this.unlocked, id);
	}

	/** Unlocks an achievement once; queues a toast and returns whether it was new. */
	unlock(id: AchievementId): boolean {
		if (this.isUnlocked(id)) return false;
		this.unlocked = { ...this.unlocked, [id]: new Date().toISOString() };
		this.save();

		const achievement = getAchievement(id);
		if (achievement) {
			this.toasts = [...this.toasts, achievement];
			playSound('bonus');
		}
		return true;
	}

	/** Records that a program window was opened; unlocks `collector` at five. */
	noteApp(id: string) {
		if (this.seenApps.includes(id)) return;
		this.seenApps = [...this.seenApps, id];
		this.save();
		if (this.seenApps.length >= COLLECTOR_TARGET) this.unlock('collector');
	}

	/** Records one terminal command; unlocks `terminal-hacker` at five. */
	noteCommand() {
		this.termCommands += 1;
		this.save();
		if (this.termCommands >= TERMINAL_TARGET) this.unlock('terminal-hacker');
	}

	dismissToast() {
		this.toasts = this.toasts.slice(1);
	}
}

export const achievementsStore = new AchievementsStore();
