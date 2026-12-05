<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onMount } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { desktop } from '#lib/stores/desktop.svelte';
	import { browserStore } from '#lib/stores/browser.svelte';
	import { settings, wallpaperColors } from '#lib/stores/settings.svelte';
	import { player } from '#lib/stores/player.svelte';
	import { achievementsStore } from '#lib/stores/achievements.svelte';
	import { screensaver } from '#lib/stores/screensaver.svelte';
	import { playSound, playStartupOnce } from '#lib/utils/sounds';
	import { desktopIcons, routeMeta, type AppId } from '#lib/config/navigation';
	import type { BlogPostMeta } from '#lib/data/posts';
	import DesktopIcon from './DesktopIcon.svelte';
	import Window from './Window.svelte';
	import WindowManager from './WindowManager.svelte';
	import SoundCloudHost from './SoundCloudHost.svelte';
	import Taskbar from './Taskbar.svelte';
	import StartMenu from './StartMenu.svelte';
	import ContextMenu from './ContextMenu.svelte';
	import Dialog from './Dialog.svelte';
	import BootScreen from './BootScreen.svelte';
	import ShutdownScreen from './ShutdownScreen.svelte';
	import RunDialog from './RunDialog.svelte';
	import ShutdownDialog from './ShutdownDialog.svelte';
	import AchievementToast from './AchievementToast.svelte';
	import Screensaver from './Screensaver.svelte';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	let { children, posts = [] }: { children: Snippet; posts?: BlogPostMeta[] } = $props();

	let startOpen = $state(false);
	let contextMenu = $state<{ x: number; y: number } | null>(null);
	let selectedIcon = $state<string | null>(null);
	let iconSort = $state<'name' | 'type'>('name');
	let layoutNonce = $state(0);
	let runOpen = $state(false);
	let shutdownOpen = $state(false);
	let showShutdown = $state(false);
	let errorDialog = $state<{ title: string; message: string } | null>(null);
	let secretDialog = $state(false);
	let konamiIndex = 0;
	let showBoot = $state(true);
	let startupPlayed = $state(false);
	let lastPointer = { x: 0, y: 0 };
	let idleTimer: number | undefined;

	const postTitle = $derived((page.data as { post?: { title?: string } }).post?.title);
	const projectTitle = $derived((page.data as { project?: { title?: string } }).project?.title);
	const meta = $derived(routeMeta(page.url.pathname, postTitle, projectTitle));

	const sortedIcons = $derived(
		[...desktopIcons].sort((a, b) => {
			if (iconSort === 'type')
				return a.icon.localeCompare(b.icon) || a.label.localeCompare(b.label);
			return a.label.localeCompare(b.label);
		})
	);

	afterNavigate(() => {
		desktop.openWindow('main');
	});

	$effect(() => {
		desktop.setWindowMeta('main', meta);
	});

	onMount(() => {
		settings.load();
		achievementsStore.load();
		achievementsStore.unlock('first-boot');
		if (new Date().getHours() < 5) achievementsStore.unlock('night-owl');

		const activityEvents = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'];
		activityEvents.forEach((event) =>
			window.addEventListener(event, handleActivity, { passive: true })
		);

		let bootTimer: number | undefined;
		let booted = false;
		try {
			booted = sessionStorage.getItem('ridwan-os-booted') === '1';
		} catch {
			// keep the default when session storage is unavailable
		}

		if (booted) {
			showBoot = false;
		} else {
			bootTimer = window.setTimeout(() => finishBoot(), settings.reduceMotion ? 300 : 1600);
		}

		return () => {
			activityEvents.forEach((event) => window.removeEventListener(event, handleActivity));
			if (bootTimer) window.clearTimeout(bootTimer);
			if (idleTimer) window.clearTimeout(idleTimer);
		};
	});

	function scheduleIdle() {
		if (idleTimer) {
			window.clearTimeout(idleTimer);
			idleTimer = undefined;
		}
		if (!settings.screensaver || screensaver.active) return;
		idleTimer = window.setTimeout(() => {
			if (settings.screensaver && !showBoot && !showShutdown) screensaver.preview();
		}, settings.screensaverDelay * 1000);
	}

	function handleActivity() {
		if (screensaver.active || showShutdown) return;
		scheduleIdle();
	}

	function dismissScreensaver() {
		screensaver.dismiss();
		scheduleIdle();
	}

	$effect(() => {
		scheduleIdle();
		return () => {
			if (idleTimer) window.clearTimeout(idleTimer);
		};
	});

	function finishBoot() {
		showBoot = false;
		try {
			sessionStorage.setItem('ridwan-os-booted', '1');
		} catch {
			// session storage may be unavailable
		}
		desktop.openWindow('main');
	}

	function handleFirstInteraction(event: PointerEvent) {
		lastPointer = { x: event.clientX, y: event.clientY };
		if (startupPlayed) return;
		startupPlayed = true;
		playStartupOnce();
	}

	function navigate(href: string) {
		desktop.openWindow('main');
		playSound('open');
		if (href.startsWith('/blog/')) achievementsStore.unlock('reader');
		void goto(resolve(href as '/'));
		startOpen = false;
		contextMenu = null;
	}

	function openApp(id: Exclude<AppId, 'main'>) {
		playSound('open');
		desktop.openWindow(id);
		achievementsStore.noteApp(id);
		if (id === 'computer') achievementsStore.unlock('explorer');
		if (id === 'paint') achievementsStore.unlock('artist');
		startOpen = false;
		contextMenu = null;
	}

	function openIcon(href: string | undefined, app: Exclude<AppId, 'main'> | undefined) {
		if (href) navigate(href);
		else if (app) openApp(app);
	}

	function handleDesktopClick(event: MouseEvent) {
		const target = event.target as HTMLElement;
		if (
			target.closest('.start-menu') ||
			target.closest('.context-menu') ||
			target.closest('.start-button') ||
			target.closest('.desktop-icon')
		) {
			return;
		}
		startOpen = false;
		contextMenu = null;
		selectedIcon = null;
	}

	function handleContextMenu(event: MouseEvent) {
		if ((event.target as HTMLElement).closest('.w95-window')) return;
		event.preventDefault();
		startOpen = false;
		selectedIcon = null;

		// The runtime event is a PointerEvent; Svelte types this handler as MouseEvent.
		const pointerType = (event as PointerEvent).pointerType;

		// Touch long-press synthesises contextmenu at 0,0 — fall back to the
		// last real pointer position recorded on pointerdown.
		const fromTouch = pointerType === 'touch' || pointerType === 'pen';
		const x = fromTouch || event.clientX === 0 ? lastPointer.x : event.clientX;
		const y = fromTouch || event.clientY === 0 ? lastPointer.y : event.clientY;
		contextMenu = { x, y };
	}

	const KONAMI = [
		'arrowup',
		'arrowup',
		'arrowdown',
		'arrowdown',
		'arrowleft',
		'arrowright',
		'arrowleft',
		'arrowright',
		'b',
		'a'
	];

	function trackKonami(key: string) {
		if (key === KONAMI[konamiIndex]) {
			konamiIndex += 1;
			if (konamiIndex === KONAMI.length) {
				konamiIndex = 0;
				activateSecret();
			}
			return;
		}
		konamiIndex = key === KONAMI[0] ? 1 : 0;
	}

	function activateSecret() {
		achievementsStore.unlock('secret');
		playSound('win');
		secretDialog = true;
	}

	function handleGlobalKeydown(event: KeyboardEvent) {
		trackKonami(event.key.toLowerCase());

		if (event.key !== 'Escape') return;
		if (secretDialog) secretDialog = false;
		else if (startOpen) startOpen = false;
		else if (contextMenu) contextMenu = null;
		else if (errorDialog) errorDialog = null;
		else if (runOpen) runOpen = false;
		else if (shutdownOpen) shutdownOpen = false;
	}

	function showError(message: string, title = 'Error') {
		playSound('error');
		errorDialog = { title, message };
	}

	function handleRun(command: string) {
		runOpen = false;
		const normalized = command
			.trim()
			.toLowerCase()
			.replace(/\.exe$/, '');

		switch (normalized) {
			case 'about':
			case 'home':
				navigate('/');
				break;
			case 'projects':
			case 'explorer':
				navigate('/projects');
				break;
			case 'blog':
				navigate('/blog');
				break;
			case 'contact':
				navigate('/contact');
				break;
			case 'certs':
			case 'certifications':
				navigate('/certifications');
				break;
			case 'cv':
			case 'resume':
			case 'vitae':
				navigate('/cv');
				break;
			case 'help':
			case 'readme':
				openApp('readme');
				break;
			case 'display':
			case 'settings':
				openApp('display');
				break;
			case 'find':
				openApp('find');
				break;
			case 'player':
			case 'music':
			case 'mediaplayer':
				openApp('player');
				break;
			case 'video':
			case 'videos':
			case 'youtube':
			case 'yt':
				openApp('video');
				break;
			case 'games':
			case 'game':
			case 'arcade':
			case 'station':
			case 'gamestation':
				openApp('games');
				break;
			case 'internet':
			case 'ie':
			case 'iexplore':
			case 'browser':
			case 'web':
			case 'www':
				openApp('internet');
				break;
			case 'cmd':
			case 'command':
			case 'terminal':
			case 'console':
			case 'dos':
			case 'msdos':
			case 'shell':
				openApp('terminal');
				break;
			case 'shutdown':
				shutdownOpen = true;
				break;
			case 'trophies':
			case 'achievements':
			case 'trophy':
				openApp('trophies');
				break;
			case 'notepad':
			case 'edit':
				openApp('notepad');
				break;
			case 'paint':
			case 'mspaint':
				openApp('paint');
				break;
			case 'calc':
			case 'calculator':
				openApp('calc');
				break;
			default:
				if (/^[a-z][a-z0-9+.-]*:/i.test(command) || command.includes('.')) {
					browserStore.requestUrl(command);
					openApp('internet');
					break;
				}
				showError(
					`Cannot find the file '${command}' (or one of its components). Make sure the path and filename are correct and that all required libraries are available.`
				);
		}
	}

	function confirmShutdown() {
		shutdownOpen = false;
		player.pause();
		playSound('shutdown');
		showShutdown = true;
	}

	function refreshDesktop() {
		playSound('click');
		desktop.clampAll();
		layoutNonce += 1;
		selectedIcon = null;
		contextMenu = null;
	}
