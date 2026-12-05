import type { IconName } from '#lib/components/ui/icons';

export type AchievementId =
	| 'first-boot'
	| 'night-owl'
	| 'explorer'
	| 'collector'
	| 'terminal-hacker'
	| 'gamer'
	| 'reader'
	| 'decorator'
	| 'artist'
	| 'secret';

export interface Achievement {
	id: AchievementId;
	title: string;
	description: string;
	icon: IconName;
	hidden?: boolean;
}

export const ACHIEVEMENTS: readonly Achievement[] = [
	{
		id: 'first-boot',
		title: 'Hello, world',
		description: 'Boot Ridwan OS 95 for the first time.',
		icon: 'start'
	},
	{
		id: 'night-owl',
		title: 'Night owl',
		description: 'Visit the desktop between midnight and 5 AM.',
		icon: 'history',
		hidden: true
	},
	{
		id: 'explorer',
		title: 'Explorer',
		description: 'Open My Computer.',
		icon: 'computer'
	},
	{
		id: 'collector',
		title: 'Power user',
		description: 'Open five different programs.',
		icon: 'settings'
	},
	{
		id: 'terminal-hacker',
		title: 'Hacker',
		description: 'Run five commands in the MS-DOS Prompt.',
		icon: 'terminal'
	},
	{
		id: 'gamer',
		title: 'Gamer',
		description: 'Record a score in any game.',
		icon: 'gamepad'
	},
	{
		id: 'reader',
		title: 'Bookworm',
		description: 'Read a blog post.',
		icon: 'blog'
	},
	{
		id: 'decorator',
		title: 'Decorator',
		description: 'Change the desktop wallpaper.',
		icon: 'display'
	},
	{
		id: 'artist',
		title: 'Artist',
		description: 'Open Paint.',
		icon: 'paint'
	},
	{
		id: 'secret',
		title: 'Area 51',
		description: 'Find the hidden cheat code.',
		icon: 'star',
		hidden: true
	}
] as const;

export const ACHIEVEMENTS_VERSION = 1;

const IDS = new Set<string>(ACHIEVEMENTS.map((achievement) => achievement.id));

export function getAchievement(id: string): Achievement | undefined {
	return ACHIEVEMENTS.find((achievement) => achievement.id === id);
}

export function isAchievementId(value: unknown): value is AchievementId {
	return typeof value === 'string' && IDS.has(value);
}

export interface StoredAchievements {
	version: number;
	/** achievement id -> ISO timestamp of unlock. */
	unlocked: Record<string, string>;
	/** distinct program ids the visitor has opened. */
	seenApps: string[];
	/** number of terminal commands executed. */
	termCommands: number;
}

export function emptyAchievements(): StoredAchievements {
	return { version: ACHIEVEMENTS_VERSION, unlocked: {}, seenApps: [], termCommands: 0 };
}

/** Keeps only known ids and sane counters; never throws on malformed input. */
export function sanitizeAchievements(input: unknown): StoredAchievements {
	const result = emptyAchievements();
	if (!input || typeof input !== 'object') return result;

	const stored = input as Partial<StoredAchievements> & Record<string, unknown>;

	if (stored.unlocked && typeof stored.unlocked === 'object') {
		for (const [id, at] of Object.entries(stored.unlocked)) {
			if (isAchievementId(id) && typeof at === 'string') result.unlocked[id] = at;
		}
	}
	if (Array.isArray(stored.seenApps)) {
		result.seenApps = stored.seenApps.filter(
			(value): value is string => typeof value === 'string' && value.length > 0
		);
	}
	if (typeof stored.termCommands === 'number' && Number.isFinite(stored.termCommands)) {
		result.termCommands = Math.max(0, Math.floor(stored.termCommands));
	}
	return result;
}

export function progress(unlocked: Record<string, string>): { unlocked: number; total: number } {
	const count = ACHIEVEMENTS.filter((achievement) =>
		Object.hasOwn(unlocked, achievement.id)
	).length;
	return { unlocked: count, total: ACHIEVEMENTS.length };
}
