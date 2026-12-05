<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { desktop } from '#lib/stores/desktop.svelte';
	import { playSound } from '#lib/utils/sounds';
	import { createRandomSeed, createSeededRng } from '#lib/games/rng';
	import {
		BOARD_HEIGHT,
		BOARD_WIDTH,
		createGame,
		turn,
		step,
		stepInterval,
		type Direction,
		type SnakeMode,
		type SnakeState
	} from '#lib/games/snake';

	let {
		onrecord,
		paused = false,
		variant = 'classic'
	}: {
		onrecord?: (value: number) => void;
		paused?: boolean;
		variant?: string;
	} = $props();

	const mode = $derived<SnakeMode>(variant === 'wrap' ? 'wrap' : 'classic');
	const CELL = 20;
	const WIDTH = BOARD_WIDTH * CELL;
	const HEIGHT = BOARD_HEIGHT * CELL;

	const KEYS: Record<string, Direction> = {
		ArrowUp: 'up',
		KeyW: 'up',
		ArrowDown: 'down',
		KeyS: 'down',
		ArrowLeft: 'left',
		KeyA: 'left',
		ArrowRight: 'right',
		KeyD: 'right'
	};

	const initialSeed = createRandomSeed();
	let seed = $state(initialSeed);
	let game = $state<SnakeState>(createGame(initialSeed));
	let status = $state<'ready' | 'playing' | 'over'>('ready');
	let tabVisible = $state(true);
	let canvas = $state<HTMLCanvasElement | undefined>(undefined);
	let rng = createSeededRng(initialSeed);
	let raf = 0;
	let lastTime = 0;
	let accumulator = 0;
	let dpr = 1;
	let swipeStart: { x: number; y: number } | null = null;

	const windowActive = $derived(desktop.activeId === 'games' && !desktop.windows.games.minimized);
	const active = $derived(!paused && windowActive && tabVisible);
	const statusText = $derived(
		status === 'over'
			? game.won
				? `You win — score ${game.score}`
				: `Game over — score ${game.score}`
			: paused
				? 'Paused'
				: status === 'playing'
					? `Playing — score ${game.score}`
					: 'Ready — press an arrow key or a direction to start'
	);

	function draw() {
		const ctx = canvas?.getContext('2d');
		if (!ctx) return;

		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.fillStyle = '#000000';
		ctx.fillRect(0, 0, WIDTH, HEIGHT);

		ctx.strokeStyle = '#101030';
		ctx.lineWidth = 1;
		for (let x = 1; x < BOARD_WIDTH; x += 1) {
			ctx.beginPath();
			ctx.moveTo(x * CELL + 0.5, 0);
			ctx.lineTo(x * CELL + 0.5, HEIGHT);
			ctx.stroke();
		}
		for (let y = 1; y < BOARD_HEIGHT; y += 1) {
			ctx.beginPath();
			ctx.moveTo(0, y * CELL + 0.5);
			ctx.lineTo(WIDTH, y * CELL + 0.5);
			ctx.stroke();
		}

		ctx.fillStyle = '#d00000';
		ctx.fillRect(game.food.x * CELL + 3, game.food.y * CELL + 3, CELL - 6, CELL - 6);
		ctx.strokeStyle = '#000000';
		ctx.strokeRect(game.food.x * CELL + 3.5, game.food.y * CELL + 3.5, CELL - 7, CELL - 7);

		game.body.forEach((cell, index) => {
			ctx.fillStyle = index === 0 ? '#00c800' : '#00a800';
			ctx.fillRect(cell.x * CELL + 1, cell.y * CELL + 1, CELL - 2, CELL - 2);
			ctx.strokeStyle = index === 0 ? '#004000' : '#006000';
			ctx.strokeRect(cell.x * CELL + 1.5, cell.y * CELL + 1.5, CELL - 3, CELL - 3);
		});
	}

	function frame(now: number) {
		if (!active) {
			raf = 0;
			return;
		}

		const dt = Math.min(now - lastTime, 100);
		lastTime = now;

		if (status === 'playing') {
			accumulator += dt;
			const interval = stepInterval(game.score);
			while (accumulator >= interval) {
				accumulator -= interval;
				const before = game.score;
				game = step(game, mode, rng);
				if (game.score > before) playSound('eat');
				if (game.over) break;
			}

			if (game.over) {
				status = 'over';
				playSound(game.won ? 'win' : 'drain');
				if (game.score > 0) onrecord?.(game.score);
			}
		}

		draw();
		raf = status === 'over' ? 0 : requestAnimationFrame(frame);
	}

	function startLoop() {
		if (raf || !active || status === 'over') return;
		lastTime = performance.now();
		accumulator = 0;
		raf = requestAnimationFrame(frame);
	}

	function stopLoop() {
		if (raf) {
			cancelAnimationFrame(raf);
			raf = 0;
		}
	}

	$effect(() => {
		if (active && status !== 'over') startLoop();
		else stopLoop();
	});

	function steer(direction: Direction) {
		if (paused || status === 'over') return;
		if (status === 'ready') status = 'playing';
		game = turn(game, direction);
	}

	function reset() {
		seed = createRandomSeed();
		game = createGame(seed);
		rng = createSeededRng(seed);
		status = 'ready';
		accumulator = 0;
		draw();
	}

	function handleKeyDown(event: KeyboardEvent) {
		if (paused) return;
		const direction = KEYS[event.code];
		if (!direction) return;
		event.preventDefault();
		steer(direction);
	}

	function handleSwipeStart(event: PointerEvent) {
		swipeStart = { x: event.clientX, y: event.clientY };
	}

	function handleSwipeEnd(event: PointerEvent) {
		if (!swipeStart) return;
		const dx = event.clientX - swipeStart.x;
		const dy = event.clientY - swipeStart.y;
		swipeStart = null;
		if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
		if (Math.abs(dx) > Math.abs(dy)) steer(dx > 0 ? 'right' : 'left');
		else steer(dy > 0 ? 'down' : 'up');
	}

	function handlePad(direction: Direction, event: PointerEvent) {
		event.preventDefault();
		steer(direction);
		canvas?.focus();
	}

	onMount(() => {
		const update = () => (tabVisible = document.visibilityState === 'visible');
		update();
		document.addEventListener('visibilitychange', update);

		if (canvas) {
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			canvas.width = WIDTH * dpr;
			canvas.height = HEIGHT * dpr;
			draw();
		}

		return () => {
			document.removeEventListener('visibilitychange', update);
			stopLoop();
		};
	});

	onDestroy(stopLoop);
