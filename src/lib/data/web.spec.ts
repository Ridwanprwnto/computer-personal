import { describe, expect, it } from 'vitest';
import {
	HOME_ADDRESS,
	SEARCH_ADDRESS,
	mergeHistory,
	normalizeAddress,
	resolvePage,
	searchWeb,
	toggleFavorite,
	webPages
} from './web';

describe('web - normalizeAddress', () => {
	it('falls back to the home page for empty input', () => {
		expect(normalizeAddress('')).toEqual({ kind: 'page', address: HOME_ADDRESS });
		expect(normalizeAddress('   ')).toEqual({ kind: 'page', address: HOME_ADDRESS });
	});

	it('strips schemes, www prefixes, and trailing slashes', () => {
		expect(normalizeAddress('http://www.ridwan.net/about.html')).toEqual({
			kind: 'page',
			address: 'www.ridwan.net/about.html'
		});
		expect(normalizeAddress('https://ridwan.net/about.html')).toEqual({
			kind: 'page',
			address: 'www.ridwan.net/about.html'
		});
		expect(normalizeAddress('www.ridwan.net/')).toEqual({
			kind: 'page',
			address: HOME_ADDRESS
		});
		expect(normalizeAddress('ridwan.net')).toEqual({ kind: 'page', address: HOME_ADDRESS });
		expect(normalizeAddress('www.ridwan.net/index.html')).toEqual({
			kind: 'page',
			address: HOME_ADDRESS
		});
	});

	it('resolves file names and home aliases', () => {
		expect(normalizeAddress('about.html')).toEqual({
			kind: 'page',
			address: 'www.ridwan.net/about.html'
		});
		expect(normalizeAddress('home')).toEqual({ kind: 'page', address: HOME_ADDRESS });
		expect(normalizeAddress('/')).toEqual({ kind: 'page', address: HOME_ADDRESS });
	});

	it('treats unknown paths on known hosts as unknown pages', () => {
		expect(normalizeAddress('www.ridwan.net/secret.html')).toEqual({
			kind: 'unknown',
			address: 'www.ridwan.net/secret.html'
		});
		expect(normalizeAddress('ridwan.net/nope')).toEqual({
			kind: 'unknown',
			address: 'www.ridwan.net/nope'
		});
	});

	it('reads search queries from the search host and bare terms', () => {
		expect(normalizeAddress('search.ridwan.net')).toEqual({
			kind: 'page',
			address: SEARCH_ADDRESS
		});
		expect(normalizeAddress('search.ridwan.net?q=guestbook')).toEqual({
			kind: 'search',
			query: 'guestbook'
		});
		expect(normalizeAddress('http://search.ridwan.net/?q=modem+war')).toEqual({
			kind: 'search',
			query: 'modem war'
		});
		expect(normalizeAddress('midi collection')).toEqual({
			kind: 'search',
			query: 'midi collection'
		});
	});

	it('sends real hosts and mail addresses outside the simulated web', () => {
		expect(normalizeAddress('example.com')).toEqual({
			kind: 'external',
			url: 'http://example.com'
		});
		expect(normalizeAddress('http://example.com/path')).toEqual({
			kind: 'external',
			url: 'http://example.com/path'
		});
		expect(normalizeAddress('mailto:someone@example.com')).toEqual({
			kind: 'external',
			url: 'mailto:someone@example.com'
		});
	});

	it('rejects unknown schemes', () => {
		expect(normalizeAddress('javascript:alert(1)')).toEqual({
			kind: 'unknown',
			address: 'javascript:alert(1)'
		});
	});
});

describe('web - resolvePage', () => {
	it('returns the error page for addresses that do not exist', () => {
		const page = resolvePage('www.ridwan.net/missing.html');
		expect(page.kind).toBe('error');
		expect(page.title).toBe('The page cannot be displayed');
		expect(page.address).toBe('www.ridwan.net/missing.html');
	});

	it('keeps every registered page resolvable by its address', () => {
		for (const entry of webPages) {
			expect(resolvePage(entry.address).title).toBe(entry.title);
		}
	});
});

describe('web - searchWeb', () => {
	it('returns nothing for an empty query', () => {
		expect(searchWeb('')).toEqual([]);
		expect(searchWeb('   ')).toEqual([]);
	});

	it('matches titles, keywords, and body text', () => {
		const byTitle = searchWeb('guestbook');
		expect(byTitle.some((result) => result.address === 'www.ridwan.net/guestbook.html')).toBe(true);

		const byKeyword = searchWeb('midi');
		expect(byKeyword.some((result) => result.address === 'www.ridwan.net/projects.html')).toBe(
			true
		);

		const byBody = searchWeb('pentium');
		expect(byBody).toHaveLength(1);
		expect(byBody[0]?.address).toBe('www.ridwan.net/about.html');
	});

	it('never lists the search page itself as a result', () => {
		expect(searchWeb('ridwanseek')).toHaveLength(0);
	});

	it('keeps the About Me page aligned with the profile', () => {
		const about = 'www.ridwan.net/about.html';
		expect(searchWeb('IT Software Developer').some((result) => result.address === about)).toBe(
			true
		);
		expect(searchWeb('full-stack development').some((result) => result.address === about)).toBe(
			true
		);
		expect(searchWeb('weightlifting').some((result) => result.address === about)).toBe(true);
	});
});

describe('web - favorites and history helpers', () => {
	const entry = { address: 'www.ridwan.net/about.html', title: 'About Me', visitedAt: 1 };

	it('adds, deduplicates, and caps history', () => {
		const once = mergeHistory([], entry);
		expect(once).toHaveLength(1);

		const twice = mergeHistory(once, { ...entry, visitedAt: 2 });
		expect(twice).toHaveLength(1);
		expect(twice[0]?.visitedAt).toBe(2);

		const many = Array.from({ length: 25 }, (_, index) => ({
			address: `page-${index}`,
			title: `Page ${index}`,
			visitedAt: index
		}));
		expect(mergeHistory(many, entry)).toHaveLength(20);
		expect(mergeHistory(many, entry)[0]?.address).toBe(entry.address);
	});

	it('toggles favorites on and off', () => {
		const favorite = { address: entry.address, title: entry.title };
		const added = toggleFavorite([], favorite);
		expect(added).toHaveLength(1);
		expect(toggleFavorite(added, favorite)).toHaveLength(0);
		expect(toggleFavorite(added, { address: 'search.ridwan.net', title: 'Search' })).toHaveLength(
			2
		);
	});
});
