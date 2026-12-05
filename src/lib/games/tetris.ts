import { createSeededRng } from './rng';

export type TetrominoId = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export type TetrisStatus = 'ready' | 'playing' | 'over';

/** `board[row][col]`; `null` is an empty cell. */
export type Board = (TetrominoId | null)[][];

export interface Piece {
	type: TetrominoId;
	/** 0..3 quarter turns clockwise. */
	rotation: number;
	x: number;
	y: number;
}

export interface TetrisState {
	board: Board;
	piece: Piece | null;
	/** The tile that will spawn as soon as the current one locks. */
	next: TetrominoId;
	/** Remaining tiles of the current seven-bag shuffle. */
	bag: TetrominoId[];
	score: number;
	lines: number;
	level: number;
	status: TetrisStatus;
}

export const BOARD_COLS = 10;
export const BOARD_ROWS = 20;
export const LINE_SCORES = [0, 100, 300, 500, 800];
export const SOFT_DROP_SCORE = 1;
export const HARD_DROP_SCORE = 2;
export const LINES_PER_LEVEL = 10;
/** Gravity tick in ms; speeds up every level, never below the floor. */
export const MIN_STEP_MS = 100;
export const BASE_STEP_MS = 800;
export const SPEEDUP_PER_LEVEL = 60;
/** Cadence for holding the soft-drop key. */
export const SOFT_DROP_MS = 50;

