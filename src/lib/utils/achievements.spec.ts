import { describe, expect, it } from 'vitest';
import {
	ACHIEVEMENTS,
	emptyAchievements,
	getAchievement,
	isAchievementId,
	progress,
	sanitizeAchievements
} from './achievements';

describe('achievements', () => {
	it('defines unique ids with titles and descriptions', () => {
		const ids = ACHIEVEMENTS.map((achievement) => achievement.id);
		expect(new Set(ids).size).toBe(ids.length);
		expect(ids.length).toBeGreaterThanOrEqual(8);
		for (const achievement of ACHIEVEMENTS) {
			expect(achievement.title.length).toBeGreaterThan(0);
			expect(achievement.description.length).toBeGreaterThan(0);
		}
	});

	it('looks achievements up by id', () => {
		expect(getAchievement('gamer')?.title).toBe('Gamer');
		expect(getAchievement('nope')).toBeUndefined();
		expect(isAchievementId('secret')).toBe(true);
		expect(isAchievementId('unknown')).toBe(false);
		expect(isAchievementId(42)).toBe(false);
	});

	it('reports progress against the full set', () => {
		expect(progress({})).toEqual({ unlocked: 0, total: ACHIEVEMENTS.length });

		const half = Object.fromEntries(
			ACHIEVEMENTS.slice(0, 3).map((achievement) => [achievement.id, '2026-01-01T00:00:00.000Z'])
		);
		expect(progress(half)).toEqual({ unlocked: 3, total: ACHIEVEMENTS.length });
	});

	it('sanitizes malformed storage into an empty store', () => {
		expect(sanitizeAchievements(null)).toEqual(emptyAchievements());
		expect(sanitizeAchievements('nope')).toEqual(emptyAchievements());
		expect(sanitizeAchievements({ unlocked: 7 })).toEqual(emptyAchievements());
	});

	it('keeps only known ids and sane counters', () => {
		const result = sanitizeAchievements({
			version: 99,
			unlocked: {
				'first-boot': '2026-01-01T00:00:00.000Z',
				bogus: '2026-01-01T00:00:00.000Z',
				gamer: 123
			},
			seenApps: ['games', 5, 'paint', ''],
			termCommands: -4
		});

		expect(Object.keys(result.unlocked)).toEqual(['first-boot']);
		expect(result.seenApps).toEqual(['games', 'paint']);
		expect(result.termCommands).toBe(0);
		expect(result.version).toBe(1);
	});

	it('floors fractional command counters', () => {
		expect(sanitizeAchievements({ termCommands: 4.9 }).termCommands).toBe(4);
	});
});
