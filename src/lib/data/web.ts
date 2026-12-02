import { socialLinks } from '#lib/config/site';
import { profile, skills } from '#lib/data/profile';

export type WebLink = {
	label: string;
	href: string;
	external?: boolean;
};

export type WebDownload = {
	name: string;
	size: string;
	description: string;
};

export type WebBlock =
	| { type: 'heading'; text: string; level?: 1 | 2 | 3 }
	| { type: 'text'; text: string }
	| { type: 'list'; items: string[] }
	| { type: 'links'; items: WebLink[] }
	| { type: 'hr' }
	| { type: 'marquee'; text: string }
	| { type: 'counter'; label: string; value: number }
	| { type: 'construction'; text: string }
	| { type: 'guestbook' }
	| { type: 'search' }
	| { type: 'downloads'; items: WebDownload[] };

export type WebPageKind = 'normal' | 'search' | 'guestbook' | 'error';

export interface WebPage {
	address: string;
	site: string;
	title: string;
	kind: WebPageKind;
	blocks: WebBlock[];
	keywords: string[];
}

export interface SearchResult {
	address: string;
	title: string;
	snippet: string;
}

export interface WebFavorite {
	address: string;
	title: string;
}

export interface WebHistoryEntry extends WebFavorite {
	visitedAt: number;
}

export interface GuestbookEntry {
	name: string;
	message: string;
	createdAt: number;
}

export type NormalizedAddress =
	| { kind: 'page'; address: string }
	| { kind: 'search'; query: string }
	| { kind: 'external'; url: string }
	| { kind: 'unknown'; address: string };

export const HOME_ADDRESS = 'www.ridwan.net';
export const SEARCH_ADDRESS = 'search.ridwan.net';

const FILE_EXTENSIONS = ['.html', '.htm', '.php', '.asp', '.txt', '.md'];
const HOME_ALIASES = new Set(['home', 'index', 'www', 'main', 'start']);

function page(
	address: string,
	site: string,
	title: string,
	keywords: string[],
	blocks: WebBlock[],
	kind: WebPageKind = 'normal'
): WebPage {
	return { address, site, title, kind, blocks, keywords };
}

const homePage = page(
	HOME_ADDRESS,
	'RidwanNet',
	"Ridwan's Home Page",
	['ridwan', 'home', 'welcome', 'webmaster', 'homepage', 'www'],
	[
		{ type: 'marquee', text: "Welcome to Ridwan's Home Page on the World Wide Web!!!" },
		{ type: 'heading', text: "Ridwan's Home Page", level: 1 },
		{
			type: 'text',
			text: 'Hand-coded in Notepad since 1998. This is my little corner of the Internet, where I keep my projects, my ramblings, and my guestbook.'
		},
		{ type: 'heading', text: "What's New", level: 2 },
		{
			type: 'list',
			items: [
				'Dec 1998 - The Guestbook CGI is back online after the Great Server Meltdown.',
				'Nov 1998 - New wallpapers in the Download Center, now with 16-bit color!',
				'Oct 1998 - RidwanNet joined the Cool Webring. Vote for us!'
			]
		},
		{ type: 'hr' },
		{ type: 'heading', text: 'Explore This Site', level: 2 },
		{
			type: 'links',
			items: [
				{ label: 'About Me', href: 'www.ridwan.net/about.html' },
				{ label: 'Project Garage', href: 'www.ridwan.net/projects.html' },
				{ label: 'Ramblings (Weblog)', href: 'www.ridwan.net/blog.html' },
				{ label: 'Sign my Guestbook', href: 'www.ridwan.net/guestbook.html' },
				{ label: 'Download Center', href: 'www.ridwan.net/downloads.html' },
				{ label: 'Cool Links', href: 'www.ridwan.net/links.html' },
				{ label: 'Under Construction', href: 'www.ridwan.net/under-construction.html' },
				{ label: 'Search RidwanNet', href: SEARCH_ADDRESS }
			]
		},
		{ type: 'hr' },
		{ type: 'counter', label: 'You are visitor number', value: 1337 },
		{
			type: 'text',
			text: 'Best viewed with Internet Explorer 4.0 at 800x600 in 256 colors.'
		},
		{
			type: 'links',
			items: [{ label: 'E-mail the webmaster', href: socialLinks.email, external: true }]
		}
	]
);

