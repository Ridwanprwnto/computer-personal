import { createSeededRng } from './rng';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type SnakeMode = 'classic' | 'wrap';

export interface Point {
	x: number;
	y: number;
}

export interface SnakeState {
	/** Head first, tail last. */
	body: Point[];
	direction: Direction;
	/** Input queued for the next step; `null` until the player steers. */
	pending: Direction | null;
	food: Point;
	/** Extra segments still owed to the body (growth in progress). */
	grow: number;
	score: number;
	steps: number;
	over: boolean;
	won: boolean;
}

export const BOARD_WIDTH = 24;
export const BOARD_HEIGHT = 18;
export const START_LENGTH = 3;
export const BASE_STEP_MS = 140;
export const MIN_STEP_MS = 70;
export const SPEEDUP_PER_FOOD = 3;
/** Segments gained per apple. */
export const GROW_PER_FOOD = 2;

const DELTAS: Record<Direction, Point> = {
	up: { x: 0, y: -1 },
	down: { x: 0, y: 1 },
	left: { x: -1, y: 0 },
	right: { x: 1, y: 0 }
};

const OPPOSITES: Record<Direction, Direction> = {
	up: 'down',
	down: 'up',
	left: 'right',
	right: 'left'
};

export function isOpposite(a: Direction, b: Direction): boolean {
	return OPPOSITES[a] === b;
}

function samePoint(a: Point, b: Point): boolean {
	return a.x === b.x && a.y === b.y;
}

function pointKey(point: Point): string {
	return `${point.x},${point.y}`;
}

/** Picks a free cell for the next apple; `null` when the board is full. */
export function placeFood(body: Point[], rng: () => number): Point | null {
	const occupied = new Set(body.map(pointKey));
	const free: Point[] = [];
	for (let y = 0; y < BOARD_HEIGHT; y += 1) {
		for (let x = 0; x < BOARD_WIDTH; x += 1) {
			if (!occupied.has(`${x},${y}`)) free.push({ x, y });
		}
	}
	if (free.length === 0) return null;
	return free[Math.floor(rng() * free.length)];
}

/** Fresh game: a short snake in the middle heading right, one apple placed. */
export function createGame(seed: number): SnakeState {
	const rng = createSeededRng(seed);
	const body: Point[] = [];
	const midY = Math.floor(BOARD_HEIGHT / 2);
	const midX = Math.floor(BOARD_WIDTH / 2);
	for (let i = 0; i < START_LENGTH; i += 1) body.push({ x: midX - i, y: midY });

	return {
		body,
		direction: 'right',
		pending: null,
		food: placeFood(body, rng) ?? { x: midX + 2, y: midY },
		grow: 0,
		score: 0,
		steps: 0,
		over: false,
		won: false
	};
}

/**
 * Queues a steer. One input is buffered at a time and reversing into the
 * neck is rejected, so rapid key presses cannot kill the snake.
 */
export function turn(state: SnakeState, next: Direction): SnakeState {
	if (state.over) return state;
	if (state.pending !== null) return state;
	if (next === state.direction || isOpposite(next, state.direction)) return state;
	return { ...state, pending: next };
}

/**
 * Advances one tick. `rng` places the next apple after a meal. The tail cell
 * is only vacated when nothing is being grown into it, so self-collision is
 * checked against the correct slice of the body.
 */
export function step(state: SnakeState, mode: SnakeMode, rng: () => number): SnakeState {
	if (state.over) return state;

	const direction = state.pending ?? state.direction;
	const head = state.body[0];
	const delta = DELTAS[direction];
	let next: Point = { x: head.x + delta.x, y: head.y + delta.y };

	if (mode === 'wrap') {
		next = {
			x: (next.x + BOARD_WIDTH) % BOARD_WIDTH,
			y: (next.y + BOARD_HEIGHT) % BOARD_HEIGHT
		};
	} else if (next.x < 0 || next.y < 0 || next.x >= BOARD_WIDTH || next.y >= BOARD_HEIGHT) {
		return { ...state, direction, pending: null, steps: state.steps + 1, over: true };
	}

	const ate = samePoint(next, state.food);
	const keepsTail = ate || state.grow > 0;
	const limit = keepsTail ? state.body.length : state.body.length - 1;
	for (let i = 0; i < limit; i += 1) {
		if (samePoint(next, state.body[i])) {
			return { ...state, direction, pending: null, steps: state.steps + 1, over: true };
		}
	}

	const body = [next, ...state.body];
	let grow = state.grow;
	let score = state.score;
	let food = state.food;
	let won = false;

	if (ate) {
		score += 1;
		grow += GROW_PER_FOOD;
		const placed = placeFood(body, rng);
		if (placed) {
			food = placed;
		} else {
			won = true;
		}
	}

	if (grow > 0) grow -= 1;
	else body.pop();

	return {
		body,
		direction,
		pending: null,
		food,
		grow,
		score,
		steps: state.steps + 1,
		over: won,
		won
	};
}

/** Tick length in ms; the board speeds up as the snake eats. */
export function stepInterval(score: number): number {
	return Math.max(MIN_STEP_MS, BASE_STEP_MS - score * SPEEDUP_PER_FOOD);
}
