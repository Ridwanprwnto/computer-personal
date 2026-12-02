<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import Matter from 'matter-js';
	import type {
		Body as MatterBody,
		Constraint as MatterConstraint,
		Engine as MatterEngine
	} from 'matter-js';
	import { desktop } from '#lib/stores/desktop.svelte';
	import { playSound } from '#lib/utils/sounds';

	const { Bodies, Body, Composite, Constraint, Engine, Events } = Matter;
	import {
		BALL_RADIUS,
		BALLS_PER_GAME,
		BUMPERS,
		BUMPER_SCORE,
		CATEGORY_BALL,
		CATEGORY_FLIPPER,
		CATEGORY_TABLE,
		DROP_TARGETS,
		DROP_TARGET_BONUS,
		DROP_TARGET_SCORE,
		LAUNCH_CHARGE_MS,
		LAUNCH_VELOCITY,
		LEFT_FLIPPER,
		PLAYFIELD_CENTER_X,
		RIGHT_FLIPPER,
		SLINGSHOTS,
		SLINGSHOT_SCORE,
		SLOPES,
		SPAWN_POINT,
		TABLE_HEIGHT,
		TABLE_WIDTH,
		WALLS,
		flipperAngularVelocity,
		flipperCenter,
		flipperTarget,
		isDrained,
		type FlipperDef,
		type Slope,
		type WallRect
	} from '#lib/games/pinball-table';
	import {
		BALL_SAVE_WINDOW_MS,
		COMBO_WINDOW_MS,
		isBallSaveActive,
		multiplierForCombo,
		nextCombo,
		scoreForHit
	} from '#lib/games/pinball-scoring';

	let { onrecord, paused = false }: { onrecord?: (value: number) => void; paused?: boolean } =
		$props();

	let score = $state(0);
	let balls = $state(BALLS_PER_GAME);
	let status = $state<'ready' | 'playing' | 'over'>('ready');
	let combo = $state(0);
	let charging = $state(false);
	let charge = $state(0);
	let ballSaveAvailable = $state(false);
	let targetDown = $state<boolean[]>(DROP_TARGETS.map(() => false));
	let tabVisible = $state(true);
	let canvas = $state<HTMLCanvasElement | undefined>(undefined);
	let engineReady = $state(false);

	const windowActive = $derived(desktop.activeId === 'games' && !desktop.windows.games.minimized);
	const active = $derived(!paused && windowActive && tabVisible);
	const multiplier = $derived(multiplierForCombo(combo));
	const targetsDown = $derived(targetDown.filter(Boolean).length);
	const statusText = $derived(
		status === 'over'
			? `Game over — final score ${score}`
			: paused
				? 'Paused'
				: status === 'playing'
					? 'Playing'
					: charging
						? 'Charging launch'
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
	let slingshotBodies: MatterBody[] = [];
	let targetBodies: MatterBody[] = [];
	let flash: { index: number; until: number } | null = null;
	let slingFlash: { index: number; until: number } | null = null;
	let raf = 0;
	let accumulator = 0;
	let lastTime = 0;
	let dpr = 1;
	let chargeStartedAt = 0;
	let lastHitAt = 0;
	let ballSaveUntil = 0;
	let targetResetAt = 0;
	let popupId = 0;
	let popups: { id: number; x: number; y: number; text: string; until: number }[] = [];
	let toast: { text: string; until: number } | null = null;
	let trail: { x: number; y: number; at: number }[] = [];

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
		charging = false;
		charge = 0;
		trail = [];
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

	function launch(power = 1) {
		if (status !== 'ready' || !ball || paused) return;
		const strength = 0.78 + Math.min(1, Math.max(0, power)) * 0.22;
		Body.setStatic(ball, false);
		Body.setVelocity(ball, {
			x: LAUNCH_VELOCITY.x * strength,
			y: LAUNCH_VELOCITY.y * strength
		});
		status = 'playing';
		charging = false;
		charge = 0;
		ballSaveAvailable = true;
		ballSaveUntil = performance.now() + BALL_SAVE_WINDOW_MS;
		combo = 0;
		lastHitAt = 0;
		playSound('launch');
	}

	function beginCharge() {
		if (paused || status !== 'ready' || charging) return;
		charging = true;
		charge = 0;
		chargeStartedAt = performance.now();
	}

	function endCharge() {
		if (!charging) return;
		const power = charge;
		charging = false;
		charge = 0;
		launch(power);
	}

	function cancelCharge() {
		charging = false;
		charge = 0;
	}

	function resetDropTargets() {
		targetDown = DROP_TARGETS.map(() => false);
		targetResetAt = 0;
		for (const body of targetBodies) body.collisionFilter.mask = CATEGORY_BALL;
	}

	function showToast(text: string, now: number, duration = 1400) {
		toast = { text, until: now + duration };
	}

	function registerHit(base: number, x: number, y: number, now: number) {
		if (status !== 'playing') return;
		combo = nextCombo(combo, lastHitAt, now);
		lastHitAt = now;
		const points = scoreForHit(base, combo);
		const hitMultiplier = multiplierForCombo(combo);
		score += points;
		popups = [
			...popups.slice(-7),
			{
				id: popupId++,
				x,
				y,
				text: hitMultiplier > 1 ? `+${points} x${hitMultiplier}` : `+${points}`,
				until: now + 900
			}
		];
	}

	function kickBall(body: MatterBody, boost: number, absolute = false) {
		if (!ball) return;
		const dx = ball.position.x - body.position.x;
		const dy = ball.position.y - body.position.y;
		const length = Math.hypot(dx, dy) || 1;
		const vx = absolute ? 0 : ball.velocity.x;
		const vy = absolute ? 0 : ball.velocity.y;
		const speed = Math.hypot(vx + (dx / length) * boost, vy + (dy / length) * boost);
		const maxSpeed = 20;
		const scale = speed > maxSpeed ? maxSpeed / speed : 1;
		Body.setVelocity(ball, {
			x: (vx + (dx / length) * boost) * scale,
			y: (vy + (dy / length) * boost) * scale
		});
	}

	function hitBumper(body: MatterBody, now: number) {
		const index = bumperBodies.indexOf(body);
		if (index < 0) return;
		registerHit(BUMPER_SCORE, ball!.position.x, ball!.position.y, now);
		flash = { index, until: now + 160 };
		kickBall(body, 8, true);
		playSound('bumper');
	}

	function hitSlingshot(body: MatterBody, now: number) {
		const index = slingshotBodies.indexOf(body);
		if (index >= 0) slingFlash = { index, until: now + 150 };
		registerHit(SLINGSHOT_SCORE, ball!.position.x, ball!.position.y, now);
		kickBall(body, 5);
		playSound('sling');
	}

	function hitTarget(body: MatterBody, now: number) {
		const index = targetBodies.indexOf(body);
		if (index < 0 || targetDown[index]) return;
		targetDown = targetDown.map((down, targetIndex) => (targetIndex === index ? true : down));
		body.collisionFilter.mask = 0;
		registerHit(DROP_TARGET_SCORE, ball!.position.x, ball!.position.y, now);
		playSound('target');

		if (targetDown.every(Boolean)) {
			score += DROP_TARGET_BONUS;
			showToast('TARGET BANK CLEARED', now);
			targetResetAt = now + 1500;
			playSound('bonus');
		}
	}

	function handleDrain(now: number) {
		if (status !== 'playing') return;
		if (isBallSaveActive(ballSaveAvailable, ballSaveUntil, now)) {
			ballSaveAvailable = false;
			ballSaveUntil = 0;
			combo = 0;
			lastHitAt = 0;
			showToast('BALL SAVED', now);
			playSound('bonus');
			spawnBall(engine!.world);
			status = 'ready';
			return;
		}

		balls -= 1;
		combo = 0;
		lastHitAt = 0;
		ballSaveAvailable = false;
		ballSaveUntil = 0;
		playSound('drain');

		if (balls > 0) {
			resetDropTargets();
			spawnBall(engine!.world);
			status = 'ready';
			showToast(`BALL ${BALLS_PER_GAME - balls + 1}`, now);
		} else {
			status = 'over';
			stopLoop();
			draw(now);
			if (score > 0) onrecord?.(score);
		}
	}

	function reset() {
		score = 0;
		balls = BALLS_PER_GAME;
		status = 'ready';
		combo = 0;
		flash = null;
		slingFlash = null;
		cancelCharge();
		ballSaveAvailable = false;
		ballSaveUntil = 0;
		lastHitAt = 0;
		popups = [];
		toast = null;
		trail = [];
		if (!engine) return;
		resetDropTargets();
		resetFlipper(LEFT_FLIPPER, leftFlipperBody, leftFlipperPin);
		resetFlipper(RIGHT_FLIPPER, rightFlipperBody, rightFlipperPin);
		spawnBall(engine.world);
		startLoop();
	}

	function setFlipper(side: 'left' | 'right', pressed: boolean) {
		if (side === 'left') {
			if (pressed && !leftPressed) playSound('flipper');
			leftPressed = pressed;
		} else {
			if (pressed && !rightPressed) playSound('flipper');
			rightPressed = pressed;
		}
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
		ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
		ctx.beginPath();
		ctx.roundRect(2, -4, flipper.length - 6, 3, 1.5);
		ctx.fill();
		ctx.restore();

		ctx.beginPath();
		ctx.arc(flipper.pivot.x, flipper.pivot.y, 4, 0, Math.PI * 2);
		ctx.fillStyle = '#b0b0b0';
		ctx.fill();
		ctx.strokeStyle = '#404040';
		ctx.lineWidth = 1;
		ctx.stroke();
	}

	function drawWall(ctx: CanvasRenderingContext2D, wall: WallRect) {
		ctx.fillStyle = '#707070';
		ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
		ctx.fillStyle = '#b0b0b0';
		ctx.fillRect(wall.x, wall.y, wall.w, 1);
		ctx.fillRect(wall.x, wall.y, 1, wall.h);
		ctx.fillStyle = '#404040';
		ctx.fillRect(wall.x, wall.y + wall.h - 1, wall.w, 1);
		ctx.fillRect(wall.x + wall.w - 1, wall.y, 1, wall.h);
	}

	function drawBar(
		ctx: CanvasRenderingContext2D,
		slope: Slope,
		fill: string,
		stroke?: string,
		highlight?: string
	) {
		const cx = (slope.x1 + slope.x2) / 2;
		const cy = (slope.y1 + slope.y2) / 2;
		const length = Math.hypot(slope.x2 - slope.x1, slope.y2 - slope.y1);
		const angle = Math.atan2(slope.y2 - slope.y1, slope.x2 - slope.x1);
		ctx.save();
		ctx.translate(cx, cy);
		ctx.rotate(angle);
		ctx.fillStyle = fill;
		ctx.fillRect(-length / 2, -slope.thickness / 2, length, slope.thickness);
		if (stroke) {
			ctx.strokeStyle = stroke;
			ctx.lineWidth = 1;
			ctx.strokeRect(-length / 2, -slope.thickness / 2, length, slope.thickness);
		}
		if (highlight) {
			ctx.fillStyle = highlight;
			ctx.fillRect(-length / 2 + 1, -slope.thickness / 2 + 1, length - 2, 1.5);
		}
		ctx.restore();
	}

	function drawSlingshot(ctx: CanvasRenderingContext2D, slope: Slope, lit: boolean) {
		const cx = (slope.x1 + slope.x2) / 2;
		const cy = (slope.y1 + slope.y2) / 2;
		const length = Math.hypot(slope.x2 - slope.x1, slope.y2 - slope.y1);
		const angle = Math.atan2(slope.y2 - slope.y1, slope.x2 - slope.x1);
		const half = slope.thickness / 2;
		ctx.save();
		ctx.translate(cx, cy);
		ctx.rotate(angle);
		ctx.fillStyle = '#d00000';
		ctx.fillRect(-length / 2, -half, length, slope.thickness);
		ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
		ctx.fillRect(-length / 2 + 4, -half + 2, length - 8, 2);
		ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
		ctx.fillRect(-length / 2 + 4, half - 4, length - 8, 2);
		ctx.strokeStyle = '#500000';
		ctx.lineWidth = 1;
		ctx.strokeRect(-length / 2, -half, length, slope.thickness);
		for (const side of [-1, 1]) {
			ctx.beginPath();
			ctx.arc((length / 2 - 4) * side, 0, 2.5, 0, Math.PI * 2);
			ctx.fillStyle = '#ffff00';
			ctx.fill();
			ctx.strokeStyle = '#606000';
			ctx.stroke();
		}
		if (lit) {
			ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
			ctx.fillRect(-length / 2, -half, length, slope.thickness);
		}
		ctx.restore();
	}

	function drawChevron(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		up: boolean,
		color: string
	) {
		ctx.strokeStyle = color;
		ctx.lineWidth = 2;
		ctx.beginPath();
		if (up) {
			ctx.moveTo(x - 5, y + 4);
			ctx.lineTo(x, y - 3);
			ctx.lineTo(x + 5, y + 4);
		} else {
			ctx.moveTo(x - 5, y - 3);
			ctx.lineTo(x, y + 4);
			ctx.lineTo(x + 5, y - 3);
		}
		ctx.stroke();
	}

	function draw(now: number) {
		const ctx = canvas?.getContext('2d');
		if (!ctx) return;

		const centre = PLAYFIELD_CENTER_X;
		const playLeft = 8;
		const playRight = 282;
		const laneLeft = 294;
		const laneRight = 316;

		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

		// Cabinet shell, playfield plate and launch lane plate.
		ctx.fillStyle = '#c0c0c0';
		ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

		const plate = ctx.createLinearGradient(0, 8, 0, TABLE_HEIGHT);
		plate.addColorStop(0, '#f7f7f7');
		plate.addColorStop(0.6, '#ececec');
		plate.addColorStop(1, '#dedede');
		ctx.fillStyle = plate;
		ctx.fillRect(playLeft, 8, playRight - playLeft, TABLE_HEIGHT - 8);

		ctx.fillStyle = '#d8d8d8';
		ctx.fillRect(laneLeft, 8, laneRight - laneLeft, TABLE_HEIGHT - 8);

		// Painted zones.
		ctx.fillStyle = 'rgba(0, 0, 128, 0.05)';
		ctx.fillRect(playLeft, 8, playRight - playLeft, 152);
		ctx.fillStyle = 'rgba(240, 192, 0, 0.08)';
		ctx.fillRect(playLeft, 200, playRight - playLeft, 92);
		ctx.fillStyle = 'rgba(208, 0, 0, 0.06)';
		ctx.fillRect(playLeft, 440, playRight - playLeft, TABLE_HEIGHT - 440);

		// Dot texture.
		ctx.fillStyle = 'rgba(0, 0, 128, 0.07)';
		for (let y = 28; y < TABLE_HEIGHT - 12; y += 24) {
			for (let x = playLeft + 12; x < playRight - 8; x += 24) {
				ctx.beginPath();
				ctx.arc(x, y, 1.2, 0, Math.PI * 2);
				ctx.fill();
			}
		}

		// Zone separators.
		ctx.save();
		ctx.setLineDash([6, 5]);
		ctx.strokeStyle = 'rgba(0, 0, 128, 0.28)';
		ctx.lineWidth = 1;
		for (const y of [160, 292, 440]) {
			ctx.beginPath();
			ctx.moveTo(playLeft + 4, y + 0.5);
			ctx.lineTo(playRight - 4, y + 0.5);
			ctx.stroke();
		}
		ctx.restore();

		// Playfield decals.
		ctx.save();
		ctx.setLineDash([4, 4]);
		ctx.strokeStyle = 'rgba(0, 0, 128, 0.35)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.roundRect(centre - 74, 62, 148, 100, 18);
		ctx.stroke();
		ctx.restore();

		drawChevron(ctx, 70, 452, false, 'rgba(208, 0, 0, 0.5)');
		drawChevron(ctx, 70, 468, false, 'rgba(208, 0, 0, 0.5)');
		drawChevron(ctx, 220, 452, false, 'rgba(208, 0, 0, 0.5)');
		drawChevron(ctx, 220, 468, false, 'rgba(208, 0, 0, 0.5)');

		for (const y of [150, 210, 270]) {
			drawChevron(ctx, 305, y, true, 'rgba(0, 0, 128, 0.4)');
		}

		// Plunger at the bottom of the launch lane.
		const pull = charging ? charge * 14 : 0;
		const capY = 514 + pull;
		ctx.strokeStyle = '#606060';
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		const springTop = capY + 6;
		const springBottom = 538;
		const coils = 5;
		ctx.moveTo(305, springTop);
		for (let i = 1; i <= coils * 2; i++) {
			const t = i / (coils * 2);
			const y = springTop + (springBottom - springTop) * t;
			ctx.lineTo(i === coils * 2 ? 305 : 305 + (i % 2 === 1 ? 4 : -4), y);
		}
		ctx.stroke();
		ctx.fillStyle = '#a0a0a0';
		ctx.strokeStyle = '#404040';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.roundRect(298, capY, 14, 6, 2);
		ctx.fill();
		ctx.stroke();

		// Hardware.
		for (const wall of WALLS) drawWall(ctx, wall);

		for (const slope of SLOPES) {
			drawBar(ctx, slope, '#909090', '#404040', 'rgba(255, 255, 255, 0.55)');
		}

		SLINGSHOTS.forEach((slingshot, index) => {
			drawSlingshot(ctx, slingshot, slingFlash?.index === index && now < slingFlash.until);
		});

		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.font = 'bold 8px monospace';
		ctx.fillStyle = 'rgba(0, 0, 128, 0.85)';
		ctx.fillText('DROP TARGETS', centre, DROP_TARGETS[0].y - 9);

		DROP_TARGETS.forEach((target, index) => {
			const down = targetDown[index];
			ctx.fillStyle = '#404040';
			ctx.fillRect(target.x, target.y, target.w, target.h);
			if (down) {
				ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
				ctx.lineWidth = 1;
				ctx.strokeRect(target.x + 0.5, target.y + 0.5, target.w - 1, 4);
				return;
			}
			ctx.fillStyle = '#f0c000';
			ctx.fillRect(target.x, target.y, target.w, target.h);
			ctx.fillStyle = '#fff4a0';
			ctx.fillRect(target.x + 1, target.y + 1, target.w - 2, 3);
			ctx.fillStyle = '#a08000';
			ctx.fillRect(target.x + 1, target.y + target.h - 3, target.w - 2, 2);
			ctx.strokeStyle = '#000000';
			ctx.lineWidth = 1;
			ctx.strokeRect(target.x + 0.5, target.y + 0.5, target.w - 1, target.h - 1);
			ctx.font = '8px monospace';
			ctx.fillStyle = '#404040';
			ctx.fillText('250', target.x + target.w / 2, target.y + target.h + 8);
		});

		const bumperCaps = ['#c00000', '#000080', '#008000'];
		BUMPERS.forEach((bumper, index) => {
			const flashing = flash?.index === index && now < flash.until;
			const radius = bumper.radius + (flashing ? 3 : 0);

			ctx.beginPath();
			ctx.arc(bumper.x, bumper.y, radius + 7, 0, Math.PI * 2);
			ctx.strokeStyle = flashing ? 'rgba(255, 255, 0, 0.9)' : 'rgba(0, 0, 128, 0.3)';
			ctx.lineWidth = flashing ? 3 : 1;
			ctx.stroke();

			ctx.beginPath();
			ctx.arc(bumper.x, bumper.y, radius, 0, Math.PI * 2);
			ctx.fillStyle = flashing ? '#ffff00' : '#d8d8d8';
			ctx.fill();
			ctx.lineWidth = 3;
			ctx.strokeStyle = flashing ? '#ff0000' : '#606060';
			ctx.stroke();

			ctx.beginPath();
			ctx.arc(bumper.x, bumper.y, radius * 0.55, 0, Math.PI * 2);
			ctx.fillStyle = flashing ? '#ff0000' : bumperCaps[index % bumperCaps.length];
			ctx.fill();
			ctx.lineWidth = 1;
			ctx.strokeStyle = '#000000';
			ctx.stroke();

			ctx.beginPath();
			ctx.arc(bumper.x - radius * 0.3, bumper.y - radius * 0.3, radius * 0.22, 0, Math.PI * 2);
			ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
			ctx.fill();

			ctx.font = 'bold 8px monospace';
			ctx.fillStyle = 'rgba(64, 64, 64, 0.9)';
			ctx.fillText('100', bumper.x, bumper.y + radius + 9);
		});

		if (leftFlipperBody) drawFlipper(ctx, LEFT_FLIPPER, leftFlipperBody.angle);
		if (rightFlipperBody) drawFlipper(ctx, RIGHT_FLIPPER, rightFlipperBody.angle);

		const recentTrail = trail.filter((point) => now - point.at < 180);
		recentTrail.forEach((point, index) => {
			const alpha = ((index + 1) / recentTrail.length) * 0.22;
			ctx.beginPath();
			ctx.arc(point.x, point.y, BALL_RADIUS * 0.75, 0, Math.PI * 2);
			ctx.fillStyle = `rgba(128, 128, 128, ${alpha})`;
			ctx.fill();
		});

		if (ball) {
			const { x, y } = ball.position;
			ctx.beginPath();
			ctx.arc(x + 2, y + 3, BALL_RADIUS, 0, Math.PI * 2);
			ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
			ctx.fill();
			const chrome = ctx.createRadialGradient(
				x - BALL_RADIUS * 0.35,
				y - BALL_RADIUS * 0.4,
				1,
				x,
				y,
				BALL_RADIUS
			);
			chrome.addColorStop(0, '#ffffff');
			chrome.addColorStop(0.4, '#d8d8d8');
			chrome.addColorStop(1, '#6a6a6a');
			ctx.beginPath();
			ctx.arc(x, y, BALL_RADIUS, 0, Math.PI * 2);
			ctx.fillStyle = chrome;
			ctx.fill();
			ctx.lineWidth = 1;
			ctx.strokeStyle = '#202020';
			ctx.stroke();
		}

		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.font = 'bold 11px monospace';
		for (const popup of popups) {
			const remaining = popup.until - now;
			if (remaining <= 0) continue;
			const age = 900 - remaining;
			const y = popup.y - age * 0.035;
			ctx.globalAlpha = Math.min(1, remaining / 450);
			ctx.lineWidth = 3;
			ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
			ctx.strokeText(popup.text, popup.x, y);
			ctx.fillStyle = '#000080';
			ctx.fillText(popup.text, popup.x, y);
		}
		ctx.globalAlpha = 1;

		if (toast && now < toast.until) {
			const boxX = playLeft + 16;
			const boxW = playRight - playLeft - 32;
			ctx.fillStyle = 'rgba(0, 0, 128, 0.9)';
			ctx.fillRect(boxX, 330, boxW, 26);
			ctx.strokeStyle = '#ffffff';
			ctx.lineWidth = 1;
			ctx.strokeRect(boxX + 0.5, 330.5, boxW - 1, 25);
			ctx.fillStyle = '#ffffff';
			ctx.font = 'bold 11px monospace';
			ctx.fillText(toast.text, centre, 343);
		}

		if (status === 'ready' && ball) {
			const label = charging ? `POWER ${Math.round(charge * 100)}%` : 'HOLD SPACE';
			ctx.font = 'bold 10px monospace';
			const width = ctx.measureText(label).width + 14;
			ctx.fillStyle = charging ? 'rgba(208, 0, 0, 0.9)' : 'rgba(0, 0, 128, 0.8)';
			ctx.beginPath();
			ctx.roundRect(centre - width / 2, 462, width, 16, 3);
			ctx.fill();
			ctx.fillStyle = '#ffffff';
			ctx.fillText(label, centre, 470);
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

		if (charging) charge = Math.min(1, (now - chargeStartedAt) / LAUNCH_CHARGE_MS);
		if (ballSaveAvailable && now > ballSaveUntil) ballSaveAvailable = false;
		if (combo > 0 && now - lastHitAt > COMBO_WINDOW_MS) combo = 0;
		if (targetResetAt > 0 && now >= targetResetAt) resetDropTargets();
		if (popups.some((popup) => popup.until <= now)) {
			popups = popups.filter((popup) => popup.until > now);
		}
		if (toast && now >= toast.until) toast = null;

		while (accumulator >= STEP) {
			driveFlipper(LEFT_FLIPPER, leftFlipperBody, leftPressed);
			driveFlipper(RIGHT_FLIPPER, rightFlipperBody, rightPressed);
			Engine.update(engine, STEP);
			accumulator -= STEP;
		}

		if (ball && status === 'playing') {
			trail.push({ x: ball.position.x, y: ball.position.y, at: now });
			if (trail.length > 10) trail.shift();
		}

		if (flash && now >= flash.until) flash = null;
		if (slingFlash && now >= slingFlash.until) slingFlash = null;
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

	$effect(() => {
		if (!active) {
			setFlipper('left', false);
			setFlipper('right', false);
			if (charging) cancelCharge();
		}
	});

	function handleKeyDown(event: KeyboardEvent) {
		if (paused) return;
		if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
			setFlipper('left', true);
			event.preventDefault();
		} else if (event.code === 'ArrowRight' || event.code === 'KeyD') {
			setFlipper('right', true);
			event.preventDefault();
		} else if (event.code === 'Space') {
			event.preventDefault();
			if (!event.repeat) beginCharge();
		}
	}

	function handleKeyUp(event: KeyboardEvent) {
		if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
			setFlipper('left', false);
			event.preventDefault();
		} else if (event.code === 'ArrowRight' || event.code === 'KeyD') {
			setFlipper('right', false);
			event.preventDefault();
		} else if (event.code === 'Space') {
			event.preventDefault();
			endCharge();
		}
	}

	function handleBlur() {
		setFlipper('left', false);
		setFlipper('right', false);
		cancelCharge();
	}

	function handlePad(side: 'left' | 'right', pressed: boolean, event: PointerEvent) {
		event.preventDefault();
		if (paused) return;
		setFlipper(side, pressed);
		if (pressed) canvas?.focus();
	}

	function handleLaunchDown(event: PointerEvent) {
		event.preventDefault();
		canvas?.focus();
		beginCharge();
	}

	function handleLaunchUp(event: PointerEvent) {
		event.preventDefault();
		endCharge();
	}

	function handleLaunchClick(event: MouseEvent) {
		if (event.detail === 0) launch(1);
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

		slingshotBodies = SLINGSHOTS.map((slingshot) => {
			const length = Math.hypot(slingshot.x2 - slingshot.x1, slingshot.y2 - slingshot.y1);
			const angle = Math.atan2(slingshot.y2 - slingshot.y1, slingshot.x2 - slingshot.x1);
			return Bodies.rectangle(
				(slingshot.x1 + slingshot.x2) / 2,
				(slingshot.y1 + slingshot.y2) / 2,
				length,
				slingshot.thickness,
				{
					isStatic: true,
					label: 'sling',
					angle,
					restitution: 0.7,
					collisionFilter: { category: CATEGORY_TABLE, mask: CATEGORY_BALL }
				}
			);
		});

		targetBodies = DROP_TARGETS.map((target) =>
			Bodies.rectangle(target.x + target.w / 2, target.y + target.h / 2, target.w, target.h, {
				isStatic: true,
				label: 'target',
				restitution: 0.5,
				collisionFilter: { category: CATEGORY_TABLE, mask: CATEGORY_BALL }
			})
		);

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
			...slingshotBodies,
			...targetBodies,
			...bumperBodies,
			leftFlipperBody,
			leftFlipperPin,
			rightFlipperBody,
			rightFlipperPin
		]);
		spawnBall(engine.world);

		Events.on(engine, 'collisionStart', (event) => {
			if (!ball || status !== 'playing') return;
			const now = performance.now();
			for (const pair of event.pairs) {
				const { bodyA, bodyB } = pair;
				const other = bodyA === ball ? bodyB : bodyB === ball ? bodyA : null;
				if (!other) continue;
				if (other.label === 'bumper') hitBumper(other, now);
				else if (other.label === 'sling') hitSlingshot(other, now);
				else if (other.label === 'target') hitTarget(other, now);
			}
		});

		Events.on(engine, 'afterUpdate', () => {
			if (ball && status === 'playing' && isDrained(ball.position.x, ball.position.y)) {
				handleDrain(performance.now());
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
			slingshotBodies = [];
			targetBodies = [];
			engineReady = false;
		};
	});

	onDestroy(stopLoop);
