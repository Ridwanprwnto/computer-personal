import { describe, expect, it } from 'vitest';
import {
	BALL_RADIUS,
	BUMPERS,
	DROP_TARGETS,
	LAUNCH_VELOCITY,
	LEFT_FLIPPER,
	PLAYFIELD_CENTER_X,
	RIGHT_FLIPPER,
	SLINGSHOTS,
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

	it('arranges the bumpers as a symmetric triangle with room for the ball', () => {
		const [top, left, right] = [...BUMPERS].sort((a, b) => a.y - b.y);

		expect(left.y).toBe(right.y);
		expect(left.x + right.x).toBeCloseTo(top.x * 2, 6);
		for (let i = 0; i < BUMPERS.length; i++) {
			for (let j = i + 1; j < BUMPERS.length; j++) {
				const distance = Math.hypot(BUMPERS[i].x - BUMPERS[j].x, BUMPERS[i].y - BUMPERS[j].y);
				expect(distance).toBeGreaterThan(BUMPERS[i].radius + BUMPERS[j].radius + BALL_RADIUS * 2);
			}
		}
	});

	it('keeps the hardware symmetric around the playfield centre', () => {
		const centre = PLAYFIELD_CENTER_X;

		const [top, left, right] = [...BUMPERS].sort((a, b) => a.y - b.y);
		expect(top.x).toBeCloseTo(centre, 6);
		expect(left.x + right.x).toBeCloseTo(centre * 2, 6);

		const bankLeft = DROP_TARGETS[0].x;
		const bankRight = DROP_TARGETS[DROP_TARGETS.length - 1].x + DROP_TARGETS[0].w;
		expect((bankLeft + bankRight) / 2).toBeCloseTo(centre, 6);

		SLINGSHOTS.forEach((slingshot, index) => {
			const mirror = SLINGSHOTS[SLINGSHOTS.length - 1 - index];
			expect((slingshot.x1 + mirror.x1) / 2).toBeCloseTo(centre, 6);
			expect((slingshot.x2 + mirror.x2) / 2).toBeCloseTo(centre, 6);
		});

		const leftTip = flipperTip(LEFT_FLIPPER, LEFT_FLIPPER.restAngle);
		const rightTip = flipperTip(RIGHT_FLIPPER, RIGHT_FLIPPER.restAngle);
		expect((leftTip.x + rightTip.x) / 2).toBeCloseTo(centre, 6);
	});

	it('keeps the drop target bank inside the playfield and evenly spaced', () => {
		const leftEdge = WALLS[1].x + WALLS[1].w;
		const rightEdge = WALLS[3].x;

		expect(DROP_TARGETS).toHaveLength(3);
		DROP_TARGETS.forEach((target, index) => {
			expect(target.x).toBeGreaterThan(leftEdge);
			expect(target.x + target.w).toBeLessThan(rightEdge);
			expect(target.y).toBeGreaterThan(150);
			expect(target.y + target.h).toBeLessThan(TABLE_HEIGHT);
			if (index > 0) {
				const previous = DROP_TARGETS[index - 1];
				expect(target.x - (previous.x + previous.w)).toBe(8);
			}
		});
	});

	it('keeps both slingshots inside the playfield above the flippers', () => {
		const leftEdge = WALLS[1].x + WALLS[1].w;
		const rightEdge = WALLS[3].x;

		expect(SLINGSHOTS).toHaveLength(2);
		SLINGSHOTS.forEach((slingshot) => {
			expect(slingshot.x1).toBeGreaterThan(leftEdge);
			expect(slingshot.x2).toBeGreaterThan(leftEdge);
			expect(slingshot.x1).toBeLessThan(rightEdge);
			expect(slingshot.x2).toBeLessThan(rightEdge);
			expect(slingshot.y1).toBeLessThan(LEFT_FLIPPER.pivot.y);
			expect(slingshot.y2).toBeLessThan(LEFT_FLIPPER.pivot.y);
		});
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
