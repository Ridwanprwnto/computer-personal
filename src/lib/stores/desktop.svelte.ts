import { browser } from '$app/env';
import { appWindows, routeWindows, type AppId } from '#lib/config/navigation';
import type { IconName } from '#lib/components/ui/icons';

export interface WindowState {
	id: AppId;
	title: string;
	icon: IconName;
	x: number;
	y: number;
	width: number;
	height: number;
	z: number;
	open: boolean;
	minimized: boolean;
	maximized: boolean;
	resizable: boolean;
	restore?: { x: number; y: number; width: number; height: number };
}

export interface WindowMeta {
	title: string;
	icon: IconName;
	width?: number;
	height?: number;
}

const TASKBAR_HEIGHT = 30;

function viewport() {
	if (typeof window === 'undefined') return { width: 1024, height: 768 };
	return { width: window.innerWidth, height: window.innerHeight };
}

function centered(width: number, height: number, offset = 0) {
	const { width: vw, height: vh } = viewport();
	return {
		x: Math.max(8, Math.round((vw - width) / 2) + offset),
		y: Math.max(8, Math.round((vh - TASKBAR_HEIGHT - height) / 2) + offset)
	};
}

function createWindow(
	id: AppId,
	meta: { title: string; icon: IconName; width: number; height: number },
	open = false,
	offset = 0
): WindowState {
	const pos = centered(meta.width, meta.height, offset);
	return {
		id,
		title: meta.title,
		icon: meta.icon,
		x: pos.x,
		y: pos.y,
		width: meta.width,
		height: meta.height,
		z: id === 'main' ? 10 : 11,
		open,
		minimized: false,
		maximized: false,
		resizable: true
	};
}

function initialWindows(): Record<AppId, WindowState> {
	return {
		main: createWindow('main', routeWindows['/'], true),
		computer: createWindow('computer', appWindows.computer, false, 26),
		recycle: createWindow('recycle', appWindows.recycle, false, 52),
		readme: createWindow('readme', appWindows.readme, false, 78),
		display: createWindow('display', appWindows.display, false, 104),
		find: createWindow('find', appWindows.find, false, 130),
		player: createWindow('player', appWindows.player, false, 156),
		games: createWindow('games', appWindows.games, false, 182),
		internet: createWindow('internet', appWindows.internet, false, 208),
		terminal: createWindow('terminal', appWindows.terminal, false, 234),
		video: createWindow('video', appWindows.video, false, 260),
		error: createWindow('error', appWindows.error, false, 286),
		trophies: createWindow('trophies', appWindows.trophies, false, 312),
		notepad: createWindow('notepad', appWindows.notepad, false, 338),
		paint: createWindow('paint', appWindows.paint, false, 364),
		calc: createWindow('calc', appWindows.calc, false, 390)
	};
}

class DesktopStore {
	windows = $state<Record<AppId, WindowState>>(initialWindows());
	activeId = $state<AppId | null>('main');
	zCounter = $state(20);

	openWindows = $derived(Object.values(this.windows).filter((win) => win.open));

	get activeWindow(): WindowState | null {
		return this.activeId ? this.windows[this.activeId] : null;
	}

	get mainWindow(): WindowState {
		return this.windows.main;
	}

	focusWindow(id: AppId) {
		const win = this.windows[id];
		if (!win?.open) return;
		this.zCounter += 1;
		win.z = this.zCounter;
		this.activeId = id;
	}

	openWindow(id: AppId) {
		const win = this.windows[id];
		if (!win) return;

		if (!win.open) {
			win.open = true;
			win.minimized = false;
			if (id !== 'main') {
				const count = this.openWindows.filter((item) => item.id !== 'main').length;
				const pos = centered(win.width, win.height, count * 24);
				win.x = pos.x;
				win.y = pos.y;
			}
		}

		win.minimized = false;
		this.focusWindow(id);
	}

	closeWindow(id: AppId) {
		const win = this.windows[id];
		if (!win) return;
		win.open = false;
		win.minimized = false;
		win.maximized = false;
		win.restore = undefined;

		if (this.activeId === id) {
			const next = this.openWindows.filter((item) => item.id !== id).sort((a, b) => b.z - a.z)[0];
			this.activeId = next?.id ?? null;
			if (next) this.focusWindow(next.id);
		}
	}

	toggleMinimize(id: AppId) {
		const win = this.windows[id];
		if (!win?.open) return;

		if (win.minimized) {
			win.minimized = false;
			this.focusWindow(id);
			return;
		}

		win.minimized = true;
		if (this.activeId === id) {
			const next = this.openWindows
				.filter((item) => item.id !== id && !item.minimized)
				.sort((a, b) => b.z - a.z)[0];
			this.activeId = next?.id ?? null;
			if (next) this.focusWindow(next.id);
		}
	}

	toggleMaximize(id: AppId) {
		const win = this.windows[id];
		if (!win) return;

		if (win.maximized && win.restore) {
			win.x = win.restore.x;
			win.y = win.restore.y;
			win.width = win.restore.width;
			win.height = win.restore.height;
			win.maximized = false;
			win.restore = undefined;
		} else {
			win.restore = { x: win.x, y: win.y, width: win.width, height: win.height };
			win.maximized = true;
		}

		this.focusWindow(id);
	}

	moveWindow(id: AppId, x: number, y: number) {
		const win = this.windows[id];
		if (!win || win.maximized) return;
		const { width, height } = viewport();
		win.x = Math.max(0, Math.min(Math.round(x), Math.max(0, width - win.width)));
		win.y = Math.max(0, Math.min(Math.round(y), Math.max(0, height - TASKBAR_HEIGHT - 24)));
	}

	resizeWindow(id: AppId, width: number, height: number) {
		const win = this.windows[id];
		if (!win || win.maximized) return;
		const viewportSize = viewport();
		win.width = Math.max(280, Math.min(Math.round(width), viewportSize.width - win.x));
		win.height = Math.max(
			180,
			Math.min(Math.round(height), viewportSize.height - TASKBAR_HEIGHT - win.y)
		);
	}

	setWindowMeta(id: AppId, meta: WindowMeta) {
		const win = this.windows[id];
		if (!win) return;
		win.title = meta.title;
		win.icon = meta.icon;

		if (!meta.width || !meta.height) return;

		if (win.maximized && win.restore) {
			win.restore.width = meta.width;
			win.restore.height = meta.height;
		} else {
			win.width = meta.width;
			win.height = meta.height;
		}

		if (!win.open) {
			const pos = centered(meta.width, meta.height);
			win.x = pos.x;
			win.y = pos.y;
			return;
		}

		const { width, height } = viewport();
		win.x = Math.max(0, Math.min(win.x, Math.max(0, width - win.width)));
		win.y = Math.max(0, Math.min(win.y, Math.max(0, height - TASKBAR_HEIGHT - 24)));
	}

	clampAll() {
		if (!browser) return;
		const { width, height } = viewport();
		for (const win of Object.values(this.windows)) {
			if (!win.open || win.maximized) continue;
			win.x = Math.max(0, Math.min(win.x, Math.max(0, width - win.width)));
			win.y = Math.max(0, Math.min(win.y, Math.max(0, height - TASKBAR_HEIGHT - 24)));
		}
	}

	reset() {
		this.windows = initialWindows();
		this.activeId = 'main';
		this.zCounter = 20;
	}
}

export const desktop = new DesktopStore();