const aboutPage = page(
	'www.ridwan.net/about.html',
	'RidwanNet',
	'About Me',
	[
		'about',
		'bio',
		'ridwan',
		'webmaster',
		'specs',
		'computer',
		'infrastructure',
		'skills',
		'fitness'
	],
	[
		{ type: 'heading', text: 'About Me', level: 1 },
		{ type: 'heading', text: 'Who is this guy?', level: 2 },
		{
			type: 'text',
			text: `Hi! I'm ${profile.name.split(' ')[0]}, the webmaster of RidwanNet. I work as an ${profile.role}, focused on ${profile.focus}. By night I hand-craft HTML tables that are slightly too wide.`
		},
		{
			type: 'text',
			text: 'This site is built the old-fashioned way: no frameworks, no generators, just a text editor, a cup of coffee, and the occasional Geocities banner exchange.'
		},
		{ type: 'heading', text: 'Things I do', level: 2 },
		{ type: 'list', items: [...skills] },
		{ type: 'heading', text: 'When not online', level: 2 },
		{
			type: 'text',
			text: 'Away from the keyboard I stay active through fitness, coach others in weightlifting, and sharpen my perspective through philosophical-scientific discussions with fellow professionals.'
		},
		{ type: 'heading', text: 'My Machine', level: 2 },
		{
			type: 'list',
			items: [
				'Pentium II 400 MHz of raw power',
				'128 MB RAM (more than enough for Netscape)',
				'8.4 GB hard disk, 2 MB of it still free',
				'56k modem, currently downloading at 4.1 KB/s'
			]
		},
		{ type: 'hr' },
		{
			type: 'links',
			items: [
				{ label: 'Back to the Home Page', href: HOME_ADDRESS },
				{ label: 'See my projects', href: 'www.ridwan.net/projects.html' }
			]
		}
	]
);

const projectsPage = page(
	'www.ridwan.net/projects.html',
	'RidwanNet',
	'Project Garage',
	['projects', 'garage', 'cgi', 'ftp', 'ring', 'software'],
	[
		{ type: 'heading', text: 'Project Garage', level: 1 },
		{
			type: 'text',
			text: 'Everything I have built (or broken) is parked in this garage. Honk twice for warranty.'
		},
		{ type: 'heading', text: "Ridwan's FTP Server", level: 2 },
		{
			type: 'text',
			text: 'A home-grown file server running on a beige tower under my desk. Anonymous access only, and yes, the /pub directory really is called pub.'
		},
		{ type: 'heading', text: 'Guestbook CGI v2.0', level: 2 },
		{
			type: 'text',
			text: 'A Perl script that turns visitor scrawl into glorious HTML tables. Spam filter included, mostly.'
		},
		{ type: 'heading', text: 'WebRing Manager', level: 2 },
		{
			type: 'text',
			text: 'Keeps forty-seven personal homepages in line, one <Next> button at a time.'
		},
		{ type: 'heading', text: 'MIDI Collection', level: 2 },
		{
			type: 'text',
			text: 'Two hundred and twelve MIDI files, sorted by how likely they are to get stuck in your head.'
		},
		{ type: 'hr' },
		{
			type: 'links',
			items: [
				{ label: 'Download some of it', href: 'www.ridwan.net/downloads.html' },
				{ label: 'Back to the Home Page', href: HOME_ADDRESS }
			]
		}
	]
);

const blogPage = page(
	'www.ridwan.net/blog.html',
	'RidwanNet',
	'Ramblings',
	['blog', 'weblog', 'ramblings', 'news', 'journal'],
	[
		{ type: 'heading', text: 'Ramblings', level: 1 },
		{ type: 'text', text: 'My weblog, before anyone invented the word.' },
		{ type: 'heading', text: 'December 12, 1998 - Modem Wars', level: 3 },
		{
			type: 'text',
			text: 'Spent the evening reconnecting every five minutes. If you received a page with half a table missing, that is why. Blame the phone line, not the webmaster.'
		},
		{ type: 'heading', text: 'November 30, 1998 - Table Layouts Forever', level: 3 },
		{
			type: 'text',
			text: 'Rebuilt the whole site with nested tables. It renders identically in four browsers, as long as you agree that 760 pixels is the entire Internet.'
		},
		{ type: 'heading', text: 'November 03, 1998 - Guestbook Is Back', level: 3 },
		{
			type: 'text',
			text: 'The guestbook CGI is online again. Please sign it, or the counter will think nobody likes me.'
		},
		{ type: 'hr' },
		{
			type: 'links',
			items: [
				{ label: 'Sign the guestbook', href: 'www.ridwan.net/guestbook.html' },
				{ label: 'Back to the Home Page', href: HOME_ADDRESS }
			]
		}
	]
);

