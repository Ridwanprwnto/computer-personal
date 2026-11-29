import { describe, expect, it } from 'vitest';
import { widgetEvents } from './soundcloud';

describe('widgetEvents', () => {
	it('matches the SC.Widget.Events names emitted by the vendor script', () => {
		// Source of truth: the `t.api = {...}` map inside
		// https://w.soundcloud.com/player/api.js (LOAD_PROGRESS/PLAY_PROGRESS
		// are camelCase there, not snake_case).
		expect(widgetEvents).toEqual({
			ready: 'ready',
			loadProgress: 'loadProgress',
			play: 'play',
			pause: 'pause',
			finish: 'finish',
			playProgress: 'playProgress',
			seek: 'seek',
			error: 'error'
		});
	});
});
