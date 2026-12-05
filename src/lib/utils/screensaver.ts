export interface BounceBounds {
	width: number;
	height: number;
	textWidth: number;
	textHeight: number;
}

export interface BounceState {
	x: number;
	y: number;
	vx: number;
	vy: number;
}

const SPEED_X = 72;
const SPEED_Y = 54;
const MAX_STEP_SECONDS = 0.05;

export function centerBounce(bounds: BounceBounds): BounceState {
	return {
		x: Math.max(0, (bounds.width - bounds.textWidth) / 2),
		y: Math.max(0, (bounds.height - bounds.textHeight) / 2),
		vx: SPEED_X,
		vy: SPEED_Y
	};
}

export function stepBounce(state: BounceState, bounds: BounceBounds, elapsed: number): BounceState {
	const seconds = Math.min(Math.max(elapsed, 0), MAX_STEP_SECONDS);
	const maxX = Math.max(0, bounds.width - bounds.textWidth);
	const maxY = Math.max(0, bounds.height - bounds.textHeight);
	let { x, y, vx, vy } = state;

	x += vx * seconds;
	y += vy * seconds;

	if (x <= 0) {
		x = 0;
		vx = Math.abs(vx);
	} else if (x >= maxX) {
		x = maxX;
		vx = -Math.abs(vx);
	}

	if (y <= 0) {
		y = 0;
		vy = Math.abs(vy);
	} else if (y >= maxY) {
		y = maxY;
		vy = -Math.abs(vy);
	}

	return { x, y, vx, vy };
}
