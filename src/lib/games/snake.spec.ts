import { describe, expect, it } from 'vitest';
import { createSeededRng } from './rng';
import {
	BASE_STEP_MS,
	BOARD_HEIGHT,
	BOARD_WIDTH,
	GROW_PER_FOOD,
	MIN_STEP_MS,
	START_LENGTH,
	createGame,
	isOpposite,
	placeFood,
	step,
	stepInterval,
	turn,
	type Point,
	type SnakeState
} from './snake';

function makeState(overrides: Partial<SnakeState> = {}): SnakeState {
	const body: Point[] = [
		{ x: 5, y: 5 },
		{ x: 4, y: 5 },
		{ x: 3, y: 5 }
	];
	return {
		body,
		direction: 'right',
		pending: null,
		food: { x: 0, y: 0 },
		grow: 0,
		score: 0,
		steps: 0,
		over: false,
		won: false,
		...overrides
	};
}

describe('snake - createGame', () => {
	it('starts with a short snake heading right and an apple off the body', () => {
		const game = createGame(1234);

		expect(game.body).toHaveLength(START_LENGTH);
		expect(game.direction).toBe('right');
		expect(game.pending).toBeNull();
		expect(game.score).toBe(0);
		expect(game.over).toBe(false);

		const midY = Math.floor(BOARD_HEIGHT / 2);
		expect(game.body.every((cell) => cell.y === midY)).toBe(true);

		const occupied = new Set(game.body.map((cell) => `${cell.x},${cell.y}`));
		expect(occupied.has(`${game.food.x},${game.food.y}`)).toBe(false);
		expect(game.food.x).toBeGreaterThanOrEqual(0);
		expect(game.food.x).toBeLessThan(BOARD_WIDTH);
	});

	it('produces different apple positions for different seeds', () => {
		expect(createGame(1).food).not.toEqual(createGame(2).food);
	});
});

describe('snake - placeFood', () => {
	it('never lands on the snake', () => {
		const body: Point[] = [
			{ x: 5, y: 5 },
			{ x: 6, y: 5 }
		];
		const food = placeFood(body, () => 0);

		expect(food).not.toBeNull();
		expect(`${food!.x},${food!.y}`).not.toBe('5,5');
		expect(`${food!.x},${food!.y}`).not.toBe('6,5');
	});

	it('returns null when the board is full', () => {
		const body: Point[] = [];
		for (let y = 0; y < BOARD_HEIGHT; y += 1) {
			for (let x = 0; x < BOARD_WIDTH; x += 1) body.push({ x, y });
		}

		expect(placeFood(body, createSeededRng(7))).toBeNull();
	});
});

describe('snake - turn', () => {
	it('buffers one steer and rejects reversing into the neck', () => {
		const game = createGame(1);

		expect(turn(game, 'left').pending).toBeNull();
		expect(turn(game, 'right').pending).toBeNull();

		const turned = turn(game, 'down');
		expect(turned.pending).toBe('down');
		expect(turn(turned, 'up').pending).toBe('down');
		expect(turn(turned, 'left').pending).toBe('down');
	});

	it('ignores input once the game is over', () => {
		const over = { ...makeState(), over: true };

		expect(turn(over, 'down')).toBe(over);
	});
});

