import { describe, expect, it } from 'vitest';
import {
	BALL_RADIUS,
	BUMPERS,
	LAUNCH_VELOCITY,
	LEFT_FLIPPER,
	RIGHT_FLIPPER,
	SPAWN_POINT,
	SLOPES,
	TABLE_HEIGHT,
	TABLE_WIDTH,
	WALLS,
	flipperAngularVelocity,
	flipperCenter,
	flipperTarget,
	flipperTip,
	isDrained,
	stepAngle
} from './pinball-table';

describe('pinball-table', () => {
	it('keeps the spawn point inside the launch lane', () => {
		const dividerRight = WALLS[3].x + WALLS[3].w;
		const wallLeft = WALLS[2].x;

		expect(SPAWN_POINT.x).toBeGreaterThan(dividerRight);
		expect(SPAWN_POINT.x).toBeLessThan(wallLeft);
		expect(SPAWN_POINT.y).toBeGreaterThan(WALLS[3].y + WALLS[3].h);
		expect(SPAWN_POINT.y).toBeLessThan(TABLE_HEIGHT);
		expect(LAUNCH_VELOCITY.y).toBeLessThan(0);
	});

	it('places every bumper clear of the walls inside the playfield', () => {
		const leftEdge = WALLS[0 + 1].x + WALLS[1].w;
		const rightEdge = WALLS[3].x;

		for (const bumper of BUMPERS) {
			expect(bumper.x - bumper.radius).toBeGreaterThan(leftEdge);
			expect(bumper.x + bumper.radius).toBeLessThan(rightEdge);
			expect(bumper.y - bumper.radius).toBeGreaterThan(8);
			expect(bumper.y + bumper.radius).toBeLessThan(TABLE_HEIGHT);
		}
	});

	it('leaves a drain gap wider than the ball between the resting flippers', () => {
		const leftTip = flipperTip(LEFT_FLIPPER, LEFT_FLIPPER.restAngle);
		const rightTip = flipperTip(RIGHT_FLIPPER, RIGHT_FLIPPER.restAngle);
		const gap = rightTip.x - leftTip.x;

		expect(gap).toBeGreaterThan(BALL_RADIUS * 2);
		expect(gap).toBeLessThan(BALL_RADIUS * 4);
	});

	it('targets the raised angle when pressed and the rest angle when released', () => {
		expect(flipperTarget(LEFT_FLIPPER, true)).toBe(LEFT_FLIPPER.raisedAngle);
		expect(flipperTarget(LEFT_FLIPPER, false)).toBe(LEFT_FLIPPER.restAngle);
		expect(flipperTarget(RIGHT_FLIPPER, true)).toBe(RIGHT_FLIPPER.raisedAngle);
		expect(LEFT_FLIPPER.raisedAngle).toBeLessThan(LEFT_FLIPPER.restAngle);
		expect(RIGHT_FLIPPER.raisedAngle).toBeGreaterThan(RIGHT_FLIPPER.restAngle);
	});

	it('steps toward the target angle without overshooting', () => {
		let angle = LEFT_FLIPPER.restAngle;
		const target = LEFT_FLIPPER.raisedAngle;

		for (let i = 0; i < 200; i++) {
			const next = stepAngle(angle, target, 1 / 60);
			expect(next).toBeLessThanOrEqual(Math.max(angle, target) + 1e-9);
			expect(next).toBeGreaterThanOrEqual(Math.min(angle, target) - 1e-9);
			angle = next;
		}

		expect(angle).toBe(target);
	});

	it('drives the flipper with a bounded angular velocity', () => {
		const target = LEFT_FLIPPER.raisedAngle;
		const omega = flipperAngularVelocity(LEFT_FLIPPER.restAngle, target);
		expect(omega).toBeLessThan(0);

		expect(flipperAngularVelocity(target - 0.01, target)).toBeCloseTo(0.01, 6);
		expect(flipperAngularVelocity(target, target)).toBe(0);
	});

	it('keeps the flipper centre half a length from the pivot', () => {
		const center = flipperCenter(LEFT_FLIPPER, LEFT_FLIPPER.restAngle);
		const distance = Math.hypot(center.x - LEFT_FLIPPER.pivot.x, center.y - LEFT_FLIPPER.pivot.y);

		expect(distance).toBeCloseTo(LEFT_FLIPPER.length / 2, 6);
	});

	it('detects drains below the table and far off the sides', () => {
		expect(isDrained(TABLE_WIDTH / 2, TABLE_HEIGHT / 2)).toBe(false);
		expect(isDrained(TABLE_WIDTH / 2, TABLE_HEIGHT + 11)).toBe(true);
		expect(isDrained(-21, 100)).toBe(true);
		expect(isDrained(TABLE_WIDTH + 21, 100)).toBe(true);
	});

	it('covers the launch lane top and connects the guides to the flippers', () => {
		const [deflector, leftGuide, rightGuide] = SLOPES;

		expect(deflector.x1).toBeCloseTo(WALLS[0].x + WALLS[0].w, 6);
		expect(leftGuide.x2).toBe(LEFT_FLIPPER.pivot.x);
		expect(leftGuide.y2).toBe(LEFT_FLIPPER.pivot.y);
		expect(rightGuide.x2).toBe(RIGHT_FLIPPER.pivot.x);
		expect(rightGuide.y2).toBe(RIGHT_FLIPPER.pivot.y);
	});
});
