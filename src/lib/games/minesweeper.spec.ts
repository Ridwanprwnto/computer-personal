import { describe, expect, it } from 'vitest';
import {
	MINE_COLS,
	MINE_COUNT,
	MINE_LEVELS,
	MINE_ROWS,
	chordReveal,
	countFlags,
	createGrid,
	flagAllMines,
	isWon,
	mineConfig,
	plantMines,
	revealCell,
	toggleFlag
} from './minesweeper';

function mineCount(grid: ReturnType<typeof createGrid>): number {
	return grid.reduce((total, row) => total + row.filter((cell) => cell.mine).length, 0);
}

describe('minesweeper', () => {
	it('creates an empty grid of the classic size', () => {
		const grid = createGrid();

		expect(grid).toHaveLength(MINE_ROWS);
		expect(grid[0]).toHaveLength(MINE_COLS);
		expect(mineCount(grid)).toBe(0);
	});

	it('plants the full mine count while keeping the first click safe', () => {
		const grid = plantMines(createGrid(), MINE_COUNT, 4, 4);

		expect(mineCount(grid)).toBe(MINE_COUNT);
		expect(grid[4][4].mine).toBe(false);
	});

	it('computes adjacency counts around mines', () => {
		let grid = createGrid(3, 3);
		grid = plantMines(grid, 1, 0, 0);

		// Mines were only allowed outside the safe cell, so count them.
		let mineCell: { row: number; col: number } | null = null;
		for (let row = 0; row < 3; row++) {
			for (let col = 0; col < 3; col++) {
				if (grid[row][col].mine) mineCell = { row, col };
			}
		}
		expect(mineCell).not.toBeNull();

		const { row, col } = mineCell as { row: number; col: number };
		const neighbor = grid[row === 0 ? 1 : row - 1][col];
		expect(neighbor.mine).toBe(false);
		expect(neighbor.adjacent).toBe(1);
	});

	it('floods through zero-adjacent regions on reveal', () => {
		let grid = createGrid(5, 5);
		// One mine in the far corner; the opposite corner should open up.
		grid = plantMines(grid, 1, 0, 0);
		for (let row = 0; row < 5; row++) {
			for (let col = 0; col < 5; col++) {
				if (row !== 4 || col !== 4) grid[row][col].mine = false;
			}
		}
		grid[4][4].mine = true;
		// Recompute adjacency after manual mine placement.
		for (let row = 0; row < 5; row++) {
			for (let col = 0; col < 5; col++) {
				grid[row][col].adjacent = 0;
				if (grid[row][col].mine) continue;
				for (let dr = -1; dr <= 1; dr++) {
					for (let dc = -1; dc <= 1; dc++) {
						const nr = row + dr;
						const nc = col + dc;
						if (nr < 0 || nc < 0 || nr >= 5 || nc >= 5) continue;
						if (grid[nr][nc].mine) grid[row][col].adjacent++;
					}
				}
			}
		}

		const result = revealCell(grid, 0, 0);
		const revealed = result.grid.flat().filter((cell) => cell.revealed).length;

		expect(result.hitMine).toBe(false);
		expect(revealed).toBeGreaterThanOrEqual(24); // everything but the mine corner
	});

	it('reports a mine hit and uncovers every mine', () => {
		const grid = plantMines(createGrid(), MINE_COUNT, 0, 0);
		let target: { row: number; col: number } | null = null;
		for (let row = 0; row < MINE_ROWS && !target; row++) {
			for (let col = 0; col < MINE_COLS; col++) {
				if (grid[row][col].mine) {
					target = { row, col };
					break;
				}
			}
		}
		expect(target).not.toBeNull();

		const { row, col } = target as { row: number; col: number };
		const result = revealCell(grid, row, col);

		expect(result.hitMine).toBe(true);
		const mines = result.grid.flat().filter((cell) => cell.mine);
		expect(mines.every((cell) => cell.revealed)).toBe(true);
	});

	it('ignores reveals on flagged or already revealed cells', () => {
		const grid = createGrid();
		grid[0][0].revealed = true;
		const flagged = toggleFlag(grid, 1, 1);

		expect(revealCell(flagged, 0, 0).grid).toBe(flagged);
		expect(revealCell(flagged, 1, 1).grid).toBe(flagged);
	});

	it('toggles flags and counts them', () => {
		let grid = createGrid();

		grid = toggleFlag(grid, 2, 3);
		grid = toggleFlag(grid, 4, 4);
		expect(countFlags(grid)).toBe(2);

		grid = toggleFlag(grid, 2, 3);
		expect(countFlags(grid)).toBe(1);
	});

	it('flags all mines once every safe cell is revealed', () => {
		const grid = plantMines(createGrid(), MINE_COUNT, 0, 0);
		for (const row of grid) {
			for (const cell of row) {
				if (!cell.mine) cell.revealed = true;
			}
		}

		expect(isWon(grid)).toBe(true);

		const flagged = flagAllMines(grid);
		expect(countFlags(flagged)).toBe(MINE_COUNT);
	});

	it('is not won while a covered safe cell remains', () => {
		const grid = plantMines(createGrid(), MINE_COUNT, 0, 0);

		expect(isWon(grid)).toBe(false);
	});

	it('exposes the classic difficulty presets', () => {
		expect(MINE_LEVELS.beginner).toMatchObject({ rows: 9, cols: 9, mines: 10 });
		expect(MINE_LEVELS.intermediate).toMatchObject({ rows: 16, cols: 16, mines: 40 });
		expect(MINE_LEVELS.expert).toMatchObject({ rows: 16, cols: 30, mines: 99 });
		expect(mineConfig('unknown').id).toBe('beginner');
	});

	it('leaves the first click and its neighbours free of mines', () => {
		const grid = plantMines(createGrid(), MINE_COUNT, 4, 4);

		expect(grid[4][4].adjacent).toBe(0);
		for (let row = 3; row <= 5; row++) {
			for (let col = 3; col <= 5; col++) {
				expect(grid[row][col].mine).toBe(false);
			}
		}
	});

	it('chords when the flag count matches the number', () => {
		const grid = plantMines(createGrid(), MINE_COUNT, 0, 0);
		let target: { row: number; col: number } | null = null;
		for (let row = 0; row < MINE_ROWS && !target; row++) {
			for (let col = 0; col < MINE_COLS; col++) {
				if (grid[row][col].revealed) continue;
				// Reveal a numbered cell with covered neighbours.
				const result = revealCell(grid, row, col);
				const cell = result.grid[row][col];
				if (!cell.mine && cell.adjacent > 0) {
					const flagged = result.grid.map((r) => r.map((c) => ({ ...c })));
					forEachMine(result.grid, (mr, mc) => {
						const neighbor = Math.abs(mr - row) <= 1 && Math.abs(mc - col) <= 1;
						if (neighbor && !(mr === row && mc === col)) flagged[mr][mc].flagged = true;
					});
					const chorded = chordReveal(flagged, row, col);
					expect(chorded.hitMine).toBe(false);
					target = { row, col };
					break;
				}
			}
		}
		expect(target).not.toBeNull();
	});

	it('does not chord when the flag count is wrong', () => {
		const grid = plantMines(createGrid(), MINE_COUNT, 0, 0);
		let checked = false;
		for (let row = 0; row < MINE_ROWS && !checked; row++) {
			for (let col = 0; col < MINE_COLS; col++) {
				const result = revealCell(grid, row, col);
				const cell = result.grid[row][col];
				if (!cell.mine && cell.adjacent > 0) {
					expect(chordReveal(result.grid, row, col).grid).toBe(result.grid);
					checked = true;
					break;
				}
			}
		}
		expect(checked).toBe(true);
	});

	it('marks wrong flags when a mine is hit', () => {
		const grid = plantMines(createGrid(), MINE_COUNT, 0, 0);
		let safe: { row: number; col: number } | null = null;
		let mine: { row: number; col: number } | null = null;
		for (let row = 0; row < MINE_ROWS; row++) {
			for (let col = 0; col < MINE_COLS; col++) {
				if (grid[row][col].mine && !mine) mine = { row, col };
				if (!grid[row][col].mine && !safe) safe = { row, col };
			}
		}
		const flagged = toggleFlag(grid, safe!.row, safe!.col);

		const result = revealCell(flagged, mine!.row, mine!.col);

		expect(result.hitMine).toBe(true);
		expect(result.grid[safe!.row][safe!.col].wrong).toBe(true);
	});

	it('refuses to flag beyond the mine count', () => {
		let grid = createGrid(2, 2);
		grid = toggleFlag(grid, 0, 0, 1);
		grid = toggleFlag(grid, 0, 1, 1);

		expect(countFlags(grid)).toBe(1);
	});
});

function forEachMine(
	grid: ReturnType<typeof createGrid>,
	visit: (row: number, col: number) => void
) {
	for (let row = 0; row < grid.length; row++) {
		for (let col = 0; col < grid[row].length; col++) {
			if (grid[row][col].mine) visit(row, col);
		}
	}
}
