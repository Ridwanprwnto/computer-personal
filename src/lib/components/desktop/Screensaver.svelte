<script lang="ts">
	import { onMount } from 'svelte';
	import { settings } from '#lib/stores/settings.svelte';
	import { centerBounce, stepBounce, type BounceState } from '#lib/utils/screensaver';

	let { onDismiss }: { onDismiss: () => void } = $props();

	const TEXT = 'RIDWAN OS 95';
	const HINT = 'Move the mouse or press a key to continue';

	let canvas: HTMLCanvasElement | undefined = $state();

	onMount(() => {
		const element = canvas;
		if (!element) return;
		const context = element.getContext('2d');
		if (!context) return;

		let raf = 0;
		let width = 0;
		let height = 0;
		let textWidth = 0;
		const textHeight = 16;
		let state: BounceState | null = null;
		let last = 0;

		const stars = Array.from({ length: 140 }, () => ({
			x: Math.random() * 2 - 1,
			y: Math.random() * 2 - 1,
			z: Math.random() * 0.9 + 0.1
		}));

		const reduced =
			settings.reduceMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		const extent = () => ({ width, height, textWidth, textHeight });

		const resize = () => {
			width = element.clientWidth;
			height = element.clientHeight;
			const dpr = window.devicePixelRatio || 1;
			element.width = Math.max(1, Math.round(width * dpr));
			element.height = Math.max(1, Math.round(height * dpr));
			context.setTransform(dpr, 0, 0, dpr, 0, 0);
			context.font = '16px "Lucida Console", "Courier New", monospace';
			textWidth = context.measureText(TEXT).width;

			if (!state) {
				state = centerBounce(extent());
			} else {
				state.x = Math.min(Math.max(state.x, 0), Math.max(0, width - textWidth));
				state.y = Math.min(Math.max(state.y, 0), Math.max(0, height - textHeight));
			}
		};

		const paint = (seconds: number) => {
			context.fillStyle = '#000';
			context.fillRect(0, 0, width, height);

			const cx = width / 2;
			const cy = height / 2;
			const scale = Math.max(width, height) / 2;

			for (const star of stars) {
				const sx = cx + (star.x / star.z) * scale;
				const sy = cy + (star.y / star.z) * scale;
				if (sx < 0 || sx > width || sy < 0 || sy > height) {
					star.x = Math.random() * 2 - 1;
					star.y = Math.random() * 2 - 1;
					star.z = 1;
					continue;
				}
				const size = Math.max(1, Math.round((1 - star.z) * 3));
				const shade = Math.min(255, Math.round(120 + (1 - star.z) * 160));
				context.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
				context.fillRect(sx, sy, size, size);
				if (!reduced) star.z -= 0.006;
				if (star.z <= 0.05) {
					star.x = Math.random() * 2 - 1;
					star.y = Math.random() * 2 - 1;
					star.z = 1;
				}
			}

			context.fillStyle = '#00ff00';
			context.font = '16px "Lucida Console", "Courier New", monospace';
			context.textAlign = 'left';
			context.textBaseline = 'top';

			if (reduced) {
				context.fillText(
					TEXT,
					Math.max(0, (width - textWidth) / 2),
					Math.max(0, (height - textHeight) / 2)
				);
			} else if (state) {
				state = stepBounce(state, extent(), seconds);
				context.fillText(TEXT, state.x, state.y);
			}

			context.fillStyle = '#9a9a9a';
			context.font = '11px "Lucida Console", "Courier New", monospace';
			context.textAlign = 'center';
			context.textBaseline = 'alphabetic';
			context.fillText(HINT, cx, height - 22);
		};

		const frame = (now: number) => {
			const seconds = last ? (now - last) / 1000 : 0;
			last = now;
			paint(seconds);
			raf = window.requestAnimationFrame(frame);
		};

		const onResize = () => {
			resize();
			if (reduced) paint(0);
		};

		resize();
		if (reduced) paint(0);
		else raf = window.requestAnimationFrame(frame);

		window.addEventListener('resize', onResize);

		const dismiss = () => onDismiss();
		window.addEventListener('pointerdown', dismiss);
		window.addEventListener('keydown', dismiss);
		window.addEventListener('wheel', dismiss, { passive: true });
		window.addEventListener('touchstart', dismiss, { passive: true });

		return () => {
			window.cancelAnimationFrame(raf);
			window.removeEventListener('resize', onResize);
			window.removeEventListener('pointerdown', dismiss);
			window.removeEventListener('keydown', dismiss);
			window.removeEventListener('wheel', dismiss);
			window.removeEventListener('touchstart', dismiss);
		};
	});
</script>

<div class="screensaver" role="presentation" data-testid="screensaver">
	<canvas bind:this={canvas}></canvas>
</div>
