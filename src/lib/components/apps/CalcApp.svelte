<script lang="ts">
	import {
		backspace,
		chooseOperator,
		clearAll,
		clearEntry,
		createCalc,
		equals,
		inputDecimal,
		inputDigit,
		negate,
		percent,
		type CalcOperator
	} from '#lib/utils/calculator';

	let state = $state(createCalc());

	function pressDigit(digit: string) {
		state = inputDigit(state, digit);
	}

	function pressOperator(operator: CalcOperator) {
		state = chooseOperator(state, operator);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (/^[0-9]$/.test(event.key)) {
			pressDigit(event.key);
		} else if (event.key === '.' || event.key === ',') {
			state = inputDecimal(state);
		} else if (event.key === '+') {
			pressOperator('+');
		} else if (event.key === '-') {
			pressOperator('-');
		} else if (event.key === '*' || event.key === 'x') {
			pressOperator('×');
		} else if (event.key === '/') {
			pressOperator('÷');
		} else if (event.key === 'Enter' || event.key === '=') {
			state = equals(state);
		} else if (event.key === 'Backspace') {
			state = backspace(state);
		} else if (event.key === 'Escape') {
			state = clearAll();
		} else {
			return;
		}
		event.preventDefault();
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="calc">
	<div class="calc-display" data-testid="calc-display" aria-live="polite">{state.display}</div>

	<div class="calc-grid">
		<button class="w95-button calc-key" onclick={() => (state = clearAll())}>C</button>
		<button class="w95-button calc-key" onclick={() => (state = clearEntry(state))}>CE</button>
		<button
			class="w95-button calc-key"
			aria-label="Backspace"
			onclick={() => (state = backspace(state))}
		>
			⌫
		</button>
		<button class="w95-button calc-key" onclick={() => pressOperator('÷')}>÷</button>

		<button class="w95-button calc-key" onclick={() => pressDigit('7')}>7</button>
		<button class="w95-button calc-key" onclick={() => pressDigit('8')}>8</button>
		<button class="w95-button calc-key" onclick={() => pressDigit('9')}>9</button>
		<button class="w95-button calc-key" onclick={() => pressOperator('×')}>×</button>

		<button class="w95-button calc-key" onclick={() => pressDigit('4')}>4</button>
		<button class="w95-button calc-key" onclick={() => pressDigit('5')}>5</button>
		<button class="w95-button calc-key" onclick={() => pressDigit('6')}>6</button>
		<button class="w95-button calc-key" onclick={() => pressOperator('-')}>-</button>

		<button class="w95-button calc-key" onclick={() => pressDigit('1')}>1</button>
		<button class="w95-button calc-key" onclick={() => pressDigit('2')}>2</button>
		<button class="w95-button calc-key" onclick={() => pressDigit('3')}>3</button>
		<button class="w95-button calc-key" onclick={() => pressOperator('+')}>+</button>

		<button class="w95-button calc-key" aria-label="Negate" onclick={() => (state = negate(state))}>
			±
		</button>
		<button class="w95-button calc-key" onclick={() => pressDigit('0')}>0</button>
		<button class="w95-button calc-key" onclick={() => (state = inputDecimal(state))}>.</button>
		<button class="w95-button calc-key calc-equals" onclick={() => (state = equals(state))}>
			=
		</button>
	</div>

	<div class="calc-foot">
		<button class="w95-button calc-key" onclick={() => (state = percent(state))}>%</button>
		<span class="calc-hint">Tip: the keyboard works too.</span>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">Calculator</div>
		<div class="statusbar-cell narrow">{state.operator ?? 'Ready'}</div>
	</div>
</div>
