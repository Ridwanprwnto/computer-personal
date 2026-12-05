export type BreakoutStatus = 'ready' | 'playing' | 'over' | 'won';

export interface Brick {
	x: number;
	y: number;
	row: number;
	alive: boolean;
}

export interface Ball {
	x: number;
	y: number;
	vx: number;
	vy: number;
}

export interface BreakoutState {
	paddleX: number;
	ball: Ball;
	bricks: Brick[];
	lives: number;
	score: number;
	status: BreakoutStatus;
}

export const PLAYFIELD_WIDTH = 320;
export const PLAYFIELD_HEIGHT = 400;
export const PADDLE_WIDTH = 56;
export const PADDLE_HEIGHT = 8;
export const PADDLE_Y = PLAYFIELD_HEIGHT - 26;
export const PADDLE_STEP = 5;
export const BALL_RADIUS = 4;
export const BALL_SPEED = 2.4;
export const MAX_BALL_SPEED = 4.2;
export const BRICK_ROWS = 5;
export const BRICK_COLS = 10;
export const BRICK_WIDTH = 28;
export const BRICK_HEIGHT = 12;
export const BRICK_GAP = 2;
export const BRICK_TOP = 40;
export const BRICK_OFFSET_X = Math.round(
	(PLAYFIELD_WIDTH - (BRICK_COLS * BRICK_WIDTH + (BRICK_COLS - 1) * BRICK_GAP)) / 2
);
export const START_LIVES = 3;
export const CLEAR_BONUS = 500;
/** Fixed simulation tick; the component accumulates real time against this. */
export const STEP_MS = 1000 / 60;

/** Top rows are worth more: 50 down to 10. */
export function brickValue(row: number): number {
	return (BRICK_ROWS - row) * 10;
}

function buildBricks(): Brick[] {
	const bricks: Brick[] = [];
	for (let row = 0; row < BRICK_ROWS; row += 1) {
		for (let col = 0; col < BRICK_COLS; col += 1) {
			bricks.push({
				x: BRICK_OFFSET_X + col * (BRICK_WIDTH + BRICK_GAP),
				y: BRICK_TOP + row * (BRICK_HEIGHT + BRICK_GAP),
				row,
				alive: true
			});
		}
	}
	return bricks;
}

function restingBall(paddleX: number): Ball {
	return {
		x: paddleX + PADDLE_WIDTH / 2,
		y: PADDLE_Y - BALL_RADIUS - 1,
		vx: 0,
		vy: 0
	};
}

/** Fresh table: full wall, centred paddle, ball resting on it. */
export function createGame(): BreakoutState {
	const paddleX = (PLAYFIELD_WIDTH - PADDLE_WIDTH) / 2;
	return {
		paddleX,
		ball: restingBall(paddleX),
		bricks: buildBricks(),
		lives: START_LIVES,
		score: 0,
		status: 'ready'
	};
}

/** Slides the paddle, keeping it inside the playfield. */
export function movePaddle(state: BreakoutState, delta: number): BreakoutState {
	const paddleX = Math.min(Math.max(state.paddleX + delta, 0), PLAYFIELD_WIDTH - PADDLE_WIDTH);
	if (paddleX === state.paddleX) return state;
	return {
		...state,
		paddleX,
		ball: state.status === 'ready' ? restingBall(paddleX) : state.ball
	};
}

/** Places the paddle at an absolute x (touch drag); clamps to the walls. */
export function setPaddleX(state: BreakoutState, x: number): BreakoutState {
	return movePaddle(state, x - state.paddleX);
}

/** Serve: the ball leaves the paddle at a shallow random angle. */
export function launch(state: BreakoutState, rng: () => number): BreakoutState {
	if (state.status !== 'ready') return state;
	const speed = BALL_SPEED;
	const vx = (rng() < 0.5 ? -1 : 1) * speed * 0.55;
	return {
		...state,
		status: 'playing',
		ball: {
			x: state.ball.x,
			y: state.ball.y,
			vx,
			vy: -Math.sqrt(Math.max(speed * speed - vx * vx, 1))
		}
	};
}

