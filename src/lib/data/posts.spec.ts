import { describe, expect, it } from 'vitest';
import { formatDate, getAllPosts, getPost, readingTimeLabel } from './posts';

describe('blog posts', () => {
	it('loads the markdown article and parses its frontmatter', () => {
		const posts = getAllPosts();
		expect(posts.length).toBeGreaterThan(0);

		const post = getPost('warehouse-digitalization-infrastructure');
		expect(post).toBeDefined();
		expect(post?.title).toContain('Digitalisasi Infrastruktur Warehouse');
		expect(post?.tags).toContain('DevOps');
		expect(post?.summary.length).toBeGreaterThan(0);
		expect(post?.readingTime).toBeGreaterThanOrEqual(1);
		expect(post?.html).toContain('<h2');
	});

	it('loads the workout transformation article and its photos', () => {
		const post = getPost('workout-transformation-2021-2023');
		expect(post).toBeDefined();
		expect(post?.lang).toBe('id');
		expect(post?.publishedAt).toBe('2023-05-31');
		expect(post?.title).toContain('53 kg ke 75 kg');
		expect(post?.summary).toContain('53 kg menjadi 75 kg');
		expect(post?.tags).toContain('Workout');
		expect(post?.image).toBe('/images/workout/after.jpg');
		expect(post?.html).toContain('53 kg menjadi 75 kg');
		expect(post?.html).toContain('/images/workout/before.jpg');
		expect(post?.html).toContain('/images/workout/after.jpg');
		expect(post?.html).toContain('/images/workout/finaly.jpg');
	});

	it('returns undefined for an unknown slug', () => {
		expect(getPost('does-not-exist')).toBeUndefined();
	});

	it('formats dates for display', () => {
		expect(formatDate('2026-04-19')).toBe('Apr 19, 2026');
	});

	it('formats relative dates without confusing future dates for today', () => {
		expect(formatDate('2000-01-01', true)).toMatch(/\(\d+y ago\)$/);
		expect(formatDate('1999-12-31', true)).toMatch(/\(\d+y ago\)$/);

		const value = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
		expect(formatDate(value, true)).toMatch(/\(Upcoming\)$/);
	});

	it('parses the article language from frontmatter', () => {
		expect(getPost('warehouse-digitalization-infrastructure')?.lang).toBe('id');
	});

	it('labels reading time', () => {
		expect(readingTimeLabel(3)).toBe('3 min read');
	});
});
