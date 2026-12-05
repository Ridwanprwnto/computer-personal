import { describe, expect, it } from 'vitest';
import { createSeededRng } from './rng';
import {
	BASE_STEP_MS,
	BOARD_COLS,
	BOARD_ROWS,
	HARD_DROP_SCORE,
	MIN_STEP_MS,
	SOFT_DROP_SCORE,
	collides,
	createGame,
	cellsOf,
	drawPiece,
	gravityTick,
	hardDrop,
	move,
	previewCells,
	rotate,
	softDrop,
	stepInterval,
	type Board,
	type TetrisState
} from './tetris';

function rng() {
	return createSeededRng(42);
}

function makeState(overrides: Partial<TetrisState> = {}): TetrisState {
	return { ...createGame(1), ...overrides };
}

function boardWith(cells: [number, number][], type: 'I' | 'O' | 'T' = 'O'): Board {
	const board: Board = Array.from({ length: BOARD_ROWS }, () =>
		Array<Board[number][number]>(BOARD_COLS).fill(null)
	);
	for (const [row, col] of cells) board[row][col] = type;
	return board;
}

describe('tetris - createGame', () => {
	it('starts on an empty board with one tile waiting', () => {
		const game = createGame(7);

		expect(game.board).toHaveLength(BOARD_ROWS);
		expect(game.board.every((row) => row.length === BOARD_COLS)).toBe(true);
		expect(game.board.every((row) => row.every((cell) => cell === null))).toBe(true);
		expect(game.piece).not.toBeNull();
		expect(game.status).toBe('ready');
		expect(game.score).toBe(0);
		expect(game.lines).toBe(0);
		expect(game.level).toBe(1);
		expect(['I', 'J', 'L', 'O', 'S', 'T', 'Z']).toContain(game.next);
		expect(game.bag).toHaveLength(5);
	});

	it('spawns the tile inside the walls', () => {
		const game = createGame(7);
		const cells = cellsOf(game.piece!);

		expect(cells.every((cell) => cell.x >= 0 && cell.x < BOARD_COLS)).toBe(true);
		expect(cells.every((cell) => cell.y >= 0 && cell.y < BOARD_ROWS)).toBe(true);
	});
});

describe('tetris - previewCells', () => {
	it('centres four filled cells of every tile inside the 4x4 grid', () => {
		for (const type of ['I', 'J', 'L', 'O', 'S', 'T', 'Z'] as const) {
			const cells = previewCells(type);
			expect(cells).toHaveLength(4);
			expect(cells.every((cell) => cell.x >= 0 && cell.x < 4 && cell.y >= 0 && cell.y < 4)).toBe(
				true
			);
		}
	});

	it('places the square and bar tiles symmetrically', () => {
		expect(previewCells('O')).toEqual([
			{ x: 1, y: 1 },
			{ x: 2, y: 1 },
			{ x: 1, y: 2 },
			{ x: 2, y: 2 }
		]);
		expect(previewCells('I')).toEqual([
			{ x: 0, y: 1 },
			{ x: 1, y: 1 },
			{ x: 2, y: 1 },
			{ x: 3, y: 1 }
		]);
	});
});

describe('tetris - next tile', () => {
	it('promotes next on lock and draws a fresh one from the bag', () => {
		const game = makeState({
			status: 'playing',
			piece: { type: 'O', rotation: 0, x: 4, y: 18 },
			next: 'T',
			bag: ['I', 'J']
		});

		const locked = gravityTick(game, rng());
		expect(locked.piece!.type).toBe('T');
		expect(locked.next).toBe('J');
		expect(locked.bag).toEqual(['I']);
	});
});

describe('tetris - drawPiece', () => {
	it('empties the bag before reshuffling a full seven', () => {
		const first = drawPiece(['T'], () => 0);
		expect(first.type).toBe('T');
		expect(first.bag).toHaveLength(0);

		const draw = drawPiece([], rng());
		expect(draw.bag).toHaveLength(6);
		expect([...draw.bag, draw.type].sort()).toEqual(['I', 'J', 'L', 'O', 'S', 'T', 'Z'].sort());
	});
});

describe('tetris - move / rotate', () => {
	it('slides the tile and refuses to leave the walls', () => {
		const game = makeState({ piece: { type: 'O', rotation: 0, x: 4, y: 5 } });

		const right = move(game, 1);
		expect(right.piece!.x).toBe(5);
		expect(right.status).toBe('playing');

		const blocked = makeState({ piece: { type: 'O', rotation: 0, x: 8, y: 5 } });
		expect(move(blocked, 1)).toBe(blocked);
	});

	it('rotates with wall kicks when the plain turn would clip', () => {
		const game = makeState({ piece: { type: 'I', rotation: 1, x: -2, y: 4 } });

		const turned = rotate(game, 1);
		expect(turned.piece!.rotation).toBe(2);
		expect(turned.piece!.x).toBe(0);
	});

	it('keeps the state untouched when no kick fits', () => {
		const game = makeState({
			status: 'over',
			piece: { type: 'I', rotation: 1, x: -2, y: 4 }
		});

		expect(rotate(game, 1)).toBe(game);
		expect(move(game, 1)).toBe(game);
	});
});