const guestbookPage = page(
	'www.ridwan.net/guestbook.html',
	'RidwanNet',
	'Guestbook',
	['guestbook', 'guest', 'book', 'sign', 'message', 'shoutout'],
	[
		{ type: 'heading', text: 'Guestbook', level: 1 },
		{
			type: 'text',
			text: 'Thanks for stopping by! Please take a moment to sign my guestbook before you leave. Entries are saved to this computer.'
		},
		{ type: 'guestbook' },
		{ type: 'hr' },
		{
			type: 'links',
			items: [{ label: 'Back to the Home Page', href: HOME_ADDRESS }]
		}
	],
	'guestbook'
);

const downloadsPage = page(
	'www.ridwan.net/downloads.html',
	'RidwanNet',
	'Download Center',
	['download', 'downloads', 'files', 'zip', 'wallpaper', 'midi'],
	[
		{ type: 'heading', text: 'Download Center', level: 1 },
		{
			type: 'text',
			text: 'All files are virus-scanned with the latest 1998 definitions. Download speeds may vary with the phase of the moon.'
		},
		{
			type: 'downloads',
			items: [
				{
					name: 'ridwan-wallpapers.zip',
					size: '1.2 MB',
					description: 'Twelve teal wallpapers for your desktop.'
				},
				{
					name: 'guestbook-cgi.pl',
					size: '12 KB',
					description: 'The guestbook script, in all its Perl glory.'
				},
				{
					name: 'midis-collection.zip',
					size: '4.7 MB',
					description: 'Two hundred and twelve MIDI files.'
				},
				{
					name: 'resume-1998.doc',
					size: '34 KB',
					description: 'My resume, typed with a real typewriter font.'
				}
			]
		},
		{ type: 'hr' },
		{
			type: 'links',
			items: [{ label: 'Back to the Home Page', href: HOME_ADDRESS }]
		}
	]
);

const linksPage = page(
	'www.ridwan.net/links.html',
	'RidwanNet',
	'Cool Links',
	['links', 'webring', 'cool', 'friends', 'bookmark'],
	[
		{ type: 'heading', text: 'Cool Links', level: 1 },
		{ type: 'heading', text: 'Sites I visit daily', level: 2 },
		{
			type: 'links',
			items: [
				{ label: 'GitHub - where the code lives', href: socialLinks.github, external: true },
				{
					label: 'LinkedIn - the professional me',
					href: socialLinks.linkedin,
					external: true
				},
				{ label: 'Instagram - the photographic me', href: socialLinks.instagram, external: true },
				{ label: 'WhatsApp - say hi directly', href: socialLinks.whatsapp, external: true },
				{ label: 'E-mail the webmaster', href: socialLinks.email, external: true }
			]
		},
		{ type: 'heading', text: 'Inside RidwanNet', level: 2 },
		{
			type: 'links',
			items: [
				{ label: 'About Me', href: 'www.ridwan.net/about.html' },
				{ label: 'Project Garage', href: 'www.ridwan.net/projects.html' },
				{ label: 'Ramblings', href: 'www.ridwan.net/blog.html' },
				{ label: 'Search RidwanNet', href: SEARCH_ADDRESS }
			]
		},
		{ type: 'hr' },
		{
			type: 'text',
			text: 'Want to trade links? E-mail me and I will add your homepage to the Cool Webring within three to five business days.'
		},
		{
			type: 'links',
			items: [{ label: 'Back to the Home Page', href: HOME_ADDRESS }]
		}
	]
);

