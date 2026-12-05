<script lang="ts">
	import { onMount } from 'svelte';
	import { BRUSH_SIZES, PAINT_COLORS, clampBrushSize } from '#lib/utils/paint';

	let canvas: HTMLCanvasElement | undefined = $state();
	let color = $state('#000000');
	let brush = $state(4);
	let eraser = $state(false);
	let drawing = false;

	function context(): CanvasRenderingContext2D | null {
		return canvas?.getContext('2d') ?? null;
	}

	function fillWhite(ctx: CanvasRenderingContext2D, element: HTMLCanvasElement) {
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(0, 0, element.width, element.height);
	}

	onMount(() => {
		const element = canvas;
		const ctx = context();
		if (!element || !ctx) return;
		fillWhite(ctx, element);
	});

	function point(event: PointerEvent) {
		const element = canvas;
		if (!element) return { x: 0, y: 0 };
		const rect = element.getBoundingClientRect();
		return {
			x: (event.clientX - rect.left) * (element.width / rect.width),
			y: (event.clientY - rect.top) * (element.height / rect.height)
		};
	}

	function start(event: PointerEvent) {
		const element = canvas;
		const ctx = context();
		if (!element || !ctx) return;
		drawing = true;
		element.setPointerCapture(event.pointerId);
		const { x, y } = point(event);
		ctx.fillStyle = eraser ? '#ffffff' : color;
		ctx.beginPath();
		ctx.arc(x, y, clampBrushSize(brush) / 2, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.moveTo(x, y);
	}

	function move(event: PointerEvent) {
		if (!drawing) return;
		const ctx = context();
		if (!ctx) return;
		const { x, y } = point(event);
		ctx.strokeStyle = eraser ? '#ffffff' : color;
		ctx.lineWidth = clampBrushSize(brush);
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';
		ctx.lineTo(x, y);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(x, y);
	}

	function end() {
		drawing = false;
	}

	function clearCanvas() {
		const element = canvas;
		const ctx = context();
		if (!element || !ctx) return;
		fillWhite(ctx, element);
	}

	function savePng() {
		const element = canvas;
		if (!element) return;
		const link = document.createElement('a');
		link.href = element.toDataURL('image/png');
		link.download = 'ridwan-paint.png';
		link.click();
	}
</script>

<div class="paint">
	<div class="w95-menubar" style="padding: 1px 2px 2px;">
		<span class="w95-menubar-item">File</span>
		<span class="w95-menubar-item">Edit</span>
		<span class="w95-menubar-item">View</span>
		<span class="w95-menubar-item">Help</span>
	</div>

	<div class="paint-tools">
		<button class="w95-button paint-tool" aria-pressed={!eraser} onclick={() => (eraser = false)}>
			Pencil
		</button>
		<button class="w95-button paint-tool" aria-pressed={eraser} onclick={() => (eraser = true)}>
			Eraser
		</button>

		<div class="paint-palette" role="group" aria-label="Colours">
			{#each PAINT_COLORS as swatch (swatch)}
				<button
					class="paint-swatch"
					style="background: {swatch};"
					aria-label="Colour {swatch}"
					aria-pressed={!eraser && color === swatch}
					onclick={() => {
						color = swatch;
						eraser = false;
					}}
				></button>
			{/each}
		</div>

		<label class="paint-size">
			Brush
			<select class="w95-select" bind:value={brush}>
				{#each BRUSH_SIZES as size (size)}
					<option value={size}>{size}px</option>
				{/each}
			</select>
		</label>

		<button class="w95-button" onclick={clearCanvas}>Clear</button>
		<button class="w95-button" onclick={savePng}>Save PNG</button>
	</div>

	<div class="paint-stage">
		<canvas
			bind:this={canvas}
			width="640"
			height="400"
			class="paint-canvas"
			data-testid="paint-canvas"
			onpointerdown={start}
			onpointermove={move}
			onpointerup={end}
			onpointerleave={end}
			onpointercancel={end}
		></canvas>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">{eraser ? 'Eraser' : `Pencil ${brush}px`}</div>
		<div class="statusbar-cell narrow">Paint</div>
	</div>
</div>
