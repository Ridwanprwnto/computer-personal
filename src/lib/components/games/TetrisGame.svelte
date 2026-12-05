<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { desktop } from '#lib/stores/desktop.svelte';
	import { playSound } from '#lib/utils/sounds';
	import { createRandomSeed, createSeededRng } from '#lib/games/rng';
	import {
		BOARD_COLS,
		BOARD_ROWS,
		SOFT_DROP_MS,
		cellsOf,
		createGame,
		gravityTick,
		hardDrop,
		move,
		previewCells,
		rotate,
		softDrop,
		stepInterval,
		type TetrisState,
		type TetrominoId
	} from '#lib/games/tetris';

	let { onrecord, paused = false }: { onrecord?: (value: number) => void; paused?: boolean } =
		$props();

	const CELL = 20;
	const WIDTH = BOARD_COLS * CELL;
	const HEIGHT = BOARD_ROWS * CELL;
	const PIECE_COLORS: Record<TetrominoId, string> = {
		I: '#00a8a8',
		O: '#f0c000',
		T: '#800080',
		S: '#00a800',
		Z: '#d00000',
		J: '#0000d8',
		L: '#e07000'
	};

	let game = $state<TetrisState>(createGame(createRandomSeed()));
	let tabVisible = $state(true);
	let canvas = $state<HTMLCanvasElement | undefined>(undefined);
	let rng = createSeededRng(createRandomSeed());
	let raf = 0;
	let lastTime = 0;
	let accumulator = 0;
	let softAccumulator = 0;
	let dpr = 1;
	let downPressed = false;

	const windowActive = $derived(desktop.activeId === 'games' && !desktop.windows.games.minimized);
	const active = $derived(!paused && windowActive && tabVisible);
	const statusText = $derived(
		game.status === 'over'
			? `Game over — score ${game.score}`
			: paused
				? 'Paused'
				: game.status === 'playing'
					? `Playing — score ${game.score}`
					: 'Ready — arrows, Space, or the pad below'
	);
	const preview = $derived(previewCells(game.next));

	function draw() {
		const ctx = canvas?.getContext('2d');
		if (!ctx) return;

		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.fillStyle = '#000000';
		ctx.fillRect(0, 0, WIDTH, HEIGHT);

		ctx.strokeStyle = '#141428';
		ctx.lineWidth = 1;
		for (let col = 1; col < BOARD_COLS; col += 1) {
			ctx.beginPath();
			ctx.moveTo(col * CELL + 0.5, 0);
			ctx.lineTo(col * CELL + 0.5, HEIGHT);
			ctx.stroke();
		}
		for (let row = 1; row < BOARD_ROWS; row += 1) {
			ctx.beginPath();
			ctx.moveTo(0, row * CELL + 0.5);
			ctx.lineTo(WIDTH, row * CELL + 0.5);
			ctx.stroke();
		}

		for (let row = 0; row < BOARD_ROWS; row += 1) {
			for (let col = 0; col < BOARD_COLS; col += 1) {
				const type = game.board[row][col];
				if (type) drawCell(ctx, col, row, PIECE_COLORS[type]);
			}
		}

		if (game.piece) {
			for (const cell of cellsOf(game.piece)) {
				if (cell.y >= 0) drawCell(ctx, cell.x, cell.y, PIECE_COLORS[game.piece.type]);
			}
		}
	}

	function drawCell(ctx: CanvasRenderingContext2D, col: number, row: number, color: string) {
		ctx.fillStyle = color;
		ctx.fillRect(col * CELL + 1, row * CELL + 1, CELL - 2, CELL - 2);
		ctx.strokeStyle = '#ffffff';
		ctx.strokeRect(col * CELL + 1.5, row * CELL + 1.5, CELL - 3, CELL - 3);
	}

	function apply(next: TetrisState) {
		const before = game;
		game = next;
		if (game.lines > before.lines) playSound('line');
		if (game.status === 'over' && before.status !== 'over') {
			playSound('drain');
			if (game.score > 0) onrecord?.(game.score);
		}
	}

	function frame(now: number) {
		if (!active) {
			raf = 0;
			return;
		}

		const dt = Math.min(now - lastTime, 100);
		lastTime = now;

		if (game.status === 'playing') {
			accumulator += dt;
			const interval = stepInterval(game.level);
			while (accumulator >= interval) {
				accumulator -= interval;
				const next = gravityTick(game, rng);
				apply(next);
				if (next.status === 'over') break;
			}
		} else {
			accumulator = 0;
		}

		if (downPressed && game.status === 'playing') {
			softAccumulator += dt;
			while (softAccumulator >= SOFT_DROP_MS) {
				softAccumulator -= SOFT_DROP_MS;
				const next = softDrop(game, rng);
				apply(next);
				if (next.status === 'over') break;
			}
		} else {
			softAccumulator = 0;
		}

		draw();
		raf = game.status === 'over' ? 0 : requestAnimationFrame(frame);
	}

	function startLoop() {
		if (raf || !active || game.status === 'over') return;
		lastTime = performance.now();
		accumulator = 0;
		softAccumulator = 0;
		raf = requestAnimationFrame(frame);
	}

	function stopLoop() {
		if (raf) {
			cancelAnimationFrame(raf);
			raf = 0;
		}
	}

	$effect(() => {
		if (active && game.status !== 'over') startLoop();
		else stopLoop();
	});

	function reset() {
		game = createGame(createRandomSeed());
		rng = createSeededRng(createRandomSeed());
		accumulator = 0;
		softAccumulator = 0;
		draw();
	}

	function handleKeyDown(event: KeyboardEvent) {
		if (paused || game.status === 'over') return;
		if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
			event.preventDefault();
			apply(move(game, -1));
		} else if (event.code === 'ArrowRight' || event.code === 'KeyD') {
			event.preventDefault();
			apply(move(game, 1));
		} else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
			event.preventDefault();
			downPressed = true;
		} else if (event.code === 'ArrowUp' || event.code === 'KeyW') {
			event.preventDefault();
			apply(rotate(game, 1));
		} else if (event.code === 'KeyZ') {
			event.preventDefault();
			apply(rotate(game, -1));
		} else if (event.code === 'Space') {
			event.preventDefault();
			if (!event.repeat) apply(hardDrop(game, rng));
		}
	}

	function handleKeyUp(event: KeyboardEvent) {
		if (event.code === 'ArrowDown' || event.code === 'KeyS') {
			event.preventDefault();
			downPressed = false;
		}
	}

	function handlePad(
		action: 'left' | 'right' | 'down' | 'rotate' | 'drop',
		pressed: boolean,
		event: PointerEvent
	) {
		event.preventDefault();
		if (paused || game.status === 'over') return;
		canvas?.focus();

		if (action === 'down') {
			downPressed = pressed;
			return;
		}
		if (!pressed) return;
		if (action === 'left') apply(move(game, -1));
		else if (action === 'right') apply(move(game, 1));
		else if (action === 'rotate') apply(rotate(game, 1));
		else apply(hardDrop(game, rng));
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

<div
	class="tetris"
	data-score={game.score}
	data-lines={game.lines}
	data-level={game.level}
	data-next={game.next}
>
	<div class="tetris-hud">
		<span class="game-led"><span>Score</span><strong>{game.score}</strong></span>
		<span class="game-led"><span>Lines</span><strong>{game.lines}</strong></span>
		<span class="game-led"><span>Level</span><strong>{game.level}</strong></span>
		<div class="tetris-next" aria-label="Next piece: {game.next}">
			<span class="tetris-next-label">Next</span>
			<div class="tetris-next-grid" aria-hidden="true">
				{#each Array.from({ length: 16 }, (_, i) => i) as cellIndex (cellIndex)}
					{@const x = cellIndex % 4}
					{@const y = Math.floor(cellIndex / 4)}
					<span
						class="tetris-next-cell"
						class:filled={preview.some((cell) => cell.x === x && cell.y === y)}
						style:background={preview.some((cell) => cell.x === x && cell.y === y)
							? PIECE_COLORS[game.next]
							: undefined}
					></span>
				{/each}
			</div>
		</div>
		<p class="tetris-status" role="status">{statusText}</p>
	</div>

	<div class="tetris-stage">
		<canvas
			class="tetris-canvas"
			width={WIDTH}
			height={HEIGHT}
			tabindex="0"
			aria-label="Tetris board. Arrows move and rotate, Space hard-drops."
			bind:this={canvas}
			onkeydown={handleKeyDown}
			onkeyup={handleKeyUp}
			onblur={() => (downPressed = false)}
		></canvas>

		{#if game.status === 'over'}
			<div class="tetris-gameover" role="dialog" aria-label="Game over">
				<p class="tetris-gameover-title">Game Over</p>
				<p class="tetris-gameover-score">Score: {game.score}</p>
				<button class="w95-button" onclick={reset}>Play Again</button>
			</div>
		{/if}
	</div>

	<div class="tetris-pad" aria-label="Touch controls">
		<button
			class="w95-button tetris-key tetris-left"
			aria-label="Move left"
			onpointerdown={(event) => handlePad('left', true, event)}
			onpointerup={(event) => handlePad('left', false, event)}
			oncontextmenu={(event) => event.preventDefault()}
		>
			◀
		</button>
		<button
			class="w95-button tetris-key tetris-rotate"
			aria-label="Rotate piece"
			onpointerdown={(event) => handlePad('rotate', true, event)}
			onpointerup={(event) => handlePad('rotate', false, event)}
			oncontextmenu={(event) => event.preventDefault()}
		>
			⟳
		</button>
		<button
			class="w95-button tetris-key tetris-right"
			aria-label="Move right"
			onpointerdown={(event) => handlePad('right', true, event)}
			onpointerup={(event) => handlePad('right', false, event)}
			oncontextmenu={(event) => event.preventDefault()}
		>
			▶
		</button>
		<button
			class="w95-button tetris-key tetris-down"
			aria-label="Soft drop"
			onpointerdown={(event) => handlePad('down', true, event)}
			onpointerup={(event) => handlePad('down', false, event)}
			onpointercancel={(event) => handlePad('down', false, event)}
			onpointerleave={(event) => handlePad('down', false, event)}
			oncontextmenu={(event) => event.preventDefault()}
		>
			▼
		</button>
		<button
			class="w95-button tetris-key tetris-drop"
			aria-label="Hard drop"
			onpointerdown={(event) => handlePad('drop', true, event)}
			onpointerup={(event) => handlePad('drop', false, event)}
			oncontextmenu={(event) => event.preventDefault()}
		>
			Drop
		</button>
	</div>
</div>
