<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { desktop } from '#lib/stores/desktop.svelte';
	import {
		MINE_LEVELS,
		chordReveal,
		countFlags,
		createGrid,
		flagAllMines,
		isWon,
		mineConfig,
		plantMines,
		revealCell,
		toggleFlag,
		type MineLevel
	} from '#lib/games/minesweeper';

	let {
		onrecord,
		onvariant,
		variant = 'beginner',
		paused = false
	}: {
		onrecord?: (value: number) => void;
		onvariant?: (level: MineLevel) => void;
		variant?: string;
		paused?: boolean;
	} = $props();

	type GameStatus = 'ready' | 'playing' | 'won' | 'lost';

	const config = $derived(mineConfig(variant));

	function initialGrid() {
		const start = mineConfig(variant);
		return createGrid(start.rows, start.cols);
	}

	let grid = $state(initialGrid());
	let status = $state<GameStatus>('ready');
	let flagMode = $state(false);
	let tabVisible = $state(true);
	let seconds = $state(0);

	let accumulated = 0;
	let runningSince: number | null = null;
	let ticker: number | null = null;
	let suppressTap = false;
	let longPressTimer: number | null = null;

	const windowActive = $derived(desktop.activeId === 'games' && !desktop.windows.games.minimized);
	const active = $derived(!paused && windowActive && tabVisible);
	const flagsLeft = $derived(config.mines - countFlags(grid));
	const statusText = $derived(
		status === 'won'
			? `You won in ${seconds} second${seconds === 1 ? '' : 's'}!`
			: status === 'lost'
				? 'Boom! Game over.'
				: status === 'playing'
					? paused
						? 'Paused'
						: 'Playing'
					: 'Ready — click a square to start'
	);

	function clock(): number {
		return typeof performance !== 'undefined' ? performance.now() : Date.now();
	}

	function updateSeconds() {
		const total = accumulated + (runningSince !== null ? clock() - runningSince : 0);
		seconds = Math.floor(total / 1000);
	}

	function stopTimer() {
		if (runningSince !== null) {
			accumulated += clock() - runningSince;
			runningSince = null;
		}
		if (ticker !== null) {
			window.clearInterval(ticker);
			ticker = null;
		}
		updateSeconds();
	}

	function startTimer() {
		if (runningSince !== null || status !== 'playing') return;
		runningSince = clock();
		if (ticker === null) ticker = window.setInterval(updateSeconds, 200);
	}

	$effect(() => {
		if (status === 'playing' && active) startTimer();
		else if (runningSince !== null) stopTimer();
	});

	function reset() {
		stopTimer();
		grid = createGrid(config.rows, config.cols);
		status = 'ready';
		flagMode = false;
		seconds = 0;
		accumulated = 0;
	}

	function finishWin(next: typeof grid) {
		status = 'won';
		stopTimer();
		grid = flagAllMines(next);
		onrecord?.(seconds);
	}

	function handleReveal(row: number, col: number) {
		if (suppressTap) {
			suppressTap = false;
			return;
		}
		if (paused || status === 'won' || status === 'lost') return;

		const cell = grid[row]?.[col];
		if (!cell) return;

		if (cell.revealed) {
			if (status !== 'playing') return;
			applyChord(row, col);
			return;
		}
		if (cell.flagged) return;

		let target = grid;
		if (status === 'ready') {
			target = plantMines(grid, config.mines, row, col);
			grid = target;
			status = 'playing';
			updateSeconds();
		}

		const result = revealCell(target, row, col);
		grid = result.grid;

		if (result.hitMine) {
			status = 'lost';
			stopTimer();
			return;
		}

		if (isWon(result.grid)) finishWin(result.grid);
	}

	function applyChord(row: number, col: number) {
		const result = chordReveal(grid, row, col);
		if (result.grid === grid) return;

		grid = result.grid;
		if (result.hitMine) {
			status = 'lost';
			stopTimer();
			return;
		}
		if (isWon(result.grid)) finishWin(result.grid);
	}

	function handleFlag(row: number, col: number) {
		if (paused || status === 'won' || status === 'lost') return;
		grid = toggleFlag(grid, row, col, config.mines);
	}

	function handleCellClick(row: number, col: number) {
		if (suppressTap) {
			suppressTap = false;
			return;
		}
		if (flagMode) handleFlag(row, col);
		else handleReveal(row, col);
	}

	function handlePointerDown(event: PointerEvent, row: number, col: number) {
		if (event.pointerType !== 'touch') return;
		if (paused || status === 'won' || status === 'lost') return;
		clearLongPress();
		longPressTimer = window.setTimeout(() => {
			longPressTimer = null;
			suppressTap = true;
			handleFlag(row, col);
		}, 450);
	}

	function clearLongPress() {
		if (longPressTimer !== null) {
			window.clearTimeout(longPressTimer);
			longPressTimer = null;
		}
	}

	function changeLevel(level: MineLevel) {
		if (level === config.id) return;
		stopTimer();
		onvariant?.(level);
	}

	function cellLabel(cell: (typeof grid)[number][number], row: number, col: number): string {
		const position = `Row ${row + 1} column ${col + 1}`;
		if (cell.wrong) return `${position}, wrong flag`;
		if (cell.flagged) return `${position}, flagged`;
		if (cell.revealed) {
			return cell.mine ? `${position}, mine` : `${position}, ${cell.adjacent} adjacent`;
		}
		return `${position}, covered`;
	}

	onMount(() => {
		const update = () => (tabVisible = document.visibilityState === 'visible');
		update();
		document.addEventListener('visibilitychange', update);
		return () => {
			document.removeEventListener('visibilitychange', update);
			clearLongPress();
		};
	});

	onDestroy(stopTimer);