function paddleBounce(ball: Ball, paddleX: number): Ball {
	const centre = paddleX + PADDLE_WIDTH / 2;
	const offset = Math.min(Math.max((ball.x - centre) / (PADDLE_WIDTH / 2), -1), 1);
	const speed = Math.min(Math.hypot(ball.vx, ball.vy) * 1.03, MAX_BALL_SPEED);
	const vx = offset * speed * 0.9;
	const vy = -Math.sqrt(Math.max(speed * speed - vx * vx, 1.44));
	return { x: ball.x, y: PADDLE_Y - BALL_RADIUS, vx, vy };
}

function brickBounce(ball: Ball, brick: Brick): Ball {
	const dx1 = ball.x + BALL_RADIUS - brick.x;
	const dx2 = brick.x + BRICK_WIDTH - (ball.x - BALL_RADIUS);
	const dy1 = ball.y + BALL_RADIUS - brick.y;
	const dy2 = brick.y + BRICK_HEIGHT - (ball.y - BALL_RADIUS);
	const minX = Math.min(dx1, dx2);
	const minY = Math.min(dy1, dy2);

	if (minX < minY) {
		return { ...ball, vx: -ball.vx, x: ball.x + (dx1 < dx2 ? -minX : minX) };
	}
	return { ...ball, vy: -ball.vy, y: ball.y + (dy1 < dy2 ? -minY : minY) };
}

function overlaps(ball: Ball, brick: Brick): boolean {
	return (
		ball.x + BALL_RADIUS > brick.x &&
		ball.x - BALL_RADIUS < brick.x + BRICK_WIDTH &&
		ball.y + BALL_RADIUS > brick.y &&
		ball.y - BALL_RADIUS < brick.y + BRICK_HEIGHT
	);
}

/**
 * Advances the ball one tick: walls, bricks, paddle, then the bottom edge.
 * Losing the last ball ends the game; clearing the wall wins it.
 */
export function tick(state: BreakoutState): BreakoutState {
	if (state.status !== 'playing') return state;

	let ball: Ball = {
		x: state.ball.x + state.ball.vx,
		y: state.ball.y + state.ball.vy,
		vx: state.ball.vx,
		vy: state.ball.vy
	};
	let bricks = state.bricks;
	let score = state.score;

	if (ball.x < BALL_RADIUS) {
		ball = { ...ball, x: BALL_RADIUS, vx: Math.abs(ball.vx) };
	} else if (ball.x > PLAYFIELD_WIDTH - BALL_RADIUS) {
		ball = { ...ball, x: PLAYFIELD_WIDTH - BALL_RADIUS, vx: -Math.abs(ball.vx) };
	}
	if (ball.y < BALL_RADIUS) {
		ball = { ...ball, y: BALL_RADIUS, vy: Math.abs(ball.vy) };
	}

	const hit = bricks.find((brick) => brick.alive && overlaps(ball, brick));
	if (hit) {
		ball = brickBounce(ball, hit);
		score += brickValue(hit.row);
		bricks = bricks.map((brick) => (brick === hit ? { ...brick, alive: false } : brick));

		if (!bricks.some((brick) => brick.alive)) {
			return {
				...state,
				ball,
				bricks,
				score: score + CLEAR_BONUS,
				status: 'won'
			};
		}

		return { ...state, ball, bricks, score };
	}

	const onPaddle =
		ball.vy > 0 &&
		ball.y + BALL_RADIUS >= PADDLE_Y &&
		ball.y - BALL_RADIUS <= PADDLE_Y + PADDLE_HEIGHT &&
		ball.x + BALL_RADIUS >= state.paddleX &&
		ball.x - BALL_RADIUS <= state.paddleX + PADDLE_WIDTH;
	if (onPaddle) {
		return { ...state, ball: paddleBounce(ball, state.paddleX), bricks, score };
	}

	if (ball.y - BALL_RADIUS > PLAYFIELD_HEIGHT) {
		const lives = state.lives - 1;
		if (lives <= 0) {
			return { ...state, bricks, score, lives: 0, status: 'over' };
		}
		return {
			...state,
			bricks,
			score,
			lives,
			ball: restingBall(state.paddleX),
			status: 'ready'
		};
	}

	return { ...state, ball, bricks, score };
}