const ALL_PIECES: TetrominoId[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

const BASE_SHAPES: Record<TetrominoId, number[][]> = {
	I: [
		[0, 0, 0, 0],
		[1, 1, 1, 1],
		[0, 0, 0, 0],
		[0, 0, 0, 0]
	],
	O: [
		[1, 1],
		[1, 1]
	],
	T: [
		[0, 1, 0],
		[1, 1, 1],
		[0, 0, 0]
	],
	S: [
		[0, 1, 1],
		[1, 1, 0],
		[0, 0, 0]
	],
	Z: [
		[1, 1, 0],
		[0, 1, 1],
		[0, 0, 0]
	],
	J: [
		[1, 0, 0],
		[1, 1, 1],
		[0, 0, 0]
	],
	L: [
		[0, 0, 1],
		[1, 1, 1],
		[0, 0, 0]
	]
};

function rotateCW(matrix: number[][]): number[][] {
	const size = matrix.length;
	const out: number[][] = Array.from({ length: size }, () => Array<number>(size).fill(0));
	for (let row = 0; row < size; row += 1) {
		for (let col = 0; col < size; col += 1) {
			out[col][size - 1 - row] = matrix[row][col];
		}
	}
	return out;
}

function buildRotations(): Record<TetrominoId, number[][][]> {
	const rotations = {} as Record<TetrominoId, number[][][]>;
	for (const id of ALL_PIECES) {
		const states: number[][][] = [BASE_SHAPES[id]];
		for (let i = 1; i < 4; i += 1) states.push(rotateCW(states[i - 1]));
		rotations[id] = states;
	}
	return rotations;
}

/** Every tetromino in its four rotations, precomputed once. */
export const SHAPES: Record<TetrominoId, number[][][]> = buildRotations();

export function emptyBoard(): Board {
	return Array.from({ length: BOARD_ROWS }, () => Array<TetrominoId | null>(BOARD_COLS).fill(null));
}

/** Absolute cell positions of a piece on the board. */
export function cellsOf(piece: Piece): { x: number; y: number }[] {
	const shape = SHAPES[piece.type][piece.rotation];
	const cells: { x: number; y: number }[] = [];
	for (let row = 0; row < shape.length; row += 1) {
		for (let col = 0; col < shape[row].length; col += 1) {
			if (shape[row][col]) cells.push({ x: piece.x + col, y: piece.y + row });
		}
	}
	return cells;
}

/** Filled cells of a tile's spawn rotation, centred inside a 4x4 preview grid. */
export function previewCells(type: TetrominoId): { x: number; y: number }[] {
	const shape = SHAPES[type][0];
	const filled: { x: number; y: number }[] = [];
	for (let row = 0; row < shape.length; row += 1) {
		for (let col = 0; col < shape[row].length; col += 1) {
			if (shape[row][col]) filled.push({ x: col, y: row });
		}
	}
	const minX = Math.min(...filled.map((cell) => cell.x));
	const minY = Math.min(...filled.map((cell) => cell.y));
	const width = Math.max(...filled.map((cell) => cell.x)) - minX + 1;
	const height = Math.max(...filled.map((cell) => cell.y)) - minY + 1;
	const offsetX = Math.floor((4 - width) / 2);
	const offsetY = Math.floor((4 - height) / 2);
	return filled.map((cell) => ({ x: cell.x - minX + offsetX, y: cell.y - minY + offsetY }));
}

/** Out of the walls or on top of a locked cell. Rows above the board are free. */
export function collides(board: Board, piece: Piece): boolean {
	for (const cell of cellsOf(piece)) {
		if (cell.x < 0 || cell.x >= BOARD_COLS || cell.y >= BOARD_ROWS) return true;
		if (cell.y >= 0 && board[cell.y][cell.x]) return true;
	}
	return false;
}

function spawnPiece(type: TetrominoId): Piece {
	const size = SHAPES[type][0].length;
	return { type, rotation: 0, x: Math.floor((BOARD_COLS - size) / 2), y: 0 };
}

/** Draws the next tile from the seven-bag, refilling (and shuffling) when empty. */
export function drawPiece(
	bag: TetrominoId[],
	rng: () => number
): { type: TetrominoId; bag: TetrominoId[] } {
	let next = bag;
	if (next.length === 0) {
		next = [...ALL_PIECES];
		for (let i = next.length - 1; i > 0; i -= 1) {
			const j = Math.floor(rng() * (i + 1));
			const swap = next[i];
			next[i] = next[j];
			next[j] = swap;
		}
	}
	return { type: next[next.length - 1], bag: next.slice(0, -1) };
}

/** Fresh board with the first tile waiting at the top and the next one revealed. */
export function createGame(seed: number): TetrisState {
	const rng = createSeededRng(seed);
	const first = drawPiece([], rng);
	const second = drawPiece(first.bag, rng);
	return {
		board: emptyBoard(),
		piece: spawnPiece(first.type),
		next: second.type,
		bag: second.bag,
		score: 0,
		lines: 0,
		level: 1,
		status: 'ready'
	};
}

function begin(state: TetrisState): TetrisState {
	return state.status === 'ready' ? { ...state, status: 'playing' } : state;
}

/** Writes the piece into the board, clears full rows, then spawns the next tile. */
function lock(state: TetrisState, rng: () => number): TetrisState {
	const board = state.board.map((row) => [...row]);
	if (state.piece) {
		for (const cell of cellsOf(state.piece)) {
			if (cell.y >= 0) board[cell.y][cell.x] = state.piece.type;
		}
	}

	const kept = board.filter((row) => !row.every(Boolean));
	const cleared = BOARD_ROWS - kept.length;
	while (kept.length < BOARD_ROWS) kept.unshift(Array<TetrominoId | null>(BOARD_COLS).fill(null));

	const score = state.score + LINE_SCORES[cleared] * state.level;
	const lines = state.lines + cleared;
	const level = Math.floor(lines / LINES_PER_LEVEL) + 1;

	const draw = drawPiece(state.bag, rng);
	const piece = spawnPiece(state.next);
	if (collides(kept, piece)) {
		return {
			...state,
			board: kept,
			piece: null,
			next: draw.type,
			bag: draw.bag,
			score,
			lines,
			level,
			status: 'over'
		};
	}

	return { ...state, board: kept, piece, next: draw.type, bag: draw.bag, score, lines, level };
}

/** Slides the tile one column; blocked moves return the state untouched. */
export function move(state: TetrisState, dx: number): TetrisState {
	if (state.status === 'over' || !state.piece) return state;
	const candidate: Piece = { ...state.piece, x: state.piece.x + dx };
	if (collides(state.board, candidate)) return state;
	return begin({ ...state, piece: candidate });
}

/** Quarter-turn with small wall kicks so rotations never clip the floor or walls. */
export function rotate(state: TetrisState, dir: 1 | -1 = 1): TetrisState {
	if (state.status === 'over' || !state.piece) return state;
	const rotation = (state.piece.rotation + dir + 4) % 4;
	for (const kick of [0, -1, 1, -2, 2]) {
		const candidate: Piece = { ...state.piece, rotation, x: state.piece.x + kick };
		if (!collides(state.board, candidate)) {
			return begin({ ...state, piece: candidate });
		}
	}
	return state;
}

/** One gravity row (or a lock when blocked) plus a soft-drop point. */
export function softDrop(state: TetrisState, rng: () => number): TetrisState {
	if (state.status === 'over' || !state.piece) return state;
	const down: Piece = { ...state.piece, y: state.piece.y + 1 };
	if (!collides(state.board, down)) {
		return begin({ ...state, piece: down, score: state.score + SOFT_DROP_SCORE });
	}
	return begin(lock(state, rng));
}

/** Drops to the landing row in one move, then locks. */
export function hardDrop(state: TetrisState, rng: () => number): TetrisState {
	if (state.status === 'over' || !state.piece) return state;
	let dropped = 0;
	let piece = state.piece;
	for (;;) {
		const down: Piece = { ...piece, y: piece.y + 1 };
		if (collides(state.board, down)) break;
		piece = down;
		dropped += 1;
	}
	return begin(lock({ ...state, piece, score: state.score + dropped * HARD_DROP_SCORE }, rng));
}

/** Gravity tick: fall one row, or lock and spawn when resting. */
export function gravityTick(state: TetrisState, rng: () => number): TetrisState {
	if (state.status !== 'playing' || !state.piece) return state;
	const down: Piece = { ...state.piece, y: state.piece.y + 1 };
	if (!collides(state.board, down)) return { ...state, piece: down };
	return lock(state, rng);
}

/** Gravity interval in ms for the current level. */
export function stepInterval(level: number): number {
	return Math.max(MIN_STEP_MS, BASE_STEP_MS - (level - 1) * SPEEDUP_PER_LEVEL);
}
