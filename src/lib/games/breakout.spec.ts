import { describe, expect, it } from 'vitest';
import {
	BALL_RADIUS,
	BRICK_COLS,
	BRICK_ROWS,
	CLEAR_BONUS,
	PADDLE_WIDTH,
	PADDLE_Y,
	PLAYFIELD_HEIGHT,
	PLAYFIELD_WIDTH,
	START_LIVES,
	brickValue,
	createGame,
	launch,
	movePaddle,
	setPaddleX,
	tick,
	type BreakoutState
} from './breakout';

function makeState(overrides: Partial<BreakoutState> = {}): BreakoutState {
	return { ...createGame(), ...overrides };
}

describe('breakout - createGame', () => {
	it('builds a full wall with the ball resting on a centred paddle', () => {
		const game = createGame();

		expect(game.bricks).toHaveLength(BRICK_ROWS * BRICK_COLS);
		expect(game.bricks.every((brick) => brick.alive)).toBe(true);
		expect(game.status).toBe('ready');
		expect(game.lives).toBe(START_LIVES);
		expect(game.score).toBe(0);
		expect(game.paddleX).toBe((PLAYFIELD_WIDTH - PADDLE_WIDTH) / 2);
		expect(game.ball.vx).toBe(0);
		expect(game.ball.vy).toBe(0);
		expect(game.ball.y).toBe(PADDLE_Y - BALL_RADIUS - 1);
	});
});

describe('breakout - brickValue', () => {
	it('pays more for the top rows', () => {
		expect(brickValue(0)).toBe(50);
		expect(brickValue(BRICK_ROWS - 1)).toBe(10);
	});
});

describe('breakout - movePaddle / setPaddleX', () => {
	it('keeps the paddle inside the playfield', () => {
		const game = createGame();

		expect(movePaddle(game, -9999).paddleX).toBe(0);
		expect(movePaddle(game, 9999).paddleX).toBe(PLAYFIELD_WIDTH - PADDLE_WIDTH);
		expect(setPaddleX(game, -50).paddleX).toBe(0);
		expect(setPaddleX(game, 9999).paddleX).toBe(PLAYFIELD_WIDTH - PADDLE_WIDTH);
	});

	it('carries the resting ball along while serving', () => {
		const moved = movePaddle(createGame(), 40);

		expect(moved.ball.x).toBe(moved.paddleX + PADDLE_WIDTH / 2);
	});

	it('returns the same state when the paddle cannot move', () => {
		const atWall = makeState({ paddleX: 0 });

		expect(movePaddle(atWall, -5)).toBe(atWall);
	});
});

describe('breakout - launch', () => {
	it('serves the ball upward at a shallow angle', () => {
		const launched = launch(createGame(), () => 0);

		expect(launched.status).toBe('playing');
		expect(launched.ball.vy).toBeLessThan(0);
		expect(Math.abs(launched.ball.vx)).toBeGreaterThan(0);
	});

	it('ignores the launch request while the ball is in play', () => {
		const playing = makeState({ status: 'playing' });

		expect(launch(playing, () => 0)).toBe(playing);
	});
});

describe('breakout - tick', () => {
	it('bounces off the side walls', () => {
		const next = tick(
			makeState({
				status: 'playing',
				ball: { x: BALL_RADIUS - 1, y: 200, vx: -2, vy: 1 }
			})
		);

		expect(next.ball.x).toBe(BALL_RADIUS);
		expect(next.ball.vx).toBeGreaterThan(0);
	});

	it('bounces off the paddle, angling with the contact point', () => {
		const game = createGame();
		const centre = tick(
			makeState({
				status: 'playing',
				ball: { x: game.paddleX + PADDLE_WIDTH / 2, y: PADDLE_Y - 6, vx: 0, vy: 2 }
			})
		);
		expect(centre.ball.vy).toBeLessThan(0);

		const left = tick(
			makeState({
				status: 'playing',
				ball: { x: game.paddleX + 10, y: PADDLE_Y - 6, vx: 0, vy: 2 }
			})
		);
		expect(left.ball.vx).toBeLessThan(0);
	});

	it('breaks a brick, scores its row value, and reflects the ball', () => {
		const wall = [
			{ x: 100, y: 100, row: 0, alive: true },
			{ x: 100, y: 240, row: 4, alive: true }
		];
		const next = tick(
			makeState({
				status: 'playing',
				bricks: wall,
				ball: { x: 105, y: 103, vx: 0, vy: -2 }
			})
		);

		expect(next.bricks[0].alive).toBe(false);
		expect(next.bricks[1].alive).toBe(true);
		expect(next.score).toBe(brickValue(0));
		expect(next.ball.vy).toBeGreaterThan(0);
		expect(next.status).toBe('playing');
	});

	it('drops a life when the ball passes the bottom edge', () => {
		const next = tick(
			makeState({
				status: 'playing',
				lives: 3,
				ball: { x: 160, y: PLAYFIELD_HEIGHT + 6, vx: 0, vy: 2 }
			})
		);

		expect(next.lives).toBe(2);
		expect(next.status).toBe('ready');
		expect(next.ball.vy).toBe(0);
		expect(next.ball.y).toBe(PADDLE_Y - BALL_RADIUS - 1);
	});

	it('ends the game on the last lost ball', () => {
		const next = tick(
			makeState({
				status: 'playing',
				lives: 1,
				ball: { x: 160, y: PLAYFIELD_HEIGHT + 6, vx: 0, vy: 2 }
			})
		);

		expect(next.lives).toBe(0);
		expect(next.status).toBe('over');
	});

	it('awards a clear bonus when the last brick falls', () => {
		const wall = [{ x: 100, y: 100, row: 0, alive: true }];
		const next = tick(
			makeState({
				status: 'playing',
				bricks: wall,
				ball: { x: 105, y: 103, vx: 0, vy: -2 }
			})
		);

		expect(next.status).toBe('won');
		expect(next.score).toBe(brickValue(0) + CLEAR_BONUS);
	});

	it('does nothing while the ball is not in play', () => {
		const ready = makeState({ status: 'ready' });

		expect(tick(ready)).toBe(ready);
	});
});
