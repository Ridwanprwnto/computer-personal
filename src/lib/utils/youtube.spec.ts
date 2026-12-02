import { describe, expect, it } from 'vitest';
import { buildPlayerVars, isEmbeddingDisabled, playerStates, youtubeErrorMessage } from './youtube';

describe('youtube - buildPlayerVars', () => {
	it('hides the native controls and enables the IFrame API', () => {
		const vars = buildPlayerVars();

		expect(vars.controls).toBe(0);
		expect(vars.enablejsapi).toBe(1);
		expect(vars.rel).toBe(0);
		expect(vars.iv_load_policy).toBe(3);
		expect(vars.playsinline).toBe(1);
		expect(vars.origin).toBeUndefined();
	});

	it('adds the origin when one is supplied', () => {
		expect(buildPlayerVars('https://example.com').origin).toBe('https://example.com');
	});
});

describe('youtube - player states', () => {
	it('mirrors the documented YT.PlayerState values', () => {
		expect(playerStates.unstarted).toBe(-1);
		expect(playerStates.ended).toBe(0);
		expect(playerStates.playing).toBe(1);
		expect(playerStates.paused).toBe(2);
		expect(playerStates.buffering).toBe(3);
		expect(playerStates.cued).toBe(5);
	});
});

describe('youtube - errors', () => {
	it('explains the codes the embedded player can raise', () => {
		expect(youtubeErrorMessage(2)).toContain('invalid');
		expect(youtubeErrorMessage(5)).toContain('HTML5');
		expect(youtubeErrorMessage(100)).toContain('not found');
		expect(youtubeErrorMessage(101)).toContain('disabled embedding');
		expect(youtubeErrorMessage(150)).toContain('disabled embedding');
		expect(youtubeErrorMessage(999)).toContain('reported an error');
	});

	it('flags the two codes that mean embedding is turned off', () => {
		expect(isEmbeddingDisabled(101)).toBe(true);
		expect(isEmbeddingDisabled(150)).toBe(true);
		expect(isEmbeddingDisabled(100)).toBe(false);
	});
});