const constructionPage = page(
	'www.ridwan.net/under-construction.html',
	'RidwanNet',
	'Under Construction',
	['construction', 'wip', 'coming soon', 'maintenance'],
	[
		{ type: 'construction', text: 'This section is under construction. Please come back later!' },
		{ type: 'heading', text: 'Under Construction', level: 1 },
		{
			type: 'text',
			text: 'The webmaster is currently rebuilding this page with newer GIFs. Expect it to be finished somewhere between next Tuesday and the heat death of the universe.'
		},
		{
			type: 'list',
			items: [
				'Animated flame GIFs: pending',
				'MIDI background music: pending',
				'Actual content: definitely pending'
			]
		},
		{ type: 'hr' },
		{
			type: 'links',
			items: [{ label: 'Back to the Home Page', href: HOME_ADDRESS }]
		}
	]
);

const searchPage = page(
	SEARCH_ADDRESS,
	'RidwanSeek',
	'Search RidwanNet',
	['search', 'find', 'query', 'engine', 'ridwanseek'],
	[
		{ type: 'heading', text: 'RidwanSeek', level: 1 },
		{
			type: 'text',
			text: 'Search every page on RidwanNet, all nine of them. Results are ranked by pure enthusiasm.'
		},
		{ type: 'search' },
		{ type: 'hr' },
		{
			type: 'links',
			items: [{ label: 'Back to the Home Page', href: HOME_ADDRESS }]
		}
	],
	'search'
);

export const webPages: WebPage[] = [
	homePage,
	aboutPage,
	projectsPage,
	blogPage,
	guestbookPage,
	downloadsPage,
	linksPage,
	constructionPage,
	searchPage
];

export function errorPage(address: string): WebPage {
	return {
		address,
		site: address,
		title: 'The page cannot be displayed',
		kind: 'error',
		keywords: ['error', 'cannot', 'displayed', 'server', 'dns'],
		blocks: [
			{ type: 'heading', text: 'The page cannot be displayed', level: 1 },
			{
				type: 'text',
				text: 'The page you are looking for is currently unavailable. The Web site might be experiencing technical difficulties, or you may need to adjust your browser settings.'
			},
			{ type: 'hr' },
			{ type: 'heading', text: 'Please try the following:', level: 2 },
			{
				type: 'list',
				items: [
					'Click the Refresh button, or try again later.',
					'If you typed the page address in the Address bar, make sure that it is spelled correctly.',
					'To check your connection settings, click the Tools menu, and then click Internet Options.',
					'If you are trying to reach a secure site, make sure your security settings support it.'
				]
			},
			{ type: 'hr' },
			{
				type: 'text',
				text: `Cannot find server or DNS Error — Internet Explorer — ${address}`
			},
			{
				type: 'links',
				items: [{ label: "Go to Ridwan's Home Page", href: HOME_ADDRESS }]
			}
		]
	};
}

function splitAddress(input: string): { host: string; path: string; query: string } {
	const noHash = input.split('#')[0];
	const [beforeQuery, query = ''] = noHash.split('?');
	const segments = beforeQuery.split('/');
	return { host: segments[0] ?? '', path: segments.slice(1).join('/'), query };
}

function readQuery(query: string, key: string): string {
	if (!query) return '';
	for (const pair of query.split('&')) {
		const [rawKey, rawValue = ''] = pair.split('=');
		if (decodeSafely(rawKey) === key) return decodeSafely(rawValue).trim();
	}
	return '';
}

function decodeSafely(value: string): string {
	try {
		return decodeURIComponent(value.replace(/\+/g, ' '));
	} catch {
		return value;
	}
}

function resolvePath(path: string): NormalizedAddress {
	const clean = path.replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase();
	if (!clean || clean === 'index.html' || clean === 'index.htm') {
		return { kind: 'page', address: HOME_ADDRESS };
	}
	const address = `${HOME_ADDRESS}/${clean}`;
	const known = webPages.some((entry) => entry.address === address);
	return known ? { kind: 'page', address } : { kind: 'unknown', address };
}

function resolveSearch(query: string): NormalizedAddress {
	const trimmed = query.trim();
	return trimmed ? { kind: 'search', query: trimmed } : { kind: 'page', address: SEARCH_ADDRESS };
}

