import { describe, expect, it } from 'vitest';
import {
	BALL_SAVE_WINDOW_MS,
	COMBO_WINDOW_MS,
	MAX_MULTIPLIER,
	isBallSaveActive,
	multiplierForCombo,
	nextCombo,
	scoreForHit
} from './pinball-scoring';

describe('pinball-scoring', () => {
	it('starts a combo at one and continues inside the window', () => {
		expect(nextCombo(0, 0, 1000)).toBe(1);
		expect(nextCombo(1, 1000, 1000 + COMBO_WINDOW_MS)).toBe(2);
		expect(nextCombo(4, 1000, 1500)).toBe(5);
	});

	it('drops the combo after the window expires', () => {
		expect(nextCombo(3, 1000, 1001 + COMBO_WINDOW_MS)).toBe(1);
	});

	it('raises the multiplier in steps and caps it', () => {
		expect(multiplierForCombo(0)).toBe(1);
		expect(multiplierForCombo(1)).toBe(1);
		expect(multiplierForCombo(2)).toBe(2);
		expect(multiplierForCombo(4)).toBe(3);
		expect(multiplierForCombo(6)).toBe(4);
		expect(multiplierForCombo(8)).toBe(MAX_MULTIPLIER);
		expect(multiplierForCombo(50)).toBe(MAX_MULTIPLIER);
	});

	it('scores each hit with the current multiplier', () => {
		expect(scoreForHit(100, 1)).toBe(100);
		expect(scoreForHit(100, 4)).toBe(300);
		expect(scoreForHit(37.6, 2)).toBe(76);
		expect(scoreForHit(-20, 4)).toBe(0);
	});

	it('keeps a ball save active until its window expires', () => {
		const until = BALL_SAVE_WINDOW_MS;
		expect(isBallSaveActive(true, until, 0)).toBe(true);
		expect(isBallSaveActive(true, until, until)).toBe(true);
		expect(isBallSaveActive(true, until, until + 1)).toBe(false);
		expect(isBallSaveActive(false, until, 0)).toBe(false);
	});
});
