export const MINE_ROWS = 9;
export const MINE_COLS = 9;
export const MINE_COUNT = 10;

export type MineLevel = 'beginner' | 'intermediate' | 'expert';

export interface MineConfig {
	id: MineLevel;
	label: string;
	rows: number;
	cols: number;
	mines: number;
}

export const MINE_LEVELS: Record<MineLevel, MineConfig> = {
	beginner: { id: 'beginner', label: 'Beginner', rows: 9, cols: 9, mines: 10 },
	intermediate: { id: 'intermediate', label: 'Intermediate', rows: 16, cols: 16, mines: 40 },
	expert: { id: 'expert', label: 'Expert', rows: 16, cols: 30, mines: 99 }
};

export function mineConfig(level: string): MineConfig {
	return MINE_LEVELS[level as MineLevel] ?? MINE_LEVELS.beginner;
}

export interface Cell {
	mine: boolean;
	revealed: boolean;
	flagged: boolean;
	/** A flag that turned out not to cover a mine (shown after losing). */
	wrong?: boolean;
	adjacent: number;
}

export type Grid = Cell[][];

type NeighborVisitor = (row: number, col: number) => void;

function forEachNeighbor(grid: Grid, row: number, col: number, visit: NeighborVisitor): void {
	for (let dr = -1; dr <= 1; dr++) {
		for (let dc = -1; dc <= 1; dc++) {
			if (dr === 0 && dc === 0) continue;
			const nr = row + dr;
			const nc = col + dc;
			if (nr < 0 || nc < 0 || nr >= grid.length || nc >= (grid[0]?.length ?? 0)) continue;
			visit(nr, nc);
		}
	}
}

function cloneGrid(grid: Grid): Grid {
	return grid.map((row) => row.map((cell) => ({ ...cell })));
}

export function createGrid(rows = MINE_ROWS, cols = MINE_COLS): Grid {
	return Array.from({ length: rows }, () =>
		Array.from({ length: cols }, (): Cell => ({
			mine: false,
			revealed: false,
			flagged: false,
			adjacent: 0
		}))
	);
}

/**
 * Places mines after the first click, always leaving the clicked cell and its
 * neighbours safe so the opening move is never an instant loss.
 * Returns a fresh grid with mine flags and adjacency counts filled in.
 */
export function plantMines(grid: Grid, mines: number, safeRow: number, safeCol: number): Grid {
	const next = cloneGrid(grid);
	const rows = next.length;
	const cols = next[0]?.length ?? 0;

	const safeZone = new Set<string>();
	for (let dr = -1; dr <= 1; dr++) {
		for (let dc = -1; dc <= 1; dc++) {
			safeZone.add(`${safeRow + dr},${safeCol + dc}`);
		}
	}

	const outside: Array<[number, number]> = [];
	const fallback: Array<[number, number]> = [];
	for (let row = 0; row < rows; row++) {
		for (let col = 0; col < cols; col++) {
			if (row === safeRow && col === safeCol) continue;
			fallback.push([row, col]);
			if (!safeZone.has(`${row},${col}`)) outside.push([row, col]);
		}
	}

	const candidates = outside.length >= mines ? outside : fallback;
	for (let i = candidates.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		const swap = candidates[i];
		candidates[i] = candidates[j];
		candidates[j] = swap;
	}

	for (const [row, col] of candidates.slice(0, Math.min(mines, candidates.length))) {
		next[row][col].mine = true;
	}

	for (let row = 0; row < rows; row++) {
		for (let col = 0; col < cols; col++) {
			if (next[row][col].mine) continue;
			let adjacent = 0;
			forEachNeighbor(next, row, col, (nr, nc) => {
				if (next[nr][nc].mine) adjacent++;
			});
			next[row][col].adjacent = adjacent;
		}
	}

	return next;
}

/**
 * Reveals a cell, flooding through zero-adjacent neighbours.
 * On a mine the whole minefield is uncovered, wrong flags are marked and
 * `hitMine` is true.
 */
export function revealCell(grid: Grid, row: number, col: number): { grid: Grid; hitMine: boolean } {
	const cell = grid[row]?.[col];
	if (!cell || cell.revealed || cell.flagged) return { grid, hitMine: false };

	if (cell.mine) {
		const next = cloneGrid(grid);
		for (const nextRow of next) {
			for (const nextCell of nextRow) {
				if (nextCell.mine) nextCell.revealed = true;
				if (nextCell.flagged && !nextCell.mine) nextCell.wrong = true;
			}
		}
		next[row][col].revealed = true;
		return { grid: next, hitMine: true };
	}

	const next = cloneGrid(grid);
	const queue: Array<[number, number]> = [[row, col]];
	while (queue.length > 0) {
		const entry = queue.pop();
		if (!entry) break;
		const [qr, qc] = entry;
		const queued = next[qr][qc];
		if (queued.revealed || queued.flagged || queued.mine) continue;
		queued.revealed = true;
		if (queued.adjacent === 0) {
			forEachNeighbor(next, qr, qc, (nr, nc) => queue.push([nr, nc]));
		}
	}
	return { grid: next, hitMine: false };
}

/**
 * Classic chord: clicking a revealed number reveals its unflagged neighbours
 * when the number of flags around it matches the number.
 */
export function chordReveal(
	grid: Grid,
	row: number,
	col: number
): { grid: Grid; hitMine: boolean } {
	const cell = grid[row]?.[col];
	if (!cell || !cell.revealed || cell.mine || cell.adjacent === 0) return { grid, hitMine: false };

	let flags = 0;
	const covered: Array<[number, number]> = [];
	forEachNeighbor(grid, row, col, (nr, nc) => {
		const neighbor = grid[nr][nc];
		if (neighbor.flagged) flags++;
		else if (!neighbor.revealed) covered.push([nr, nc]);
	});
	if (flags !== cell.adjacent) return { grid, hitMine: false };

	let next = grid;
	let hitMine = false;
	for (const [nr, nc] of covered) {
		const result = revealCell(next, nr, nc);
		next = result.grid;
		if (result.hitMine) {
			hitMine = true;
			break;
		}
	}
	return { grid: next, hitMine };
}

export function toggleFlag(grid: Grid, row: number, col: number, maxFlags?: number): Grid {
	const cell = grid[row]?.[col];
	if (!cell || cell.revealed) return grid;
	if (!cell.flagged && maxFlags !== undefined && countFlags(grid) >= maxFlags) return grid;
	const next = cloneGrid(grid);
	next[row][col].flagged = !next[row][col].flagged;
	if (!next[row][col].flagged) next[row][col].wrong = false;
	return next;
}

export function countFlags(grid: Grid): number {
	let flags = 0;
	for (const row of grid) {
		for (const cell of row) {
			if (cell.flagged) flags++;
		}
	}
	return flags;
}

/** A win is every non-mine cell revealed. */
export function isWon(grid: Grid): boolean {
	for (const row of grid) {
		for (const cell of row) {
			if (!cell.mine && !cell.revealed) return false;
		}
	}
	return true;
}

/** Flags every remaining mine (used when the player wins). */
export function flagAllMines(grid: Grid): Grid {
	const next = cloneGrid(grid);
	for (const row of next) {
		for (const cell of row) {
			if (cell.mine) cell.flagged = true;
		}
	}
	return next;
}