function resolveWeb(rest: string, original: string): NormalizedAddress {
	const { host, path, query } = splitAddress(rest);
	const hostLower = host.toLowerCase();

	if (hostLower === SEARCH_ADDRESS) {
		const term = readQuery(query, 'q');
		return term ? { kind: 'search', query: term } : { kind: 'page', address: SEARCH_ADDRESS };
	}
	if (hostLower === 'ridwan.net' || hostLower === 'www.ridwan.net') return resolvePath(path);
	if (!host) return { kind: 'unknown', address: original };

	const url = /^[a-z][a-z0-9+.-]*:\/\//i.test(original) ? original : `http://${rest}`;
	return { kind: 'external', url };
}

export function normalizeAddress(raw: string): NormalizedAddress {
	const input = raw.trim();
	if (!input) return { kind: 'page', address: HOME_ADDRESS };

	const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(input)?.[1]?.toLowerCase();
	if (scheme === 'mailto') return { kind: 'external', url: input };
	if (scheme === 'http' || scheme === 'https' || scheme === 'ftp') {
		return resolveWeb(input.slice(scheme.length + 1).replace(/^\/\//, ''), input);
	}
	if (scheme) return { kind: 'unknown', address: input };

	const { host, path, query } = splitAddress(input);
	const hostLower = host.toLowerCase();

	if (hostLower === SEARCH_ADDRESS) {
		const term = readQuery(query, 'q');
		return term ? { kind: 'search', query: term } : { kind: 'page', address: SEARCH_ADDRESS };
	}
	if (hostLower === 'ridwan.net' || hostLower === 'www.ridwan.net') return resolvePath(path);
	if (HOME_ALIASES.has(hostLower)) return { kind: 'page', address: HOME_ADDRESS };
	if (!hostLower.includes('.')) {
		return input.includes('/') ? resolvePath(input) : resolveSearch(input);
	}
	if (FILE_EXTENSIONS.some((extension) => hostLower.endsWith(extension))) {
		return resolvePath(input);
	}
	return { kind: 'external', url: `http://${input}` };
}

export function resolvePage(address: string): WebPage {
	return webPages.find((entry) => entry.address === address) ?? errorPage(address);
}

function pageText(entry: WebPage): string[] {
	const lines: string[] = [];
	for (const block of entry.blocks) {
		if (block.type === 'heading' || block.type === 'text') lines.push(block.text);
		else if (block.type === 'list') lines.push(...block.items);
		else if (block.type === 'links') lines.push(...block.items.map((item) => item.label));
		else if (block.type === 'marquee') lines.push(block.text);
		else if (block.type === 'construction') lines.push(block.text);
		else if (block.type === 'downloads') {
			lines.push(...block.items.flatMap((item) => [item.name, item.description]));
		}
	}
	return lines;
}

function snippetFor(entry: WebPage, term: string): string {
	const lines = pageText(entry);
	const hit = lines.find((line) => line.toLowerCase().includes(term));
	const source = hit ?? lines[0] ?? '';
	const index = source.toLowerCase().indexOf(term);
	if (index === -1 || source.length <= 90) return source.slice(0, 90);
	const start = Math.max(0, index - 30);
	return `${start > 0 ? '...' : ''}${source.slice(start, start + 90)}`;
}

export function searchWeb(query: string): SearchResult[] {
	const term = query.trim().toLowerCase();
	if (!term) return [];

	const results: SearchResult[] = [];
	for (const entry of webPages) {
		if (entry.kind === 'search') continue;
		const haystack = [entry.title, ...entry.keywords, ...pageText(entry)].join(' ').toLowerCase();
		if (!haystack.includes(term)) continue;
		results.push({
			address: entry.address,
			title: entry.title,
			snippet: snippetFor(entry, term)
		});
	}
	return results;
}

export function mergeHistory(
	history: WebHistoryEntry[],
	entry: WebHistoryEntry,
	max = 20
): WebHistoryEntry[] {
	const next = history.filter((item) => item.address !== entry.address);
	next.unshift(entry);
	return next.slice(0, max);
}

export function toggleFavorite(favorites: WebFavorite[], favorite: WebFavorite): WebFavorite[] {
	return favorites.some((item) => item.address === favorite.address)
		? favorites.filter((item) => item.address !== favorite.address)
		: [...favorites, favorite];
}

export function isFavorite(favorites: WebFavorite[], address: string): boolean {
	return favorites.some((item) => item.address === address);
}
