/** The classic 16-colour VGA palette, as a hex list. */
export const PAINT_COLORS = [
	'#000000',
	'#808080',
	'#800000',
	'#ff0000',
	'#808000',
	'#ffff00',
	'#008000',
	'#00ff00',
	'#008080',
	'#00ffff',
	'#000080',
	'#0000ff',
	'#800080',
	'#ff00ff',
	'#c0c0c0',
	'#ffffff'
] as const;

export const BRUSH_SIZES = [2, 4, 8, 16] as const;

export function clampBrushSize(size: number): number {
	const valid = BRUSH_SIZES.reduce((best, candidate) =>
		Math.abs(candidate - size) < Math.abs(best - size) ? candidate : best
	);
	return Number.isFinite(size) ? valid : BRUSH_SIZES[1];
}

export function isPaintColor(value: unknown): value is string {
	return typeof value === 'string' && (PAINT_COLORS as readonly string[]).includes(value);
}
