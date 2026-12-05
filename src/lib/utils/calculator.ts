export type CalcOperator = '+' | '-' | '×' | '÷';

export interface CalcState {
	/** Text currently shown on the display. */
	display: string;
	accumulator: number | null;
	operator: CalcOperator | null;
	/** When true, the next digit starts a fresh entry. */
	waiting: boolean;
	lastOperand: number | null;
	lastOperator: CalcOperator | null;
	error: boolean;
}

const MAX_DIGITS = 14;
const ERROR_TEXT = 'Error';

export function createCalc(): CalcState {
	return {
		display: '0',
		accumulator: null,
		operator: null,
		waiting: true,
		lastOperand: null,
		lastOperator: null,
		error: false
	};
}

export function formatNumber(value: number): string {
	if (!Number.isFinite(value)) return ERROR_TEXT;
	const rounded = Number.parseFloat(value.toPrecision(12));
	const text = String(rounded);
	if (text.length <= MAX_DIGITS) return text;
	return rounded.toExponential(6);
}

export function compute(a: number, operator: CalcOperator, b: number): number {
	switch (operator) {
		case '+':
			return a + b;
		case '-':
			return a - b;
		case '×':
			return a * b;
		case '÷':
			return b === 0 ? Number.NaN : a / b;
	}
}

export function inputDigit(state: CalcState, digit: string): CalcState {
	if (!/^[0-9]$/.test(digit)) return state;
	if (state.error) return { ...createCalc(), display: digit, waiting: false };
	if (state.waiting) return { ...state, display: digit, waiting: false };
	const digits = state.display.replace('-', '').replace('.', '').length;
	if (digits >= MAX_DIGITS) return state;
	const display = state.display === '0' ? digit : state.display + digit;
	return { ...state, display };
}

export function inputDecimal(state: CalcState): CalcState {
	if (state.error) return { ...createCalc(), display: '0.', waiting: false };
	if (state.waiting) return { ...state, display: '0.', waiting: false };
	if (state.display.includes('.')) return state;
	return { ...state, display: `${state.display}.` };
}

export function chooseOperator(state: CalcState, operator: CalcOperator): CalcState {
	if (state.error) return state;
	const value = Number.parseFloat(state.display);

	if (state.operator && !state.waiting) {
		const result = compute(state.accumulator ?? 0, state.operator, value);
		if (!Number.isFinite(result)) {
			return { ...createCalc(), display: ERROR_TEXT, error: true };
		}
		return {
			...state,
			display: formatNumber(result),
			accumulator: result,
			operator,
			waiting: true,
			lastOperator: null,
			lastOperand: null
		};
	}

	return { ...state, accumulator: value, operator, waiting: true };
}

export function equals(state: CalcState): CalcState {
	if (state.error) return state;

	if (state.operator) {
		const value = Number.parseFloat(state.display);
		const result = compute(state.accumulator ?? 0, state.operator, value);
		if (!Number.isFinite(result)) {
			return { ...createCalc(), display: ERROR_TEXT, error: true };
		}
		return {
			...state,
			display: formatNumber(result),
			accumulator: result,
			operator: null,
			waiting: true,
			lastOperator: state.operator,
			lastOperand: value
		};
	}

	if (state.lastOperator && state.lastOperand !== null) {
		const result = compute(Number.parseFloat(state.display), state.lastOperator, state.lastOperand);
		if (!Number.isFinite(result)) {
			return { ...createCalc(), display: ERROR_TEXT, error: true };
		}
		return { ...state, display: formatNumber(result), accumulator: result, waiting: true };
	}

	return state;
}

export function clearEntry(state: CalcState): CalcState {
	if (state.error) return createCalc();
	return { ...state, display: '0', waiting: true };
}

export function clearAll(): CalcState {
	return createCalc();
}

export function negate(state: CalcState): CalcState {
	if (state.error) return state;
	const value = Number.parseFloat(state.display);
	return { ...state, display: formatNumber(-value), waiting: false };
}

export function percent(state: CalcState): CalcState {
	if (state.error) return state;
	const value = Number.parseFloat(state.display) / 100;
	return { ...state, display: formatNumber(value), waiting: false };
}

export function backspace(state: CalcState): CalcState {
	if (state.error || state.waiting) return state;
	const display = state.display.slice(0, -1);
	return { ...state, display: display === '' || display === '-' ? '0' : display };
}
