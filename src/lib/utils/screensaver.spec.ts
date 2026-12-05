import { describe, expect, it } from 'vitest';
import { centerBounce, stepBounce } from './screensaver';

const bounds = { width: 800, height: 600, textWidth: 160, textHeight: 16 };

describe('screensaver bounce', () => {
	it('starts centred with an initial velocity', () => {
		const state = centerBounce(bounds);
		expect(state.x).toBe(320);
		expect(state.y).toBe(292);
		expect(state.vx).toBeGreaterThan(0);
		expect(state.vy).toBeGreaterThan(0);
	});

	it('moves with the elapsed time', () => {
		const state = stepBounce(centerBounce(bounds), bounds, 0.02);
		expect(state.x).toBeGreaterThan(320);
		expect(state.y).toBeGreaterThan(292);
	});

	it('bounces off the right and bottom edges', () => {
		const state = stepBounce({ x: 639, y: 583, vx: 200, vy: 200 }, bounds, 0.05);
		expect(state.x).toBe(640);
		expect(state.vx).toBeLessThan(0);
		expect(state.y).toBe(584);
		expect(state.vy).toBeLessThan(0);
	});

	it('bounces off the left and top edges', () => {
		const state = stepBounce({ x: 1, y: 1, vx: -200, vy: -200 }, bounds, 0.05);
		expect(state.x).toBe(0);
		expect(state.vx).toBeGreaterThan(0);
		expect(state.y).toBe(0);
		expect(state.vy).toBeGreaterThan(0);
	});

	it('caps large time steps so the text cannot jump walls', () => {
		const state = stepBounce({ x: 0, y: 0, vx: 2000, vy: 2000 }, bounds, 10);
		expect(state.x).toBe(100);
		expect(state.y).toBe(100);
	});

	it('ignores negative elapsed time', () => {
		const state = stepBounce(centerBounce(bounds), bounds, -1);
		expect(state.x).toBe(320);
		expect(state.y).toBe(292);
	});
});
