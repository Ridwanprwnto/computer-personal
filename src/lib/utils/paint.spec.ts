import { describe, expect, it } from 'vitest';
import { BRUSH_SIZES, clampBrushSize, isPaintColor, PAINT_COLORS } from './paint';

describe('paint', () => {
	it('exposes the 16-colour palette', () => {
		expect(PAINT_COLORS).toHaveLength(16);
		expect(new Set(PAINT_COLORS).size).toBe(16);
	});

	it('recognises valid paint colours', () => {
		expect(isPaintColor('#ff0000')).toBe(true);
		expect(isPaintColor('#123456')).toBe(false);
		expect(isPaintColor(42)).toBe(false);
	});

	it('snaps brush sizes to the nearest option', () => {
		expect(clampBrushSize(5)).toBe(BRUSH_SIZES[1]);
		expect(clampBrushSize(15)).toBe(16);
		expect(clampBrushSize(Number.NaN)).toBe(4);
	});
});
