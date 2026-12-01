export const TABLE_WIDTH = 324;
export const TABLE_HEIGHT = 540;
export const BALL_RADIUS = 8;
export const BALLS_PER_GAME = 3;
export const BUMPER_SCORE = 100;
export const FLIPPER_SPEED = 12;
export const FLIPPER_MAX_ANGULAR_VELOCITY = 0.32;
export const LAUNCH_VELOCITY = { x: -1.5, y: -22 };
export const DRAIN_Y = TABLE_HEIGHT + 10;
export const SPAWN_POINT = { x: 305, y: 500 };

export const CATEGORY_TABLE = 0x0001;
export const CATEGORY_BALL = 0x0002;
export const CATEGORY_FLIPPER = 0x0004;

const DEG = Math.PI / 180;

export interface WallRect {
	x: number;
	y: number;
	w: number;
	h: number;
}

export interface Slope {
	x1: number;
	y1: number;
	x2: number;
	y2: number;
	thickness: number;
}

export interface BumperDef {
	x: number;
	y: number;
	radius: number;
}

export interface FlipperDef {
	pivot: { x: number; y: number };
	length: number;
	restAngle: number;
	raisedAngle: number;
}

export interface Point {
	x: number;
	y: number;
}

export const WALLS: readonly WallRect[] = [
	{ x: -6, y: -6, w: 292, h: 14 },
	{ x: -6, y: -6, w: 14, h: 552 },
	{ x: 316, y: -6, w: 14, h: 552 },
	{ x: 282, y: 60, w: 12, h: 420 }
];

export const SLOPES: readonly Slope[] = [
	{ x1: 286, y1: 8, x2: 316, y2: 26, thickness: 16 },
	{ x1: 8, y1: 430, x2: 85, y2: 500, thickness: 16 },
	{ x1: 286, y1: 430, x2: 210, y2: 500, thickness: 16 }
];

export const BUMPERS: readonly BumperDef[] = [
	{ x: 155, y: 50, radius: 16 },
	{ x: 110, y: 64, radius: 14 },
	{ x: 205, y: 46, radius: 14 }
];

export const LEFT_FLIPPER: FlipperDef = {
	pivot: { x: 85, y: 500 },
	length: 60,
	restAngle: 35 * DEG,
	raisedAngle: -25 * DEG
};

export const RIGHT_FLIPPER: FlipperDef = {
	pivot: { x: 210, y: 500 },
	length: 60,
	restAngle: 145 * DEG,
	raisedAngle: 205 * DEG
};

export function flipperTarget(flipper: FlipperDef, pressed: boolean): number {
	return pressed ? flipper.raisedAngle : flipper.restAngle;
}

export function stepAngle(current: number, target: number, deltaSeconds: number): number {
	const maxStep = FLIPPER_SPEED * deltaSeconds;
	const diff = target - current;
	if (Math.abs(diff) <= maxStep) return target;
	return current + Math.sign(diff) * maxStep;
}

/**
 * Angular velocity (radians per Matter.js step) that moves a kinematic flipper
 * toward `target` without overshooting.
 */
export function flipperAngularVelocity(
	current: number,
	target: number,
	maxVelocity = FLIPPER_MAX_ANGULAR_VELOCITY
): number {
	const diff = target - current;
	if (Math.abs(diff) <= maxVelocity) return diff;
	return Math.sign(diff) * maxVelocity;
}

export function flipperCenter(flipper: FlipperDef, angle: number): Point {
	return {
		x: flipper.pivot.x + Math.cos(angle) * (flipper.length / 2),
		y: flipper.pivot.y + Math.sin(angle) * (flipper.length / 2)
	};
}

export function flipperTip(flipper: FlipperDef, angle: number): Point {
	return {
		x: flipper.pivot.x + Math.cos(angle) * flipper.length,
		y: flipper.pivot.y + Math.sin(angle) * flipper.length
	};
}

export function isDrained(x: number, y: number): boolean {
	return y > DRAIN_Y || x < -20 || x > TABLE_WIDTH + 20;
}