describe('tetris - collides', () => {
	it('detects walls and locked cells', () => {
		const board = boardWith([[0, 4]]);

		expect(collides(board, { type: 'O', rotation: 0, x: -1, y: 5 })).toBe(true);
		expect(collides(board, { type: 'O', rotation: 0, x: 9, y: 5 })).toBe(true);
		// Rows above the board are free space, not walls.
		expect(collides(board, { type: 'O', rotation: 0, x: 0, y: -1 })).toBe(false);
		expect(collides(board, { type: 'O', rotation: 0, x: 3, y: 0 })).toBe(true);
		expect(collides(board, { type: 'O', rotation: 0, x: 0, y: 5 })).toBe(false);
	});
});

describe('tetris - drops', () => {
	it('soft-drops one row and banks a point', () => {
		const game = makeState({ piece: { type: 'O', rotation: 0, x: 4, y: 5 } });

		const dropped = softDrop(game, rng());
		expect(dropped.piece!.y).toBe(6);
		expect(dropped.score).toBe(SOFT_DROP_SCORE);
	});

	it('hard-drops to the floor and locks the tile', () => {
		const game = makeState({ piece: { type: 'O', rotation: 0, x: 4, y: 0 } });

		const dropped = hardDrop(game, rng());
		expect(dropped.score).toBe(18 * HARD_DROP_SCORE);
		expect(dropped.board[18][4]).toBe('O');
		expect(dropped.board[19][5]).toBe('O');
		expect(dropped.piece).not.toBeNull();
		expect(dropped.status).toBe('playing');
	});

	it('locks under gravity when the tile can fall no further', () => {
		const game = makeState({
			status: 'playing',
			piece: { type: 'O', rotation: 0, x: 4, y: 18 }
		});

		const locked = gravityTick(game, rng());
		expect(locked.board[18][4]).toBe('O');
		expect(locked.board[19][5]).toBe('O');
		expect(locked.piece).not.toBeNull();
	});
});

describe('tetris - line clears', () => {
	it('clears a completed row and scores it', () => {
		const cells: [number, number][] = [];
		for (let col = 0; col < BOARD_COLS; col += 1) {
			if (col >= 3 && col <= 6) continue;
			cells.push([19, col]);
		}
		const game = makeState({
			board: boardWith(cells),
			piece: { type: 'I', rotation: 0, x: 3, y: 17 }
		});

		const cleared = hardDrop(game, rng());

		expect(cleared.lines).toBe(1);
		// One soft row of travel (2) plus the single-line clear (100).
		expect(cleared.score).toBe(HARD_DROP_SCORE + 100);
		expect(cleared.board[19].every((cell) => cell === null)).toBe(true);
		expect(cleared.level).toBe(1);
	});

	it('raises the level every ten lines', () => {
		const game = makeState({ lines: 9, score: 500 });
		const cells: [number, number][] = [];
		for (let col = 0; col < BOARD_COLS; col += 1) {
			if (col >= 3 && col <= 6) continue;
			cells.push([19, col]);
		}
		const cleared = hardDrop(
			{ ...game, board: boardWith(cells), piece: { type: 'I', rotation: 0, x: 3, y: 17 } },
			rng()
		);

		expect(cleared.lines).toBe(10);
		expect(cleared.level).toBe(2);
	});
});

describe('tetris - game over', () => {
	it('ends the game when the next tile cannot spawn', () => {
		const board = boardWith([
			[0, 4],
			[1, 3],
			[1, 4],
			[1, 5]
		]);
		const game = makeState({
			board,
			piece: { type: 'O', rotation: 0, x: 0, y: 18 },
			next: 'T',
			bag: [],
			status: 'playing'
		});

		const over = gravityTick(game, rng());

		expect(over.status).toBe('over');
		expect(over.piece).toBeNull();
		expect(over.board[18][0]).toBe('O');
	});
});

describe('tetris - stepInterval', () => {
	it('speeds up per level and stops at the floor', () => {
		expect(stepInterval(1)).toBe(BASE_STEP_MS);
		expect(stepInterval(10)).toBe(BASE_STEP_MS - 9 * 60);
		expect(stepInterval(1000)).toBe(MIN_STEP_MS);
	});
});
