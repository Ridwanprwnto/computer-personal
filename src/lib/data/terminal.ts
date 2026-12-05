import type { AppId } from '#lib/config/navigation';
import { contactDetails, site, socialLinks } from '#lib/config/site';
import { projects } from '#lib/data/projects';
import { getAllPosts } from '#lib/data/posts';
import { profile, skills } from '#lib/data/profile';
import type { Wallpaper } from '#lib/stores/settings.svelte';
import type { AchievementId } from '#lib/utils/achievements';

export type TerminalLineKind =
	'input' | 'output' | 'error' | 'success' | 'muted' | 'accent' | 'banner';

export interface TerminalMessage {
	kind: TerminalLineKind;
	text: string;
}

export type AppWindowId = Exclude<AppId, 'main'>;

export type TerminalEffect =
	| { type: 'navigate'; href: string }
	| { type: 'open-app'; app: AppWindowId }
	| { type: 'open-web'; url: string }
	| { type: 'clear' }
	| { type: 'toggle-sound' }
	| { type: 'toggle-crt' }
	| { type: 'set-wallpaper'; wallpaper: Wallpaper }
	| { type: 'unlock-achievement'; id: AchievementId }
	| { type: 'close' };

export interface TerminalContext {
	sound: boolean;
	crt: boolean;
	wallpaper: Wallpaper;
	history: string[];
	now?: Date;
}

export interface TerminalOutcome {
	lines: TerminalMessage[];
	effects: TerminalEffect[];
}

export interface ParsedCommand {
	name: string;
	args: string[];
	rest: string;
	raw: string;
	hasSlash: boolean;
}

export interface CommandSpec {
	name: string;
	usage: string;
	description: string;
}

export const WALLPAPER_NAMES: Wallpaper[] = ['teal', 'navy', 'black', 'gray'];

const BANNER_FONT: Record<string, string[]> = {
	R: ['#### ', '#   #', '#### ', '#  # ', '#   #'],
	I: ['#####', '  #  ', '  #  ', '  #  ', '#####'],
	D: ['#### ', '#   #', '#   #', '#   #', '#### '],
	W: ['#   #', '#   #', '# # #', '## ##', '#   #'],
	A: [' ### ', '#   #', '#####', '#   #', '#   #'],
	N: ['#   #', '##  #', '# # #', '#  ##', '#   #'],
	O: [' ### ', '#   #', '#   #', '#   #', ' ### '],
	S: [' ####', '#    ', ' ### ', '    #', '#### '],
	'9': [' ### ', '#   #', ' ####', '    #', ' ### '],
	'5': ['#####', '#    ', '#### ', '    #', '#### '],
	' ': ['     ', '     ', '     ', '     ', '     ']
};

function renderBanner(text: string): string {
	const glyphs = [...text.toUpperCase()].map(
		(character) => BANNER_FONT[character] ?? BANNER_FONT[' ']
	);
	return Array.from({ length: 5 }, (_, row) => glyphs.map((glyph) => glyph[row]).join(' ')).join(
		'\n'
	);
}

export const TERMINAL_BANNER = renderBanner('RIDWAN OS 95');
export const TERMINAL_CAPTION = 'Ridwan OS 95 [Version 1.0] (C) 1998 Ridwan Purwanto';

export const terminalCommands: CommandSpec[] = [
	{ name: 'help', usage: '/help', description: 'Show this list of commands.' },
	{ name: 'info', usage: '/info', description: 'Show information about this system.' },
	{ name: 'about', usage: '/about', description: 'Read a short biography.' },
	{ name: 'projects', usage: '/projects', description: 'List every project.' },
	{ name: 'blog', usage: '/blog', description: 'List every blog post.' },
	{ name: 'contact', usage: '/contact', description: 'Show contact details.' },
	{ name: 'social', usage: '/social', description: 'Show social profile links.' },
	{ name: 'open', usage: '/open <target>', description: 'Open an app or a page.' },
	{ name: 'ie', usage: '/ie [address]', description: 'Launch Internet Explorer.' },
	{ name: 'search', usage: '/search [query]', description: 'Search the simulated web.' },
	{ name: 'date', usage: '/date', description: 'Print today’s date.' },
	{ name: 'time', usage: '/time', description: 'Print the current time.' },
	{ name: 'whoami', usage: '/whoami', description: 'Print the current user.' },
	{ name: 'echo', usage: '/echo <text>', description: 'Print the given text.' },
	{ name: 'banner', usage: '/banner', description: 'Print the boot banner again.' },
	{ name: 'sound', usage: '/sound', description: 'Toggle sound effects.' },
	{ name: 'crt', usage: '/crt', description: 'Toggle CRT scanlines.' },
	{ name: 'theme', usage: '/theme [name]', description: 'Change the desktop wallpaper.' },
	{ name: 'history', usage: '/history', description: 'Show the command history.' },
	{ name: 'clear', usage: '/clear', description: 'Clear the screen.' },
	{ name: 'exit', usage: '/exit', description: 'Close this window.' }
];

