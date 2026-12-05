import type { IconName } from '#lib/components/ui/icons';
import { site } from '#lib/config/site';

export type AppId =
	| 'main'
	| 'computer'
	| 'recycle'
	| 'readme'
	| 'display'
	| 'find'
	| 'player'
	| 'video'
	| 'games'
	| 'internet'
	| 'terminal'
	| 'trophies'
	| 'notepad'
	| 'paint'
	| 'calc'
	| 'error';

export interface WindowMeta {
	title: string;
	icon: IconName;
	width: number;
	height: number;
}

export const appWindows: Record<Exclude<AppId, 'main'>, WindowMeta> = {
	computer: { title: 'My Computer', icon: 'computer', width: 560, height: 430 },
	recycle: { title: 'Recycle Bin', icon: 'bin', width: 500, height: 340 },
	readme: { title: 'Read Me - Ridwan OS 95', icon: 'readme', width: 580, height: 430 },
	display: { title: 'Display Properties', icon: 'display', width: 520, height: 560 },
	find: { title: 'Find: All Files', icon: 'find', width: 480, height: 330 },
	player: { title: 'Media Player', icon: 'music', width: 560, height: 440 },
	video: { title: 'Video Player', icon: 'video', width: 680, height: 620 },
	games: { title: 'Game Station', icon: 'gamepad', width: 680, height: 540 },
	internet: { title: 'Internet Explorer', icon: 'internet', width: 760, height: 600 },
	terminal: { title: 'MS-DOS Prompt', icon: 'terminal', width: 620, height: 400 },
	trophies: { title: 'Trophies', icon: 'trophy', width: 520, height: 420 },
	notepad: { title: 'Untitled - Notepad', icon: 'notepad', width: 560, height: 440 },
	paint: { title: 'untitled - Paint', icon: 'paint', width: 620, height: 500 },
	calc: { title: 'Calculator', icon: 'calc', width: 300, height: 360 },
	error: { title: 'Ridwan OS 95', icon: 'error', width: 430, height: 230 }
};

export interface RouteWindowMeta extends WindowMeta {
	route: string;
}

export const routeWindows: Record<string, RouteWindowMeta> = {
	'/': {
		route: '/',
		title: `About - ${site.title}`,
		icon: 'contact',
		width: 720,
		height: 580
	},
	'/projects': {
		route: '/projects',
		title: 'Projects - C:\\Projects',
		icon: 'folder',
		width: 780,
		height: 590
	},
	'/blog': {
		route: '/blog',
		title: 'Blog - C:\\Blog',
		icon: 'blog',
		width: 720,
		height: 540
	},
	'/certifications': {
		route: '/certifications',
		title: 'Certifications',
		icon: 'certificate',
		width: 540,
		height: 380
	},
	'/contact': {
		route: '/contact',
		title: 'Contact - Address Book',
		icon: 'mail',
		width: 640,
		height: 520
	},
	'/cv': {
		route: '/cv',
		title: 'Ridwan Purwanto - WordPad',
		icon: 'document',
		width: 820,
		height: 620
	}
};

export function routeMeta(
	pathname: string,
	postTitle?: string,
	projectTitle?: string
): RouteWindowMeta {
	if (pathname.startsWith('/blog/') && pathname !== '/blog') {
		return {
			route: pathname,
			title: `${postTitle ?? 'Article'} - WordPad`,
			icon: 'document',
			width: 820,
			height: 620
		};
	}

	if (pathname.startsWith('/projects/') && pathname !== '/projects') {
		return {
			route: pathname,
			title: `${projectTitle ?? 'Project'} - ${site.os}`,
			icon: 'folder-open',
			width: 820,
			height: 620
		};
	}

	return (
		routeWindows[pathname] ?? {
			route: pathname,
			title: site.os,
			icon: 'computer',
			width: 640,
			height: 480
		}
	);
}

export const desktopIcons = [
	{ id: 'about', label: 'About Me', icon: 'contact', href: '/' },
	{ id: 'projects', label: 'Projects', icon: 'folder', href: '/projects' },
	{ id: 'blog', label: 'Blog', icon: 'blog', href: '/blog' },
	{ id: 'certifications', label: 'Certifications', icon: 'certificate', href: '/certifications' },
	{ id: 'contact', label: 'Contact', icon: 'mail', href: '/contact' },
	{ id: 'computer', label: 'My Computer', icon: 'computer', app: 'computer' },
	{ id: 'readme', label: 'Read Me', icon: 'readme', app: 'readme' },
	{ id: 'player', label: 'Music Player', icon: 'music', app: 'player' },
	{ id: 'video', label: 'Video Player', icon: 'video', app: 'video' },
	{ id: 'games', label: 'Game Station', icon: 'gamepad', app: 'games' },
	{ id: 'internet', label: 'Internet Explorer', icon: 'internet', app: 'internet' },
	{ id: 'terminal', label: 'MS-DOS Prompt', icon: 'terminal', app: 'terminal' },
	{ id: 'recycle', label: 'Recycle Bin', icon: 'bin', app: 'recycle' }
] as const;

export const startPrograms = [
	{ label: 'About Me', icon: 'contact', href: '/' },
	{ label: 'Projects', icon: 'folder', href: '/projects' },
	{ label: 'Blog', icon: 'blog', href: '/blog' },
	{ label: 'Certifications', icon: 'certificate', href: '/certifications' },
	{ label: 'Curriculum Vitae', icon: 'document', href: '/cv' },
	{ label: 'Contact', icon: 'mail', href: '/contact' }
] as const;