</script>

<svelte:window onkeydown={handleGlobalKeydown} onresize={() => desktop.clampAll()} />

{#snippet errorButtons()}
	<button class="w95-button" onclick={() => (errorDialog = null)}>OK</button>
{/snippet}

{#snippet secretButtons()}
	<button class="w95-button" onclick={() => (secretDialog = false)}>Cool</button>
{/snippet}

<div
	class="w95-desktop"
	class:crt-on={settings.crt}
	class:reduce-motion={settings.reduceMotion}
	style="background: {wallpaperColors[settings.wallpaper]};"
	onclick={handleDesktopClick}
	oncontextmenu={handleContextMenu}
	onpointerdown={handleFirstInteraction}
	role="presentation"
>
	<div class="desktop-icons" aria-label="Desktop icons">
		{#key layoutNonce}
			{#each sortedIcons as icon (icon.id)}
				<DesktopIcon
					label={icon.label}
					icon={icon.icon}
					selected={selectedIcon === icon.id}
					onselect={() => (selectedIcon = icon.id)}
					onopen={() =>
						openIcon('href' in icon ? icon.href : undefined, 'app' in icon ? icon.app : undefined)}
				/>
			{/each}
		{/key}
	</div>

	{#if desktop.windows.main.open}
		<Window id="main">
			{@render children()}
		</Window>
	{/if}

	<WindowManager {posts} />

	<SoundCloudHost />

	<Taskbar {startOpen} onstart={() => (startOpen = !startOpen)} />

	{#if startOpen}
		<StartMenu
			{posts}
			onclose={() => (startOpen = false)}
			onnavigate={navigate}
			onopenapp={openApp}
			onrun={() => (runOpen = true)}
			onshutdown={() => (shutdownOpen = true)}
			onfind={() => openApp('find')}
			onreadme={() => openApp('readme')}
			onopensettings={() => openApp('display')}
		/>
	{/if}

	{#if contextMenu}
		<ContextMenu
			x={contextMenu.x}
			y={contextMenu.y}
			onclose={() => (contextMenu = null)}
			onrefresh={refreshDesktop}
			onproperties={() => openApp('display')}
			onerror={(message: string) => showError(message)}
			onsort={(mode: 'name' | 'type') => {
				iconSort = mode;
				contextMenu = null;
			}}
		/>
	{/if}

	<div class="crt-overlay" aria-hidden="true"></div>

	<AchievementToast />

	{#if showBoot}
		<BootScreen onskip={finishBoot} />
	{/if}

	{#if showShutdown}
		<ShutdownScreen
			onrestart={() => window.location.reload()}
			onreturn={() => (showShutdown = false)}
		/>
	{/if}

	{#if screensaver.active}
		<Screensaver onDismiss={dismissScreensaver} />
	{/if}

	{#if runOpen}
		<RunDialog onclose={() => (runOpen = false)} onrun={handleRun} />
	{/if}

	{#if shutdownOpen}
		<ShutdownDialog onclose={() => (shutdownOpen = false)} onshutdown={confirmShutdown} />
	{/if}

	{#if errorDialog}
		<Dialog
			title={errorDialog.title}
			icon="error"
			onclose={() => (errorDialog = null)}
			buttons={errorButtons}
			width={460}
		>
			<PixelIcon name="error" size={32} />
			<p style="margin: 0;">{errorDialog.message}</p>
		</Dialog>
	{/if}

	{#if secretDialog}
		<Dialog
			title="Secret unlocked"
			icon="star"
			onclose={() => (secretDialog = false)}
			buttons={secretButtons}
			width={440}
		>
			<div style="display: flex; gap: 12px; align-items: flex-start;">
				<PixelIcon name="trophy" size={32} />
				<p style="margin: 0;">
					You found the Konami code. The old gods of the arcade salute you. Your trophy has been
					added to My Computer &rarr; Trophies.
				</p>
			</div>
		</Dialog>
	{/if}
</div>
