import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearHighScores, getHighScore, setHighScore } from './highscores';

class MemoryStorage {
	private map = new Map<string, string>();

	getItem(key: string): string | null {
		return this.map.get(key) ?? null;
	}

	setItem(key: string, value: string): void {
		this.map.set(key, value);
	}

	removeItem(key: string): void {
		this.map.delete(key);
	}

	clear(): void {
		this.map.clear();
	}
}

describe('highscores', () => {
	beforeEach(() => {
		vi.stubGlobal('window', { localStorage: new MemoryStorage() });
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('returns null when no score is stored', () => {
		expect(getHighScore('minesweeper:beginner')).toBeNull();
	});

	it('stores a first record and reports it as new', () => {
		expect(setHighScore('minesweeper:beginner', 42)).toBe(true);

		const entry = getHighScore('minesweeper:beginner');
		expect(entry?.value).toBe(42);
		expect(typeof entry?.at).toBe('string');
	});

	it('rejects a score that is not better than the record', () => {
		setHighScore('solitaire:draw1', 500);

		expect(setHighScore('solitaire:draw1', 500)).toBe(false);
		expect(setHighScore('solitaire:draw1', 400)).toBe(false);
		expect(getHighScore('solitaire:draw1')?.value).toBe(500);
	});

	it('accepts a strictly better score', () => {
		setHighScore('pinball:classic', 1000);

		expect(setHighScore('pinball:classic', 1200)).toBe(true);
		expect(getHighScore('pinball:classic')?.value).toBe(1200);
	});

	it('keeps scores independent per game and level', () => {
		setHighScore('minesweeper:beginner', 30);
		setHighScore('minesweeper:expert', 120);
		setHighScore('pinball:classic', 900);

		expect(getHighScore('minesweeper:beginner')?.value).toBe(30);
		expect(getHighScore('minesweeper:expert')?.value).toBe(120);
		expect(getHighScore('pinball:classic')?.value).toBe(900);
		expect(getHighScore('minesweeper:intermediate')).toBeNull();
		expect(getHighScore('solitaire:draw1')).toBeNull();
	});

	it('ignores non-finite values', () => {
		expect(setHighScore('minesweeper:beginner', Number.NaN)).toBe(false);
		expect(setHighScore('minesweeper:beginner', Number.POSITIVE_INFINITY)).toBe(false);
		expect(getHighScore('minesweeper:beginner')).toBeNull();
	});

	it('survives corrupt stored JSON', () => {
		window.localStorage.setItem('ridwan-os95-highscores', '{not json');

		expect(getHighScore('minesweeper:beginner')).toBeNull();
		expect(setHighScore('minesweeper:beginner', 10)).toBe(true);
	});

	it('keeps the smallest value in low mode', () => {
		expect(setHighScore('minesweeper:beginner', 45, 'low')).toBe(true);
		expect(setHighScore('minesweeper:beginner', 60, 'low')).toBe(false);
		expect(setHighScore('minesweeper:beginner', 30, 'low')).toBe(true);
		expect(getHighScore('minesweeper:beginner')?.value).toBe(30);
	});

	it('migrates the legacy per-game records', () => {
		window.localStorage.setItem(
			'ridwan-os95-highscores',
			JSON.stringify({
				minesweeper: { value: 12, at: '2020-01-01T00:00:00.000Z' },
				solitaire: { value: 300, at: '2020-01-02T00:00:00.000Z' },
				pinball: { value: 800, at: '2020-01-03T00:00:00.000Z' }
			})
		);

		expect(getHighScore('minesweeper:beginner')?.value).toBe(12);
		expect(getHighScore('solitaire:draw1')?.value).toBe(300);
		expect(getHighScore('pinball:classic')?.value).toBe(800);
		expect(getHighScore('minesweeper:expert')).toBeNull();
	});

	it('clears every stored score', () => {
		setHighScore('minesweeper:beginner', 10);
		setHighScore('pinball:classic', 500);

		clearHighScores();

		expect(getHighScore('minesweeper:beginner')).toBeNull();
		expect(getHighScore('pinball:classic')).toBeNull();
	});
});