interface OpenTarget {
	kind: 'app' | 'route';
	value: string;
}

const OPEN_TARGETS: Record<string, OpenTarget> = {
	computer: { kind: 'app', value: 'computer' },
	recycle: { kind: 'app', value: 'recycle' },
	bin: { kind: 'app', value: 'recycle' },
	readme: { kind: 'app', value: 'readme' },
	help: { kind: 'app', value: 'readme' },
	display: { kind: 'app', value: 'display' },
	settings: { kind: 'app', value: 'display' },
	find: { kind: 'app', value: 'find' },
	player: { kind: 'app', value: 'player' },
	music: { kind: 'app', value: 'player' },
	video: { kind: 'app', value: 'video' },
	youtube: { kind: 'app', value: 'video' },
	games: { kind: 'app', value: 'games' },
	gamestation: { kind: 'app', value: 'games' },
	internet: { kind: 'app', value: 'internet' },
	ie: { kind: 'app', value: 'internet' },
	terminal: { kind: 'app', value: 'terminal' },
	cmd: { kind: 'app', value: 'terminal' },
	trophies: { kind: 'app', value: 'trophies' },
	achievements: { kind: 'app', value: 'trophies' },
	notepad: { kind: 'app', value: 'notepad' },
	edit: { kind: 'app', value: 'notepad' },
	paint: { kind: 'app', value: 'paint' },
	mspaint: { kind: 'app', value: 'paint' },
	calc: { kind: 'app', value: 'calc' },
	calculator: { kind: 'app', value: 'calc' },
	about: { kind: 'route', value: '/' },
	home: { kind: 'route', value: '/' },
	projects: { kind: 'route', value: '/projects' },
	blog: { kind: 'route', value: '/blog' },
	contact: { kind: 'route', value: '/contact' },
	certifications: { kind: 'route', value: '/certifications' },
	certs: { kind: 'route', value: '/certifications' },
	cv: { kind: 'route', value: '/cv' },
	resume: { kind: 'route', value: '/cv' }
};

function line(kind: TerminalLineKind, text: string): TerminalMessage {
	return { kind, text };
}

export function parseCommand(raw: string): ParsedCommand | null {
	const trimmed = raw.trim();
	if (!trimmed) return null;

	const hasSlash = trimmed.startsWith('/');
	const body = hasSlash ? trimmed.slice(1).trim() : trimmed;
	if (!body) return null;

	const [head, ...tail] = body.split(/\s+/);
	return {
		name: head.toLowerCase(),
		args: tail,
		rest: body.slice(head.length).trim(),
		raw: trimmed,
		hasSlash
	};
}

function helpLines(): TerminalMessage[] {
	const width = Math.max(...terminalCommands.map((command) => command.usage.length));
	return [
		line('accent', 'Available commands:'),
		...terminalCommands.map((command) =>
			line('output', `  ${command.usage.padEnd(width)}  ${command.description}`)
		),
		line('muted', ''),
		line('muted', 'Tip: use /open <target> to launch an app or a page.')
	];
}

function projectLines(): TerminalMessage[] {
	const lines = [line('accent', `Projects (${projects.length})`)];
	projects.forEach((project, index) => {
		const number = String(index + 1).padStart(2, '0');
		lines.push(
			line('output', `  ${number}. [${project.year}] ${project.title} (${project.category})`)
		);
	});
	lines.push(line('muted', ''), line('muted', 'Open the full explorer with /open projects.'));
	return lines;
}

function blogLines(): TerminalMessage[] {
	const posts = getAllPosts();
	const lines = [line('accent', `Blog posts (${posts.length})`)];
	posts.forEach((post, index) => {
		const number = String(index + 1).padStart(2, '0');
		lines.push(line('output', `  ${number}. ${post.publishedAt}  ${post.title}`));
	});
	lines.push(line('muted', ''), line('muted', 'Open the blog with /open blog.'));
	return lines;
}

