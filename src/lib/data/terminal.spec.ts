import { describe, expect, it } from 'vitest';
import { site } from '#lib/config/site';
import { getAllPosts } from './posts';
import { profile, skills } from './profile';
import { projects } from './projects';
import {
	TERMINAL_BANNER,
	appendHistory,
	executeCommand,
	parseCommand,
	terminalCommands,
	type TerminalContext
} from './terminal';

const baseContext: TerminalContext = {
	sound: true,
	crt: true,
	wallpaper: 'teal',
	history: [],
	now: new Date('1998-12-12T09:30:00')
};

function run(input: string, context: Partial<TerminalContext> = {}) {
	return executeCommand(input, { ...baseContext, ...context });
}

function text(input: string, context: Partial<TerminalContext> = {}) {
	return run(input, context)
		.lines.map((line) => line.text)
		.join('\n');
}

describe('terminal - parseCommand', () => {
	it('returns null for empty input', () => {
		expect(parseCommand('')).toBeNull();
		expect(parseCommand('   ')).toBeNull();
		expect(parseCommand('/')).toBeNull();
	});

	it('parses a slash command with arguments and the remaining text', () => {
		expect(parseCommand('/open games')).toMatchObject({
			name: 'open',
			args: ['games'],
			rest: 'games',
			hasSlash: true
		});
		expect(parseCommand('  /ECHO Hello World  ')).toMatchObject({
			name: 'echo',
			args: ['Hello', 'World'],
			rest: 'Hello World',
			hasSlash: true
		});
	});

	it('flags input without a leading slash', () => {
		expect(parseCommand('help')).toMatchObject({ name: 'help', hasSlash: false });
	});
});

describe('terminal - banner', () => {
	it('renders a five line banner', () => {
		const lines = TERMINAL_BANNER.split('\n');
		expect(lines).toHaveLength(5);
		expect(TERMINAL_BANNER).toContain('#');
	});
});

describe('terminal - commands', () => {
	it('lists every command from /help', () => {
		const help = text('/help');
		for (const command of terminalCommands) {
			expect(help).toContain(command.usage);
		}
		expect(help).toContain('/open <target>');
	});

	it('prints system information', () => {
		const info = text('/info');
		expect(info).toContain('Ridwan OS 95');
		expect(info).toContain(site.url);
		expect(info).toContain(profile.role);
		expect(info).toContain(profile.focus);
	});

	it('prints the profile in /about', () => {
		const about = text('/about');
		expect(about).toContain(profile.name);
		expect(about).toContain(profile.role);
		expect(about).toContain(profile.bio[0]);
		expect(about).toContain(skills[0]);
	});

	it('lists projects and blog posts', () => {
		expect(text('/projects')).toContain(projects[0].title);
		expect(text('/projects')).toContain(`Projects (${projects.length})`);

		const posts = getAllPosts();
		expect(text('/blog')).toContain(posts[0].title);
		expect(text('/blog')).toContain(`Blog posts (${posts.length})`);
	});

	it('prints contact details and social links', () => {
		expect(text('/contact')).toContain('ridwanprwanto@gmail.com');
		expect(text('/social')).toContain('github.com/Ridwanprwnto');
	});

	it('echoes the remaining text', () => {
		expect(text('/echo hello world')).toContain('hello world');
	});

	it('opens apps and pages with /open', () => {
		expect(run('/open games').effects).toEqual([{ type: 'open-app', app: 'games' }]);
		expect(run('/open projects').effects).toEqual([{ type: 'navigate', href: '/projects' }]);
		expect(text('/open')).toContain('Usage: /open <target>');
		expect(text('/open nonsense')).toContain('Unknown target: nonsense');
	});

	it('launches Internet Explorer with /ie', () => {
		expect(run('/ie').effects).toEqual([{ type: 'open-app', app: 'internet' }]);
		expect(run('/ie www.ridwan.net/about.html').effects).toEqual([
			{ type: 'open-web', url: 'www.ridwan.net/about.html' }
		]);
	});

	it('searches the simulated web with /search', () => {
		expect(run('/search guestbook').effects).toEqual([
			{ type: 'open-web', url: 'search.ridwan.net?q=guestbook' }
		]);
		expect(run('/search').effects).toEqual([{ type: 'open-web', url: 'search.ridwan.net' }]);
	});

	it('prints the date and time', () => {
		expect(text('/date')).toContain('December 12, 1998');
		expect(text('/time')).toContain('09:30:00');
	});

	it('reports the current user', () => {
		expect(text('/whoami')).toContain('visitor@ridwan-os95');
	});

	it('reprints the banner', () => {
		expect(text('/banner')).toContain('#');
	});

	it('toggles sound and CRT settings', () => {
		const sound = run('/sound', { sound: true });
		expect(sound.effects).toEqual([{ type: 'toggle-sound' }]);
		expect(sound.lines[0].text).toContain('OFF');

		const crt = run('/crt', { crt: false });
		expect(crt.effects).toEqual([{ type: 'toggle-crt' }]);
		expect(crt.lines[0].text).toContain('ON');
	});

	it('changes the wallpaper with /theme', () => {
		expect(run('/theme navy').effects).toEqual([{ type: 'set-wallpaper', wallpaper: 'navy' }]);
		expect(text('/theme')).toContain('teal (current)');
		expect(text('/theme pink')).toContain('Unknown theme: pink');
	});

	it('shows the command history', () => {
		expect(text('/history')).toContain('No commands in history yet.');
		expect(text('/history', { history: ['/help', '/info'] })).toContain('02. /info');
	});

	it('clears the screen and closes the window', () => {
		expect(run('/clear')).toEqual({ lines: [], effects: [{ type: 'clear' }] });
		expect(run('/exit').effects).toEqual([{ type: 'close' }]);
	});

	it('reports unknown commands', () => {
		expect(text('/nope')).toContain('Bad command or file name: /nope');
		expect(text('help')).toContain('Commands start with a slash');
	});
});

describe('terminal - appendHistory', () => {
	it('ignores blank and repeated commands', () => {
		expect(appendHistory([], '   ')).toEqual([]);
		expect(appendHistory(['/help'], '/help')).toEqual(['/help']);
	});

	it('appends commands and caps the history', () => {
		expect(appendHistory(['/help'], '/info')).toEqual(['/help', '/info']);
		const history = Array.from({ length: 55 }, (_, index) => `/cmd${index}`);
		const capped = appendHistory(history, '/last', 50);
		expect(capped).toHaveLength(50);
		expect(capped[0]).toBe('/cmd6');
		expect(capped[49]).toBe('/last');
	});
});

describe('terminal - secrets', () => {
	it('unlocks the secret achievement with /iddqd', () => {
		const result = run('/iddqd');
		expect(result.effects).toContainEqual({ type: 'unlock-achievement', id: 'secret' });
		expect(result.lines.map((line) => line.text).join('\n')).toContain('God mode');
	});

	it('responds to classic easter egg commands', () => {
		expect(text('/matrix')).toContain('Wake up, Neo');
		expect(text('/xyzzy')).toBe('Nothing happens.');
		expect(run('/doom').effects).toContainEqual({ type: 'open-app', app: 'games' });
		expect(text('/secret')).toContain('Konami');
	});

	it('keeps secrets out of the help listing', () => {
		const names = terminalCommands.map((command) => command.name);
		for (const secret of ['matrix', 'iddqd', 'xyzzy', 'doom', 'secret']) {
			expect(names).not.toContain(secret);
		}
	});
});