</script>

<div class="minesweeper">
	<div class="mine-levels" role="group" aria-label="Difficulty">
		{#each Object.values(MINE_LEVELS) as level (level.id)}
			<button
				class="w95-button mine-level"
				class:active={config.id === level.id}
				onclick={() => changeLevel(level.id)}
				aria-pressed={config.id === level.id}
			>
				{level.label}
			</button>
		{/each}
		<button
			class="w95-button mine-flag-mode"
			class:active={flagMode}
			onclick={() => (flagMode = !flagMode)}
			aria-pressed={flagMode}
			title="Touch flag mode"
		>
			⚑ Flag
		</button>
	</div>

	<div class="mine-header">
		<span class="mine-led" aria-label="Mines remaining">{flagsLeft}</span>
		<button
			class="w95-button mine-face-button"
			onclick={reset}
			aria-label="New game"
			title="New game"
		>
			<span
				class="mine-face"
				class:lost={status === 'lost'}
				class:won={status === 'won'}
				aria-hidden="true"
			></span>
		</button>
		<span class="mine-led" aria-label="Time elapsed">{seconds}</span>
	</div>

	<div
		class="mine-grid"
		style="--mine-cols: {config.cols}"
		role="grid"
		aria-label="{config.label} minefield, {config.rows} by {config.cols}"
	>
		{#each grid as row, rowIndex (rowIndex)}
			{#each row as cell, colIndex (colIndex)}
				<button
					class="mine-cell n{cell.adjacent}"
					class:revealed={cell.revealed}
					class:hit={cell.revealed && cell.mine}
					class:num={cell.revealed && !cell.mine && cell.adjacent > 0}
					class:wrong={cell.wrong}
					disabled={status === 'won' || status === 'lost'}
					onclick={() => handleCellClick(rowIndex, colIndex)}
					onpointerdown={(event) => handlePointerDown(event, rowIndex, colIndex)}
					onpointerup={clearLongPress}
					onpointerleave={clearLongPress}
					onpointercancel={clearLongPress}
					onauxclick={(event) => {
						if (event.button === 1) {
							event.preventDefault();
							applyChord(rowIndex, colIndex);
						}
					}}
					oncontextmenu={(event) => {
						event.preventDefault();
						handleFlag(rowIndex, colIndex);
					}}
					aria-label={cellLabel(cell, rowIndex, colIndex)}
				>
					{#if cell.flagged}
						<span class="mine-flag" class:wrong-flag={cell.wrong} aria-hidden="true"></span>
					{:else if cell.revealed && cell.mine}
						<span class="mine-dot" aria-hidden="true"></span>
					{:else if cell.revealed && cell.adjacent > 0}
						{cell.adjacent}
					{/if}
				</button>
			{/each}
		{/each}
	</div>

	<p class="mine-status" role="status" aria-live="polite">{statusText}</p>
</div>