function contactLines(): TerminalMessage[] {
	const lines = [line('accent', 'Contact')];
	contactDetails.forEach((detail) => {
		lines.push(line('output', `  ${detail.label.padEnd(10)} ${detail.value}`));
	});
	lines.push(line('muted', ''), line('muted', 'Use /social for profile links.'));
	return lines;
}

function socialLines(): TerminalMessage[] {
	const entries: [string, string][] = [
		['GitHub', socialLinks.github],
		['Instagram', socialLinks.instagram],
		['LinkedIn', socialLinks.linkedin],
		['E-mail', socialLinks.email],
		['WhatsApp', socialLinks.whatsapp]
	];
	return [
		line('accent', 'Social links'),
		...entries.map(([label, value]) => line('output', `  ${label.padEnd(10)} ${value}`))
	];
}

function openLines(args: string[]): TerminalOutcome {
	const target = args[0]?.toLowerCase();
	if (!target) {
		return {
			lines: [
				line('accent', 'Usage: /open <target>'),
				line('muted', `Targets: ${Object.keys(OPEN_TARGETS).sort().join(', ')}`)
			],
			effects: []
		};
	}

	const entry = OPEN_TARGETS[target];
	if (!entry) {
		return {
			lines: [
				line('error', `Unknown target: ${target}`),
				line('muted', `Try: ${Object.keys(OPEN_TARGETS).sort().join(', ')}`)
			],
			effects: []
		};
	}

	const message = line('success', `Opening ${target}...`);
	return entry.kind === 'app'
		? { lines: [message], effects: [{ type: 'open-app', app: entry.value as AppWindowId }] }
		: { lines: [message], effects: [{ type: 'navigate', href: entry.value }] };
}

function themeLines(args: string[], ctx: TerminalContext): TerminalOutcome {
	const choice = args[0]?.toLowerCase();
	if (!choice) {
		return {
			lines: [
				line('accent', 'Wallpaper themes'),
				...WALLPAPER_NAMES.map((name) =>
					line(
						name === ctx.wallpaper ? 'success' : 'output',
						`  ${name}${name === ctx.wallpaper ? ' (current)' : ''}`
					)
				),
				line('muted', ''),
				line('muted', 'Usage: /theme <name>')
			],
			effects: []
		};
	}

	if (!WALLPAPER_NAMES.includes(choice as Wallpaper)) {
		return {
			lines: [
				line('error', `Unknown theme: ${choice}`),
				line('muted', `Choose one of: ${WALLPAPER_NAMES.join(', ')}`)
			],
			effects: []
		};
	}

	return {
		lines: [line('success', `Wallpaper set to ${choice}.`)],
		effects: [{ type: 'set-wallpaper', wallpaper: choice as Wallpaper }]
	};
}

