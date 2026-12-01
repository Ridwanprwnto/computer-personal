export const COMBO_WINDOW_MS = 2600;
export const MAX_MULTIPLIER = 5;
export const BALL_SAVE_WINDOW_MS = 6000;

export function nextCombo(previousCombo: number, lastHitAt: number, now: number): number {
	if (previousCombo <= 0 || lastHitAt <= 0 || now - lastHitAt > COMBO_WINDOW_MS) return 1;
	return previousCombo + 1;
}

export function multiplierForCombo(combo: number): number {
	if (combo <= 0) return 1;
	return Math.min(MAX_MULTIPLIER, 1 + Math.floor(combo / 2));
}

export function scoreForHit(base: number, combo: number): number {
	return Math.max(0, Math.round(base)) * multiplierForCombo(combo);
}

export function isBallSaveActive(available: boolean, saveUntil: number, now: number): boolean {
	return available && now <= saveUntil;
}
