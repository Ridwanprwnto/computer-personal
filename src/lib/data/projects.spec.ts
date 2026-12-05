import { describe, expect, it } from 'vitest';
import { getProject, projectSlug, projectSlugs, projects, slugify } from './projects';

describe('projects', () => {
	it('slugifies titles into url-safe ids', () => {
		expect(slugify('Hello, World!')).toBe('hello-world');
		expect(slugify('SOBI (Stock Opname Barang Inventaris)')).toBe(
			'sobi-stock-opname-barang-inventaris'
		);
		expect(slugify('  R&D  ')).toBe('r-and-d');
	});

	it('produces unique slugs for every project', () => {
		const slugs = projects.map(projectSlug);
		expect(new Set(slugs).size).toBe(slugs.length);
		expect(projectSlugs()).toHaveLength(projects.length);
	});

	it('looks projects up by slug', () => {
		const first = projects[0];
		expect(getProject(projectSlug(first))).toBe(first);
		expect(getProject('does-not-exist')).toBeUndefined();
	});
});
