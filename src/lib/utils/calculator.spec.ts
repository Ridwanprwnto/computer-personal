import { describe, expect, it } from 'vitest';
import {
	backspace,
	chooseOperator,
	clearAll,
	clearEntry,
	compute,
	createCalc,
	equals,
	formatNumber,
	inputDecimal,
	inputDigit,
	negate,
	percent,
	type CalcState
} from './calculator';

function enter(keys: string): CalcState {
	let state = createCalc();
	for (const key of keys.split('')) {
		if (/[0-9]/.test(key)) state = inputDigit(state, key);
		else if (key === '.') state = inputDecimal(state);
		else if (key === '+' || key === '-' || key === '×' || key === '÷')
			state = chooseOperator(state, key);
		else if (key === '=') state = equals(state);
	}
	return state;
}

describe('calculator', () => {
	it('starts at zero', () => {
		expect(createCalc().display).toBe('0');
	});

	it('adds and multiplies', () => {
		expect(enter('2+2=').display).toBe('4');
		expect(enter('12×3=').display).toBe('36');
	});

	it('handles decimals', () => {
		expect(enter('1.5+2.25=').display).toBe('3.75');
		expect(inputDecimal({ ...createCalc(), display: '5', waiting: false }).display).toBe('5.');
	});

	it('chains operators', () => {
		expect(enter('1+2+3=').display).toBe('6');
	});

	it('repeats the last operation on repeated equals', () => {
		expect(enter('2+3=').display).toBe('5');
		expect(enter('2+3==').display).toBe('8');
	});

	it('reports division by zero as an error', () => {
		const state = enter('5÷0=');
		expect(state.error).toBe(true);
		expect(state.display).toBe('Error');
		expect(enter('5÷0=7').display).toBe('7');
	});

	it('negates and takes percentages', () => {
		expect(negate({ ...createCalc(), display: '8', waiting: false }).display).toBe('-8');
		expect(percent({ ...createCalc(), display: '50', waiting: false }).display).toBe('0.5');
	});

	it('clears entry, all, and backspaces', () => {
		const typed = enter('123');
		expect(backspace(typed).display).toBe('12');
		expect(clearEntry(typed).display).toBe('0');
		expect(clearAll().display).toBe('0');
	});

	it('formats long results compactly', () => {
		expect(formatNumber(123456789012345)).toContain('e');
		expect(formatNumber(1 / 3)).toBe('0.333333333333');
		expect(compute(2, '÷', 0)).toBeNaN();
	});
});
