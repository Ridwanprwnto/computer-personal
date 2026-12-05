import type { ScoreKey } from '#lib/data/games';

const STORAGE_KEY = 'ridwan-os95-highscores';
const STORAGE_VERSION = 2;

export interface HighScoreEntry {
	value: number;
	/** ISO timestamp of when the score was set. */
	at: string;
}

type ScoreMap = Partial<Record<ScoreKey, HighScoreEntry>>;

interface StoredScores {
	version: number;
	scores: ScoreMap;
}

/** Old single-key-per-game scores map onto the first level/mode of each game. */
const LEGACY_KEYS: Record<string, ScoreKey> = {
	minesweeper: 'minesweeper:beginner',
	solitaire: 'solitaire:draw1',
	pinball: 'pinball:classic'
};

const SCORE_KEYS = new Set<ScoreKey>([
	'minesweeper:beginner',
	'minesweeper:intermediate',
	'minesweeper:expert',
	'solitaire:draw1',
	'solitaire:draw3',
	'freecell:classic',
	'pinball:classic',
	'snake:classic',
	'snake:wrap',
	'tetris:classic',
	'breakout:classic'
]);

function isEntry(value: unknown): value is HighScoreEntry {
	if (!value || typeof value !== 'object') return false;
	const entry = value as Partial<HighScoreEntry>;
	return (
		typeof entry.value === 'number' && Number.isFinite(entry.value) && typeof entry.at === 'string'
	);
}

function sanitize(input: unknown): ScoreMap {
	if (!input || typeof input !== 'object') return {};
	const map: ScoreMap = {};
	for (const [key, value] of Object.entries(input)) {
		if (SCORE_KEYS.has(key as ScoreKey) && isEntry(value)) {
			map[key as ScoreKey] = { value: value.value, at: value.at };
		}
	}
	return map;
}

function readAll(): ScoreMap {
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) return {};
		const parsed: unknown = JSON.parse(raw);
		if (!parsed || typeof parsed !== 'object') return {};

		const stored = parsed as Partial<StoredScores> & Record<string, unknown>;
		if (stored.scores && typeof stored.scores === 'object') return sanitize(stored.scores);

		// Migrate the v1 shape: { minesweeper: entry, solitaire: entry, ... }.
		const migrated: ScoreMap = {};
		for (const [key, value] of Object.entries(stored)) {
			const target = LEGACY_KEYS[key];
			if (target && isEntry(value)) migrated[target] = { value: value.value, at: value.at };
		}
		return migrated;
	} catch {
		return {};
	}
}

function writeAll(scores: ScoreMap): void {
	try {
		const payload: StoredScores = { version: STORAGE_VERSION, scores };
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
	} catch {
		// Storage unavailable (private mode, quota): scores are optional.
	}
}

export function getHighScore(key: ScoreKey): HighScoreEntry | null {
	return readAll()[key] ?? null;
}

/**
 * Stores `value` when it beats the previous record.
 * `mode: 'high'` keeps the highest value (default); `'low'` keeps the
 * smallest (e.g. fastest time). Returns true when a new record was written.
 */
export function setHighScore(key: ScoreKey, value: number, mode: 'high' | 'low' = 'high'): boolean {
	if (!Number.isFinite(value)) return false;
	const scores = readAll();
	const previous = scores[key];
	if (previous) {
		const beats = mode === 'high' ? value > previous.value : value < previous.value;
		if (!beats) return false;
	}
	scores[key] = { value, at: new Date().toISOString() };
	writeAll(scores);
	return true;
}

/** Removes every stored record. Mostly useful from the high-score panel. */
export function clearHighScores(): void {
	try {
		window.localStorage.removeItem(STORAGE_KEY);
	} catch {
		// Storage unavailable: nothing to clear.
	}
}
