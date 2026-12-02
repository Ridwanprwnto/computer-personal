import { describe, expect, it } from 'vitest';
import { profile } from '#lib/data/profile';
import { site } from './site';

describe('site', () => {
	it('derives the description from the profile', () => {
		expect(site.description).toContain(profile.name);
		expect(site.description).toContain(profile.role);
		expect(site.description).toContain(profile.focus);
	});
});
