<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import Matter from 'matter-js';
	import type {
		Body as MatterBody,
		Constraint as MatterConstraint,
		Engine as MatterEngine
	} from 'matter-js';
	import { desktop } from '#lib/stores/desktop.svelte';

	const { Bodies, Body, Composite, Constraint, Engine, Events } = Matter;
	import {
		BALL_RADIUS,
		BALLS_PER_GAME,
		BUMPERS,
		BUMPER_SCORE,
		CATEGORY_BALL,
		CATEGORY_FLIPPER,
		CATEGORY_TABLE,
		LAUNCH_VELOCITY,
		LEFT_FLIPPER,
		RIGHT_FLIPPER,
		SLOPES,
		SPAWN_POINT,
		TABLE_HEIGHT,
		TABLE_WIDTH,
		WALLS,
		flipperAngularVelocity,
		flipperCenter,
		flipperTarget,
		isDrained,
		type FlipperDef
	} from '#lib/games/pinball-table';

	let { onrecord, paused = false }: { onrecord?: (value: number) => void; paused?: boolean } =
		$props();

	let score = $state(0);
	let balls = $state(BALLS_PER_GAME);
	let status = $state<'ready' | 'playing' | 'over'>('ready');
	let tabVisible = $state(true);
	let canvas = $state<HTMLCanvasElement | undefined>(undefined);
	let engineReady = $state(false);

	const windowActive = $derived(desktop.activeId === 'games' && !desktop.windows.games.minimized);
	const active = $derived(!paused && windowActive && tabVisible);
	const statusText = $derived(
		status === 'over'
			? `Game over — final score ${score}`
			: paused
				? 'Paused'
				: status === 'playing'
					? 'Playing'
					: 'Ready — press Space to launch'
	);

	let leftPressed = false;
	let rightPressed = false;
	let engine: MatterEngine | null = null;
	let ball: MatterBody | null = null;
	let leftFlipperBody: MatterBody | null = null;
	let rightFlipperBody: MatterBody | null = null;
	let leftFlipperPin: MatterConstraint | null = null;
	let rightFlipperPin: MatterConstraint | null = null;
	let bumperBodies: MatterBody[] = [];
	let flash: { index: number; until: number } | null = null;
	let raf = 0;
	let accumulator = 0;
	let lastTime = 0;
	let dpr = 1;

	const STEP = 1000 / 120;

	function spawnBall(world: MatterEngine['world']) {
		if (ball) Composite.remove(world, ball);
		ball = Bodies.circle(SPAWN_POINT.x, SPAWN_POINT.y, BALL_RADIUS, {
			label: 'ball',
			restitution: 0.4,
			friction: 0.005,
			frictionAir: 0.001,
			density: 0.002,
			collisionFilter: { category: CATEGORY_BALL, mask: CATEGORY_TABLE | CATEGORY_FLIPPER }
		});
		Body.setStatic(ball, true);
		Composite.add(world, ball);
	}

	function createFlipper(def: FlipperDef) {
		const center = flipperCenter(def, def.restAngle);
		const body = Bodies.rectangle(center.x, center.y, def.length, 10, {
			label: 'flipper',
			friction: 0.05,
			restitution: 0.25,
			density: 0.05,
			frictionAir: 0.5,
			collisionFilter: { category: CATEGORY_FLIPPER, mask: CATEGORY_BALL }
		});
		Body.setAngle(body, def.restAngle);
		const pin = Constraint.create({
			pointA: { x: def.pivot.x, y: def.pivot.y },
			bodyB: body,
			// Matter stores pointB as a world-space offset from the body centre.
			pointB: { x: def.pivot.x - center.x, y: def.pivot.y - center.y },
			stiffness: 1,
			length: 0,
			render: { visible: false }
		});
		return { body, pin };
	}

	function resetFlipper(def: FlipperDef, body: MatterBody | null, pin: MatterConstraint | null) {
		if (!body) return;
		const center = flipperCenter(def, def.restAngle);
		Body.setVelocity(body, { x: 0, y: 0 });
		Body.setAngularVelocity(body, 0);
		Body.setAngle(body, def.restAngle);
		Body.setPosition(body, center);
		if (pin) {
			pin.pointB = { x: def.pivot.x - center.x, y: def.pivot.y - center.y };
			(pin as MatterConstraint & { angleB: number }).angleB = def.restAngle;
		}
	}

	function driveFlipper(def: FlipperDef, body: MatterBody | null, pressed: boolean) {
		if (!body) return;
		const target = flipperTarget(def, pressed);
		Body.setAngularVelocity(body, flipperAngularVelocity(body.angle, target));
	}

	function launch() {
		if (status !== 'ready' || !ball || paused) return;
		Body.setStatic(ball, false);
		Body.setVelocity(ball, LAUNCH_VELOCITY);
		status = 'playing';
	}

	function handleDrain() {
		if (status !== 'playing') return;
		balls -= 1;
		if (balls > 0) {
			spawnBall(engine!.world);
			status = 'ready';
		} else {
			status = 'over';
			stopLoop();
			draw(performance.now());
			if (score > 0) onrecord?.(score);
		}
	}

	function reset() {
		score = 0;
		balls = BALLS_PER_GAME;
		status = 'ready';
		flash = null;
		if (!engine) return;
		resetFlipper(LEFT_FLIPPER, leftFlipperBody, leftFlipperPin);
		resetFlipper(RIGHT_FLIPPER, rightFlipperBody, rightFlipperPin);
		spawnBall(engine.world);
		startLoop();
	}

	function drawFlipper(ctx: CanvasRenderingContext2D, flipper: FlipperDef, angle: number) {
		ctx.save();
		ctx.translate(flipper.pivot.x, flipper.pivot.y);
		ctx.rotate(angle);
		ctx.fillStyle = '#e02020';
		ctx.strokeStyle = '#600000';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.roundRect(0, -5, flipper.length, 10, 5);
		ctx.fill();
		ctx.stroke();
		ctx.restore();
	}

	function draw(now: number) {
		const ctx = canvas?.getContext('2d');
		if (!ctx) return;

		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

		ctx.fillStyle = '#808080';
		for (const wall of WALLS) ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

		for (const slope of SLOPES) {
			const cx = (slope.x1 + slope.x2) / 2;
			const cy = (slope.y1 + slope.y2) / 2;
			const length = Math.hypot(slope.x2 - slope.x1, slope.y2 - slope.y1);
			const angle = Math.atan2(slope.y2 - slope.y1, slope.x2 - slope.x1);
			ctx.save();
			ctx.translate(cx, cy);
			ctx.rotate(angle);
			ctx.fillStyle = '#808080';
			ctx.fillRect(-length / 2, -slope.thickness / 2, length, slope.thickness);
			ctx.restore();
		}

		BUMPERS.forEach((bumper, index) => {
			const flashing = flash?.index === index && now < flash.until;
			const radius = bumper.radius + (flashing ? 3 : 0);
			ctx.beginPath();
			ctx.arc(bumper.x, bumper.y, radius, 0, Math.PI * 2);
			ctx.fillStyle = flashing ? '#ffff00' : '#d8d8d8';
			ctx.fill();
			ctx.lineWidth = 3;
			ctx.strokeStyle = flashing ? '#ff0000' : '#800000';
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(bumper.x, bumper.y, radius * 0.4, 0, Math.PI * 2);
			ctx.fillStyle = flashing ? '#ff0000' : '#c00000';
			ctx.fill();
		});

		if (leftFlipperBody) drawFlipper(ctx, LEFT_FLIPPER, leftFlipperBody.angle);
		if (rightFlipperBody) drawFlipper(ctx, RIGHT_FLIPPER, rightFlipperBody.angle);

		if (ball) {
			const { x, y } = ball.position;
			ctx.beginPath();
			ctx.arc(x, y, BALL_RADIUS, 0, Math.PI * 2);
			ctx.fillStyle = '#808080';
			ctx.fill();
			ctx.lineWidth = 1;
			ctx.strokeStyle = '#202020';
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(x - BALL_RADIUS * 0.3, y - BALL_RADIUS * 0.3, BALL_RADIUS * 0.3, 0, Math.PI * 2);
			ctx.fillStyle = '#e8e8e8';
			ctx.fill();
		}

		if (status === 'ready' && ball) {
			ctx.fillStyle = '#000080';
			ctx.font = 'bold 12px monospace';
			ctx.textAlign = 'center';
			ctx.fillText('PRESS SPACE', TABLE_WIDTH / 2, TABLE_HEIGHT - 30);
		}
	}

	function frame(now: number) {
		if (!engine || !active) {
			raf = 0;
			return;
		}
		const dt = Math.min(now - lastTime, 100);
		lastTime = now;
		accumulator += dt;

		while (accumulator >= STEP) {
			driveFlipper(LEFT_FLIPPER, leftFlipperBody, leftPressed);
			driveFlipper(RIGHT_FLIPPER, rightFlipperBody, rightPressed);
			Engine.update(engine, STEP);
			accumulator -= STEP;
		}

		if (flash && now >= flash.until) flash = null;
		draw(now);
		raf = status === 'over' ? 0 : requestAnimationFrame(frame);
	}

	function startLoop() {
		if (raf || !engine || !active || status === 'over') return;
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
		if (active && engineReady && status !== 'over') startLoop();
		else stopLoop();
	});

	function handleKeyDown(event: KeyboardEvent) {
		if (paused) return;
		if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
			leftPressed = true;
			event.preventDefault();
		} else if (event.code === 'ArrowRight' || event.code === 'KeyD') {
			rightPressed = true;
			event.preventDefault();
		} else if (event.code === 'Space') {
			event.preventDefault();
			if (!event.repeat) launch();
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

	function handleBlur() {
		leftPressed = false;
		rightPressed = false;
	}

	function handlePad(side: 'left' | 'right', pressed: boolean, event: PointerEvent) {
		event.preventDefault();
		if (paused) return;
		if (side === 'left') leftPressed = pressed;
		else rightPressed = pressed;
		if (pressed) canvas?.focus();
	}

	onMount(() => {
		const update = () => (tabVisible = document.visibilityState === 'visible');
		update();
		document.addEventListener('visibilitychange', update);

		if (!canvas) return;
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		canvas.width = TABLE_WIDTH * dpr;
		canvas.height = TABLE_HEIGHT * dpr;

		engine = Engine.create({
			gravity: { x: 0, y: 0.9, scale: 0.001 },
			positionIterations: 12,
			velocityIterations: 10,
			constraintIterations: 4
		});

		const statics: MatterBody[] = [];
		for (const wall of WALLS) {
			statics.push(
				Bodies.rectangle(wall.x + wall.w / 2, wall.y + wall.h / 2, wall.w, wall.h, {
					isStatic: true,
					friction: 0.1,
					collisionFilter: { category: CATEGORY_TABLE, mask: CATEGORY_BALL }
				})
			);
		}
		for (const slope of SLOPES) {
			const length = Math.hypot(slope.x2 - slope.x1, slope.y2 - slope.y1);
			const angle = Math.atan2(slope.y2 - slope.y1, slope.x2 - slope.x1);
			statics.push(
				Bodies.rectangle(
					(slope.x1 + slope.x2) / 2,
					(slope.y1 + slope.y2) / 2,
					length,
					slope.thickness,
					{
						isStatic: true,
						angle,
						friction: 0.1,
						collisionFilter: { category: CATEGORY_TABLE, mask: CATEGORY_BALL }
					}
				)
			);
		}
		bumperBodies = BUMPERS.map((bumper) =>
			Bodies.circle(bumper.x, bumper.y, bumper.radius, {
				isStatic: true,
				label: 'bumper',
				restitution: 0.9,
				collisionFilter: { category: CATEGORY_TABLE, mask: CATEGORY_BALL }
			})
		);

		const left = createFlipper(LEFT_FLIPPER);
		const right = createFlipper(RIGHT_FLIPPER);
		leftFlipperBody = left.body;
		leftFlipperPin = left.pin;
		rightFlipperBody = right.body;
		rightFlipperPin = right.pin;

		Composite.add(engine.world, [
			...statics,
			...bumperBodies,
			leftFlipperBody,
			leftFlipperPin,
			rightFlipperBody,
			rightFlipperPin
		]);
		spawnBall(engine.world);

		Events.on(engine, 'collisionStart', (event) => {
			if (!ball) return;
			for (const pair of event.pairs) {
				const { bodyA, bodyB } = pair;
				const other = bodyA === ball ? bodyB : bodyB === ball ? bodyA : null;
				if (!other || other.label !== 'bumper') continue;
				const index = bumperBodies.indexOf(other);
				if (index < 0) continue;
				score += BUMPER_SCORE;
				flash = { index, until: performance.now() + 160 };
				const dx = ball.position.x - other.position.x;
				const dy = ball.position.y - other.position.y;
				const length = Math.hypot(dx, dy) || 1;
				Body.setVelocity(ball, { x: (dx / length) * 8, y: (dy / length) * 8 });
			}
		});

		Events.on(engine, 'afterUpdate', () => {
			if (ball && status === 'playing' && isDrained(ball.position.x, ball.position.y)) {
				handleDrain();
			}
		});

		engineReady = true;
		lastTime = performance.now();
		raf = requestAnimationFrame(frame);
		canvas.focus();

		return () => {
			document.removeEventListener('visibilitychange', update);
			stopLoop();
			leftPressed = false;
			rightPressed = false;
			if (engine) {
				Events.off(engine, 'collisionStart');
				Events.off(engine, 'afterUpdate');
				Engine.clear(engine);
				engine = null;
			}
			ball = null;
			leftFlipperBody = null;
			rightFlipperBody = null;
			leftFlipperPin = null;
			rightFlipperPin = null;
			bumperBodies = [];
			engineReady = false;
		};
	});

	onDestroy(stopLoop);
</script>

<div class="pinball">
	<div class="pin-hud">
		<div class="pin-stat">
			<span>Score</span>
			<strong>{score}</strong>
		</div>
		<div class="pin-stat">
			<span>Balls</span>
			<strong>{balls}</strong>
		</div>
		<p class="pin-status" role="status" aria-live="polite">{statusText}</p>
		<dl class="pin-keys">
			<dt>← / A</dt>
			<dd>Left flipper</dd>
			<dt>→ / D</dt>
			<dd>Right flipper</dd>
			<dt>Space</dt>
			<dd>Launch ball</dd>
		</dl>
		<button class="w95-button" onclick={reset}>New Game</button>
	</div>

	<div class="pin-stage">
		<canvas
			class="pin-canvas"
			width={TABLE_WIDTH}
			height={TABLE_HEIGHT}
			tabindex="0"
			aria-label="Pinball table. Use arrow keys for flippers and Space to launch."
			bind:this={canvas}
			onkeydown={handleKeyDown}
			onkeyup={handleKeyUp}
			onblur={handleBlur}
			onpointerdown={() => canvas?.focus()}
		></canvas>

		{#if status === 'over'}
			<div class="pin-gameover" role="dialog" aria-label="Game over">
				<p class="pin-gameover-title">Game Over</p>
				<p class="pin-gameover-score">Score: {score}</p>
				<button class="w95-button" onclick={reset}>Play Again</button>
			</div>
		{/if}
	</div>

	<div class="pin-touch" aria-label="Touch controls">
		<button
			class="w95-button pin-pad"
			aria-label="Left flipper"
			onpointerdown={(event) => handlePad('left', true, event)}
			onpointerup={(event) => handlePad('left', false, event)}
			onpointerleave={(event) => handlePad('left', false, event)}
			onpointercancel={(event) => handlePad('left', false, event)}
			oncontextmenu={(event) => event.preventDefault()}
		>
			◀
		</button>
		<button
			class="w95-button pin-pad"
			aria-label="Launch ball"
			onclick={() => launch()}
			disabled={status !== 'ready'}
		>
			Launch
		</button>
		<button
			class="w95-button pin-pad"
			aria-label="Right flipper"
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
