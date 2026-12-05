<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { desktop } from '#lib/stores/desktop.svelte';
	import { playSound } from '#lib/utils/sounds';
	import { createRandomSeed, createSeededRng } from '#lib/games/rng';
	import {
		BALL_RADIUS,
		BRICK_HEIGHT,
		BRICK_WIDTH,
		PADDLE_HEIGHT,
		PADDLE_STEP,
		PADDLE_WIDTH,
		PADDLE_Y,
		PLAYFIELD_HEIGHT,
		PLAYFIELD_WIDTH,
		STEP_MS,
		createGame,
		launch,
		movePaddle,
		setPaddleX,
		tick,
		type BreakoutState
	} from '#lib/games/breakout';

	let { onrecord, paused = false }: { onrecord?: (value: number) => void; paused?: boolean } =
		$props();

	const WIDTH = PLAYFIELD_WIDTH;
	const HEIGHT = PLAYFIELD_HEIGHT;
	const ROW_COLORS = ['#d00000', '#f0c000', '#00a800', '#0000d8', '#c0c0c0'];

	let game = $state<BreakoutState>(createGame());
	let tabVisible = $state(true);
	let canvas = $state<HTMLCanvasElement | undefined>(undefined);
	let rng = createSeededRng(createRandomSeed());
	let raf = 0;
	let lastTime = 0;
	let accumulator = 0;
	let dpr = 1;
	let leftPressed = false;
	let rightPressed = false;
	let dragging = false;

	const windowActive = $derived(desktop.activeId === 'games' && !desktop.windows.games.minimized);
	const active = $derived(!paused && windowActive && tabVisible);
	const finished = $derived(game.status === 'over' || game.status === 'won');
	const statusText = $derived(
		game.status === 'won'
			? `Wall cleared — score ${game.score}`
			: game.status === 'over'
				? `Game over — score ${game.score}`
				: paused
					? 'Paused'
					: game.status === 'playing'
						? `Playing — score ${game.score}`
						: 'Ready — press Space or tap to launch'
	);

	function draw() {
		const ctx = canvas?.getContext('2d');
		if (!ctx) return;

		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.fillStyle = '#000000';
		ctx.fillRect(0, 0, WIDTH, HEIGHT);

		for (const brick of game.bricks) {
			if (!brick.alive) continue;
			ctx.fillStyle = ROW_COLORS[brick.row] ?? '#c0c0c0';
			ctx.fillRect(brick.x, brick.y, BRICK_WIDTH, BRICK_HEIGHT);
			ctx.strokeStyle = '#000000';
			ctx.strokeRect(brick.x + 0.5, brick.y + 0.5, BRICK_WIDTH - 1, BRICK_HEIGHT - 1);
		}

		ctx.fillStyle = '#c0c0c0';
		ctx.fillRect(game.paddleX, PADDLE_Y, PADDLE_WIDTH, PADDLE_HEIGHT);
		ctx.strokeStyle = '#ffffff';
		ctx.strokeRect(game.paddleX + 0.5, PADDLE_Y + 0.5, PADDLE_WIDTH - 1, PADDLE_HEIGHT - 1);

		ctx.beginPath();
		ctx.arc(game.ball.x, game.ball.y, BALL_RADIUS, 0, Math.PI * 2);
		ctx.fillStyle = '#ffffff';
		ctx.fill();
		ctx.strokeStyle = '#000000';
		ctx.stroke();
	}

	function advance() {
		const before = game;
		game = tick(game);

		if (game.score > before.score) playSound('target');
		if (before.ball.vy > 0 && game.ball.vy < 0 && game.status === 'playing') playSound('sling');
		if (game.lives < before.lives) playSound('drain');
		if (game.status === 'won' && before.status !== 'won') {
			playSound('win');
			if (game.score > 0) onrecord?.(game.score);
		}
		if (game.status === 'over' && before.status !== 'over' && game.score > 0) {
			onrecord?.(game.score);
		}
	}

	function frame(now: number) {
		if (!active) {
			raf = 0;
			return;
		}

		const dt = Math.min(now - lastTime, 100);
		lastTime = now;
		accumulator += dt;

		while (accumulator >= STEP_MS) {
			accumulator -= STEP_MS;
			if (!finished) {
				if (leftPressed) game = movePaddle(game, -PADDLE_STEP);
				if (rightPressed) game = movePaddle(game, PADDLE_STEP);
				if (game.status === 'playing') advance();
			}
		}

		draw();
		raf = finished ? 0 : requestAnimationFrame(frame);
	}

	function startLoop() {
		if (raf || !active || finished) return;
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
		if (active && !finished) startLoop();
		else stopLoop();
	});

	function serve() {
		if (game.status === 'ready') game = launch(game, rng);
	}

	function reset() {
		game = createGame();
		rng = createSeededRng(createRandomSeed());
		accumulator = 0;
		draw();
	}

	function handleKeyDown(event: KeyboardEvent) {
		if (paused || finished) return;
		if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
			leftPressed = true;
			event.preventDefault();
		} else if (event.code === 'ArrowRight' || event.code === 'KeyD') {
			rightPressed = true;
			event.preventDefault();
		} else if (event.code === 'Space') {
			event.preventDefault();
			if (!event.repeat) serve();
		}
	}

	function handleKeyUp(event: KeyboardEvent) {
		if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
			leftPressed = false;
			event.preventDefault();
		} else if (event.code === 'ArrowRight' || event.code === 'KeyD') {
			rightPressed = false;
			event.preventDefault();
		}
	}

	function pointerToBoard(event: PointerEvent): number {
		const rect = canvas?.getBoundingClientRect();
		if (!rect || rect.width === 0) return game.paddleX;
		return ((event.clientX - rect.left) / rect.width) * PLAYFIELD_WIDTH;
	}

	function handlePointerDown(event: PointerEvent) {
		event.preventDefault();
		canvas?.focus();
		dragging = true;
		canvas?.setPointerCapture(event.pointerId);
		game = setPaddleX(game, pointerToBoard(event) - PADDLE_WIDTH / 2);
		serve();
	}

	function handlePointerMove(event: PointerEvent) {
		if (!dragging) return;
		game = setPaddleX(game, pointerToBoard(event) - PADDLE_WIDTH / 2);
	}

	function handlePointerUp(event: PointerEvent) {
		dragging = false;
		canvas?.releasePointerCapture(event.pointerId);
	}

	function handlePad(side: 'left' | 'right', pressed: boolean, event: PointerEvent) {
		event.preventDefault();
		if (paused || finished) return;
		if (side === 'left') leftPressed = pressed;
		else rightPressed = pressed;
		if (pressed) canvas?.focus();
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
	class="breakout"
	data-score={game.score}
	data-lives={game.lives}
	data-paddle={Math.round(game.paddleX)}
>
	<div class="breakout-hud">
		<span class="game-led"><span>Score</span><strong>{game.score}</strong></span>
		<span class="game-led"><span>Lives</span><strong>{game.lives}</strong></span>
		<p class="breakout-status" role="status">{statusText}</p>
	</div>

	<div class="breakout-stage">
		<canvas
			class="breakout-canvas"
			width={WIDTH}
			height={HEIGHT}
			tabindex="0"
			aria-label="Breakout playfield. Use Left and Right to slide the paddle, Space to launch."
			bind:this={canvas}
			onkeydown={handleKeyDown}
			onkeyup={handleKeyUp}
			onpointerdown={handlePointerDown}
			onpointermove={handlePointerMove}
			onpointerup={handlePointerUp}
			onpointercancel={() => (dragging = false)}
			oncontextmenu={(event) => event.preventDefault()}
		></canvas>

		{#if finished}
			<div class="breakout-gameover" role="dialog" aria-label="Game over">
				<p class="breakout-gameover-title">{game.status === 'won' ? 'You Win!' : 'Game Over'}</p>
				<p class="breakout-gameover-score">Score: {game.score}</p>
				<button class="w95-button" onclick={reset}>Play Again</button>
			</div>
		{/if}
	</div>

	<div class="breakout-pad" aria-label="Touch controls">
		<button
			class="w95-button breakout-key"
			aria-label="Move paddle left"
			onpointerdown={(event) => handlePad('left', true, event)}
			onpointerup={(event) => handlePad('left', false, event)}
			onpointerleave={(event) => handlePad('left', false, event)}
			onpointercancel={(event) => handlePad('left', false, event)}
			oncontextmenu={(event) => event.preventDefault()}
		>
			◀
		</button>
		<button
			class="w95-button breakout-key"
			aria-label="Launch ball"
			onpointerdown={(event) => {
				event.preventDefault();
				canvas?.focus();
				serve();
			}}
			oncontextmenu={(event) => event.preventDefault()}
			disabled={game.status !== 'ready'}
		>
			Launch
		</button>
		<button
			class="w95-button breakout-key"
			aria-label="Move paddle right"
			onpointerdown={(event) => handlePad('right', true, event)}
			onpointerup={(event) => handlePad('right', false, event)}
			onpointerleave={(event) => handlePad('right', false, event)}
			onpointercancel={(event) => handlePad('right', false, event)}
			oncontextmenu={(event) => event.preventDefault()}
		>
			▶
		</button>
	</div>
</div>