</script>

<div class="pinball">
	<div class="pin-hud">
		<div class="pin-stats">
			<div class="pin-stat">
				<span>Score</span>
				<strong>{score}</strong>
			</div>
			<div class="pin-stat">
				<span>Balls</span>
				<strong>{balls}</strong>
			</div>
			<div class="pin-stat">
				<span>Mult</span>
				<strong>x{multiplier}</strong>
			</div>
			<div class="pin-stat">
				<span>Combo</span>
				<strong>{combo}</strong>
			</div>
		</div>
		<p class="pin-status" role="status" aria-live="polite">{statusText}</p>
		<div
			class="pin-targets"
			role="img"
			aria-label={`${targetsDown} of ${DROP_TARGETS.length} drop targets down`}
		>
			{#each targetDown as down, index (index)}
				<span class:down></span>
			{/each}
		</div>
		<div class="pin-power" class:active={charging} aria-label="Launch power">
			<div class="pin-power-bar">
				<span class="pin-power-fill" style="width: {Math.round(charge * 100)}%"></span>
			</div>
			<span class="pin-power-label">
				{charging ? `Charging ${Math.round(charge * 100)}%` : 'Launch power'}
			</span>
		</div>
		{#if ballSaveAvailable}
			<p class="pin-save">Ball save ready</p>
		{/if}
		<dl class="pin-keys">
			<dt>← / A</dt>
			<dd>Left flipper</dd>
			<dt>→ / D</dt>
			<dd>Right flipper</dd>
			<dt>Space</dt>
			<dd>Hold to charge launch</dd>
		</dl>
		<button class="w95-button" onclick={reset}>New Game</button>
	</div>

	<div class="pin-stage">
		<canvas
			class="pin-canvas"
			width={TABLE_WIDTH}
			height={TABLE_HEIGHT}
			tabindex="0"
			aria-label="Pinball table. Use arrow keys for flippers and hold Space to launch."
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
			class="w95-button pin-pad pin-launch"
			aria-label="Launch ball. Hold to charge."
			onpointerdown={handleLaunchDown}
			onpointerup={handleLaunchUp}
			onpointerleave={(event) => {
				event.preventDefault();
				if (charging) cancelCharge();
			}}
			onpointercancel={cancelCharge}
			onclick={handleLaunchClick}
			oncontextmenu={(event) => event.preventDefault()}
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
