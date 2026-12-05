import { describe, expect, it } from 'vitest';
import { resume } from './resume';

describe('resume', () => {
	it('has a name and contact links', () => {
		expect(resume.name).toBe('Ridwan Purwanto');
		expect(resume.links).toHaveLength(4);
		expect(resume.links.map((link) => link.label)).toEqual([
			'Website',
			'Email',
			'LinkedIn',
			'GitHub'
		]);
		expect(
			resume.links.every((link) => link.href.startsWith('http') || link.href.startsWith('mailto:'))
		).toBe(true);
	});

	it('lists education and work experience with details', () => {
		expect(resume.education.length).toBeGreaterThan(0);
		expect(resume.education[0].coursework.length).toBeGreaterThan(0);
		expect(resume.experience.length).toBeGreaterThanOrEqual(2);
		expect(resume.experience.every((item) => item.bullets.length > 0)).toBe(true);
	});

	it('has unique project highlights with bullets', () => {
		const titles = resume.projects.map((project) => project.title);
		expect(new Set(titles).size).toBe(titles.length);
		expect(resume.projects.every((project) => project.bullets.length > 0)).toBe(true);
		expect(resume.projects.every((project) => project.tech.length > 0)).toBe(true);
	});

	it('includes certifications and grouped skills', () => {
		expect(resume.certifications).toHaveLength(2);
		expect(resume.skillGroups).toHaveLength(5);
		expect(resume.skillGroups.every((group) => group.items.length > 0)).toBe(true);
	});
});