</script>

<div class="snake" data-score={game.score} data-steps={game.steps}>
	<div class="snake-hud">
		<span class="game-led"><span>Score</span><strong>{game.score}</strong></span>
		<span class="game-led"><span>Length</span><strong>{game.body.length}</strong></span>
		<span class="game-led">
			<span>Mode</span><strong>{mode === 'wrap' ? 'Wrap' : 'Classic'}</strong>
		</span>
		<p class="snake-status" role="status">{statusText}</p>
	</div>

	<div class="snake-stage">
		<canvas
			class="snake-canvas"
			width={WIDTH}
			height={HEIGHT}
			tabindex="0"
			aria-label="Nibbles board. Use the arrow keys or WASD to steer, or swipe on touch."
			bind:this={canvas}
			onkeydown={handleKeyDown}
			onpointerdown={handleSwipeStart}
			onpointerup={handleSwipeEnd}
			onpointercancel={() => (swipeStart = null)}
		></canvas>

		{#if status === 'over'}
			<div class="snake-gameover" role="dialog" aria-label="Game over">
				<p class="snake-gameover-title">{game.won ? 'You Win!' : 'Game Over'}</p>
				<p class="snake-gameover-score">Score: {game.score}</p>
				<button class="w95-button" onclick={reset}>Play Again</button>
			</div>
		{/if}
	</div>

	<div class="snake-pad" aria-label="Touch controls">
		<button
			class="w95-button snake-key snake-left"
			aria-label="Move left"
			onpointerdown={(event) => handlePad('left', event)}
			oncontextmenu={(event) => event.preventDefault()}
		>
			◀
		</button>
		<button
			class="w95-button snake-key snake-up"
			aria-label="Move up"
			onpointerdown={(event) => handlePad('up', event)}
			oncontextmenu={(event) => event.preventDefault()}
		>
			▲
		</button>
		<button
			class="w95-button snake-key snake-down"
			aria-label="Move down"
			onpointerdown={(event) => handlePad('down', event)}
			oncontextmenu={(event) => event.preventDefault()}
		>
			▼
		</button>
		<button
			class="w95-button snake-key snake-right"
			aria-label="Move right"
			onpointerdown={(event) => handlePad('right', event)}
			oncontextmenu={(event) => event.preventDefault()}
		>
			▶
		</button>
	</div>
</div>