describe('snake - step', () => {
	it('moves the head forward and keeps the length steady', () => {
		const next = step(makeState(), 'classic', createSeededRng(9));

		expect(next.body[0]).toEqual({ x: 6, y: 5 });
		expect(next.body).toHaveLength(3);
		expect(next.steps).toBe(1);
		expect(next.direction).toBe('right');
		expect(next.pending).toBeNull();
	});

	it('applies the queued direction on the next tick', () => {
		const next = step(makeState({ pending: 'down' }), 'classic', createSeededRng(9));

		expect(next.direction).toBe('down');
		expect(next.body[0]).toEqual({ x: 5, y: 6 });
		expect(next.pending).toBeNull();
	});

	it('scores and grows when the head reaches the apple', () => {
		const next = step(makeState({ food: { x: 6, y: 5 } }), 'classic', createSeededRng(9));

		expect(next.score).toBe(1);
		expect(next.body).toHaveLength(4);
		expect(next.grow).toBe(1);
		expect(next.food).not.toEqual({ x: 6, y: 5 });

		// Growth settles two ticks later at START_LENGTH + GROW_PER_FOOD.
		const settled = step(step(next, 'classic', createSeededRng(9)), 'classic', createSeededRng(9));
		expect(settled.body).toHaveLength(3 + GROW_PER_FOOD);
	});

	it('ends the game when hitting a wall in classic mode', () => {
		const next = step(
			makeState({
				body: [
					{ x: 0, y: 5 },
					{ x: 1, y: 5 },
					{ x: 2, y: 5 }
				],
				direction: 'left',
				food: { x: 20, y: 20 }
			}),
			'classic',
			createSeededRng(9)
		);

		expect(next.over).toBe(true);
		expect(next.won).toBe(false);
	});

	it('wraps to the opposite edge in wrap mode', () => {
		const next = step(
			makeState({
				body: [
					{ x: BOARD_WIDTH - 1, y: 5 },
					{ x: BOARD_WIDTH - 2, y: 5 },
					{ x: BOARD_WIDTH - 3, y: 5 }
				],
				direction: 'right',
				food: { x: 0, y: 10 }
			}),
			'wrap',
			createSeededRng(9)
		);

		expect(next.body[0]).toEqual({ x: 0, y: 5 });
		expect(next.over).toBe(false);
	});

	it('ends the game when biting into the body', () => {
		const next = step(
			makeState({
				body: [
					{ x: 5, y: 5 },
					{ x: 5, y: 6 },
					{ x: 6, y: 6 },
					{ x: 6, y: 5 },
					{ x: 6, y: 4 }
				],
				direction: 'right',
				food: { x: 0, y: 0 }
			}),
			'classic',
			createSeededRng(9)
		);

		expect(next.over).toBe(true);
	});

	it('allows moving into the cell the tail is about to vacate', () => {
		const next = step(
			makeState({
				body: [
					{ x: 5, y: 5 },
					{ x: 5, y: 6 },
					{ x: 6, y: 6 },
					{ x: 6, y: 5 }
				],
				direction: 'right',
				food: { x: 0, y: 0 }
			}),
			'classic',
			createSeededRng(9)
		);

		expect(next.over).toBe(false);
		expect(next.body[0]).toEqual({ x: 6, y: 5 });
	});

	it('wins when the last free cell is eaten', () => {
		const body: Point[] = [{ x: 5, y: 5 }];
		for (let y = 0; y < BOARD_HEIGHT; y += 1) {
			for (let x = 0; x < BOARD_WIDTH; x += 1) {
				if ((x === 5 && y === 5) || (x === 6 && y === 5)) continue;
				body.push({ x, y });
			}
		}

		const next = step(makeState({ body, food: { x: 6, y: 5 } }), 'classic', createSeededRng(9));

		expect(next.won).toBe(true);
		expect(next.over).toBe(true);
		expect(next.score).toBe(1);
	});

	it('returns the same state when already over', () => {
		const over = { ...makeState(), over: true };

		expect(step(over, 'classic', createSeededRng(9))).toBe(over);
	});
});

describe('snake - stepInterval', () => {
	it('starts at the base tick and floors at the minimum', () => {
		expect(stepInterval(0)).toBe(BASE_STEP_MS);
		expect(stepInterval(10)).toBe(BASE_STEP_MS - 10 * 3);
		expect(stepInterval(1000)).toBe(MIN_STEP_MS);
	});
});

describe('snake - isOpposite', () => {
	it('recognises opposite headings only', () => {
		expect(isOpposite('up', 'down')).toBe(true);
		expect(isOpposite('left', 'right')).toBe(true);
		expect(isOpposite('up', 'left')).toBe(false);
		expect(isOpposite('up', 'up')).toBe(false);
	});
});