export function executeCommand(raw: string, ctx: TerminalContext): TerminalOutcome {
	const parsed = parseCommand(raw);
	if (!parsed) return { lines: [], effects: [] };

	if (!parsed.hasSlash) {
		return {
			lines: [line('error', `Commands start with a slash. Try /help instead of "${parsed.raw}".`)],
			effects: []
		};
	}

	const now = ctx.now ?? new Date();

	switch (parsed.name) {
		case 'help':
			return { lines: helpLines(), effects: [] };
		case 'info':
			return {
				lines: [
					line('accent', TERMINAL_CAPTION),
					line('output', `${profile.name} — ${profile.role}`),
					line('output', `Focus: ${profile.focus}`),
					line('output', `Web: ${site.url}`),
					line('muted', ''),
					line('muted', 'Type /help to see what this shell can do.')
				],
				effects: []
			};
		case 'about':
			return {
				lines: [
					line('accent', `About ${profile.name}`),
					line('output', profile.role),
					...profile.bio.map((paragraph) => line('output', paragraph)),
					line('muted', ''),
					line('output', `Skills: ${skills.join(', ')}`),
					line('muted', ''),
					line('muted', 'Use /projects or /blog to dig deeper.')
				],
				effects: []
			};
		case 'projects':
			return { lines: projectLines(), effects: [] };
		case 'blog':
			return { lines: blogLines(), effects: [] };
		case 'contact':
			return { lines: contactLines(), effects: [] };
		case 'social':
			return { lines: socialLines(), effects: [] };
		case 'open':
			return openLines(parsed.args);
		case 'ie': {
			const address = parsed.rest;
			if (!address) {
				return {
					lines: [line('success', 'Opening Internet Explorer...')],
					effects: [{ type: 'open-app', app: 'internet' }]
				};
			}
			return {
				lines: [line('success', `Opening Internet Explorer at ${address}...`)],
				effects: [{ type: 'open-web', url: address }]
			};
		}
		case 'search': {
			const query = parsed.rest;
			const url = query ? `search.ridwan.net?q=${encodeURIComponent(query)}` : 'search.ridwan.net';
			return {
				lines: [
					line('success', query ? `Searching RidwanNet for "${query}"...` : 'Opening RidwanSeek...')
				],
				effects: [{ type: 'open-web', url }]
			};
		}
		case 'date':
			return {
				lines: [
					line(
						'output',
						now.toLocaleDateString('en-US', {
							weekday: 'long',
							year: 'numeric',
							month: 'long',
							day: 'numeric'
						})
					)
				],
				effects: []
			};
		case 'time':
			return {
				lines: [
					line(
						'output',
						now.toLocaleTimeString('en-US', {
							hour: '2-digit',
							minute: '2-digit',
							second: '2-digit'
						})
					)
				],
				effects: []
			};
		case 'whoami':
			return {
				lines: [line('output', 'visitor@ridwan-os95'), line('muted', 'Ridwan OS 95 guest session')],
				effects: []
			};
		case 'echo':
			return { lines: [line('output', parsed.rest)], effects: [] };
		case 'banner':
			return {
				lines: [line('banner', TERMINAL_BANNER), line('accent', TERMINAL_CAPTION)],
				effects: []
			};
		case 'sound': {
			const next = !ctx.sound;
			return {
				lines: [line('success', `Sound effects: ${next ? 'ON' : 'OFF'}`)],
				effects: [{ type: 'toggle-sound' }]
			};
		}
		case 'crt': {
			const next = !ctx.crt;
			return {
				lines: [line('success', `CRT scanlines: ${next ? 'ON' : 'OFF'}`)],
				effects: [{ type: 'toggle-crt' }]
			};
		}
		case 'theme':
			return themeLines(parsed.args, ctx);
		case 'matrix':
			return {
				lines: [
					line('success', 'Wake up, Neo...'),
					line('output', 'The Matrix has you.'),
					line('output', 'Follow the white rabbit.'),
					line('accent', 'Knock, knock.')
				],
				effects: []
			};
		case 'iddqd':
			return {
				lines: [
					line('success', 'God mode enabled. (Not really, but nice try.)'),
					line('muted', 'A trophy has been added to My Computer > Trophies.')
				],
				effects: [{ type: 'unlock-achievement', id: 'secret' }]
			};
		case 'xyzzy':
			return { lines: [line('muted', 'Nothing happens.')], effects: [] };
		case 'doom':
			return {
				lines: [line('success', 'Rip and tear! Opening Game Station...')],
				effects: [{ type: 'open-app', app: 'games' }]
			};
		case 'secret':
			return {
				lines: [
					line('accent', 'There is no secret here.'),
					line('muted', 'Older players might remember a certain Konami code.')
				],
				effects: []
			};
		case 'history':
			if (!ctx.history.length) {
				return { lines: [line('muted', 'No commands in history yet.')], effects: [] };
			}
			return {
				lines: [
					line('accent', 'Command history'),
					...ctx.history.map((command, index) =>
						line('output', `  ${String(index + 1).padStart(2, '0')}. ${command}`)
					)
				],
				effects: []
			};
		case 'clear':
			return { lines: [], effects: [{ type: 'clear' }] };
		case 'exit':
			return {
				lines: [line('muted', 'Closing MS-DOS Prompt...')],
				effects: [{ type: 'close' }]
			};
		default:
			return {
				lines: [
					line('error', `Bad command or file name: /${parsed.name}`),
					line('muted', 'Type /help for a list of commands.')
				],
				effects: []
			};
	}
}

export function appendHistory(history: string[], command: string, max = 50): string[] {
	const trimmed = command.trim();
	if (!trimmed) return history;
	if (history[history.length - 1] === trimmed) return history;
	return [...history, trimmed].slice(-max);
}
