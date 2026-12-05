<script lang="ts">
	import { startPrograms, type AppId } from '#lib/config/navigation';
	import { settings } from '#lib/stores/settings.svelte';
	import { playSound } from '#lib/utils/sounds';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	type AppWindowId = Exclude<AppId, 'main'>;

	interface PostLink {
		slug: string;
		title: string;
		publishedAt: string;
	}

	let {
		posts = [],
		onclose,
		onnavigate,
		onopenapp,
		onrun,
		onshutdown,
		onfind,
		onreadme,
		onopensettings
	}: {
		posts?: PostLink[];
		onclose: () => void;
		onnavigate: (href: string) => void;
		onopenapp: (id: AppWindowId) => void;
		onrun: () => void;
		onshutdown: () => void;
		onfind: () => void;
		onreadme: () => void;
		onopensettings: () => void;
	} = $props();

	let submenu = $state<string | null>(null);
	let lastPointerType: string | null = null;

	function navigate(href: string) {
		playSound('open');
		onnavigate(href);
		onclose();
	}

	function openApp(id: AppWindowId) {
		playSound('open');
		onopenapp(id);
		onclose();
	}

	function toggleSubmenu(name: string) {
		if (submenu !== name) {
			submenu = name;
			return;
		}

		if (lastPointerType !== 'mouse') submenu = null;
	}

	function hoverSubmenu(name: string, event: PointerEvent) {
		lastPointerType = event.pointerType;
		if (event.pointerType === 'mouse') submenu = name;
	}

	function fitSubmenu(node: HTMLElement) {
		const mobile = window.matchMedia('(max-width: 700px)');
		let frame = 0;

		function apply() {
			if (mobile.matches) {
				node.style.removeProperty('top');
				node.style.removeProperty('--start-submenu-max-height');
				return;
			}

			const wrapper = node.offsetParent as HTMLElement | null;
			if (!wrapper) return;

			const wrapperTop = wrapper.getBoundingClientRect().top;
			const taskbar = document.querySelector('.taskbar');
			const limit = (taskbar ? taskbar.getBoundingClientRect().top : window.innerHeight) - 4;
			const height = node.scrollHeight + 2;
			let top = wrapperTop - 2;

			if (top + height > limit) top = limit - height;
			top = Math.max(4, top);

			node.style.top = `${top - wrapperTop}px`;
			node.style.setProperty('--start-submenu-max-height', `${Math.max(0, limit - top)}px`);
		}

		function schedule() {
			window.cancelAnimationFrame(frame);
			frame = window.requestAnimationFrame(apply);
		}

		apply();

		const observer = new ResizeObserver(schedule);
		observer.observe(node);
		window.addEventListener('resize', schedule);
		mobile.addEventListener('change', schedule);

		return {
			destroy() {
				window.cancelAnimationFrame(frame);
				observer.disconnect();
				window.removeEventListener('resize', schedule);
				mobile.removeEventListener('change', schedule);
			}
		};
	}
</script>

<div class="start-menu" role="menu" aria-label="Start menu">
	<div class="start-banner" aria-hidden="true">Ridwan OS 95</div>
	<div class="start-items">
		<div style="position: relative;">
			<button
				class="start-item"
				class:open={submenu === 'programs'}
				role="menuitem"
				aria-haspopup="menu"
				aria-expanded={submenu === 'programs'}
				aria-controls="start-submenu-programs"
				onclick={() => toggleSubmenu('programs')}
				onpointerenter={(event) => hoverSubmenu('programs', event)}
			>
				<PixelIcon name="folder" size={24} />
				<span>Programs</span>
				<span class="chevron" aria-hidden="true">▶</span>
			</button>
			{#if submenu === 'programs'}
				<div
					id="start-submenu-programs"
					class="start-submenu"
					role="menu"
					aria-label="Programs"
					use:fitSubmenu
				>
					{#each startPrograms as program (program.href)}
						<button class="start-item" role="menuitem" onclick={() => navigate(program.href)}>
							<PixelIcon name={program.icon} size={16} />
							<span>{program.label}</span>
						</button>
					{/each}
					<div class="menu-separator"></div>
					<button class="start-item" role="menuitem" onclick={() => openApp('computer')}>
						<PixelIcon name="computer" size={16} />
						<span>My Computer</span>
					</button>
					<button class="start-item" role="menuitem" onclick={() => openApp('player')}>
						<PixelIcon name="music" size={16} />
						<span>Music Player</span>
					</button>
					<button class="start-item" role="menuitem" onclick={() => openApp('video')}>
						<PixelIcon name="video" size={16} />
						<span>Video Player</span>
					</button>
					<button class="start-item" role="menuitem" onclick={() => openApp('games')}>
						<PixelIcon name="gamepad" size={16} />
						<span>Game Station</span>
					</button>
					<button class="start-item" role="menuitem" onclick={() => openApp('internet')}>
						<PixelIcon name="internet" size={16} />
						<span>Internet Explorer</span>
					</button>
					<button class="start-item" role="menuitem" onclick={() => openApp('terminal')}>
						<PixelIcon name="terminal" size={16} />
						<span>MS-DOS Prompt</span>
					</button>
					<button class="start-item" role="menuitem" onclick={() => openApp('trophies')}>
						<PixelIcon name="trophy" size={16} />
						<span>Trophies</span>
					</button>
					<button class="start-item" role="menuitem" onclick={() => openApp('notepad')}>
						<PixelIcon name="notepad" size={16} />
						<span>Notepad</span>
					</button>
					<button class="start-item" role="menuitem" onclick={() => openApp('paint')}>
						<PixelIcon name="paint" size={16} />
						<span>Paint</span>
					</button>
					<button class="start-item" role="menuitem" onclick={() => openApp('calc')}>
						<PixelIcon name="calc" size={16} />
						<span>Calculator</span>
					</button>
					<button class="start-item" role="menuitem" onclick={() => openApp('recycle')}>
						<PixelIcon name="bin" size={16} />
						<span>Recycle Bin</span>
					</button>
				</div>
			{/if}
		</div>

		<div style="position: relative;">
			<button
				class="start-item"
				class:open={submenu === 'documents'}
				role="menuitem"
				aria-haspopup="menu"
				aria-expanded={submenu === 'documents'}
				aria-controls="start-submenu-documents"
				onclick={() => toggleSubmenu('documents')}
				onpointerenter={(event) => hoverSubmenu('documents', event)}
			>
				<PixelIcon name="document" size={24} />
				<span>Documents</span>
				<span class="chevron" aria-hidden="true">▶</span>
			</button>
			{#if submenu === 'documents'}
				<div
					id="start-submenu-documents"
					class="start-submenu"
					role="menu"
					aria-label="Documents"
					use:fitSubmenu
				>
					{#if posts.length === 0}
						<button class="start-item" role="menuitem" disabled>No documents</button>
					{:else}
						{#each posts as post (post.slug)}
							<button
								class="start-item"
								role="menuitem"
								onclick={() => navigate(`/blog/${post.slug}`)}
							>
								<PixelIcon name="file-text" size={16} />
								<span
									style="max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
								>
									{post.title}
								</span>
							</button>
						{/each}
					{/if}
				</div>
			{/if}
		</div>

		<div style="position: relative;">
			<button
				class="start-item"
				class:open={submenu === 'settings'}
				role="menuitem"
				aria-haspopup="menu"
				aria-expanded={submenu === 'settings'}
				aria-controls="start-submenu-settings"
				onclick={() => toggleSubmenu('settings')}
				onpointerenter={(event) => hoverSubmenu('settings', event)}
			>
				<PixelIcon name="settings" size={24} />
				<span>Settings</span>
				<span class="chevron" aria-hidden="true">▶</span>
			</button>
			{#if submenu === 'settings'}
				<div
					id="start-submenu-settings"
					class="start-submenu"
					role="menu"
					aria-label="Settings"
					use:fitSubmenu
				>
					<button
						class="start-item"
						role="menuitem"
						onclick={() => {
							onopensettings();
							onclose();
						}}
					>
						<PixelIcon name="display" size={16} />
						<span>Display Properties</span>
					</button>
					<button
						class="start-item"
						role="menuitemcheckbox"
						aria-checked={settings.crt}
						onclick={() => {
							settings.toggleCrt();
							playSound('click');
						}}
					>
						<PixelIcon name="display" size={16} />
						<span>{settings.crt ? '✓' : ' '} CRT scanlines</span>
					</button>
					<button
						class="start-item"
						role="menuitemcheckbox"
						aria-checked={settings.sound}
						onclick={() => {
							settings.toggleSound();
							if (settings.sound) playSound('click');
						}}
					>
						<PixelIcon name={settings.sound ? 'speaker' : 'speaker-muted'} size={16} />
						<span>{settings.sound ? '✓' : ' '} Sound effects</span>
					</button>
				</div>
			{/if}
		</div>

		<div style="position: relative;">
			<button
				class="start-item"
				class:open={submenu === 'find'}
				role="menuitem"
				aria-haspopup="menu"
				aria-expanded={submenu === 'find'}
				aria-controls="start-submenu-find"
				onclick={() => toggleSubmenu('find')}
				onpointerenter={(event) => hoverSubmenu('find', event)}
			>
				<PixelIcon name="find" size={24} />
				<span>Find</span>
				<span class="chevron" aria-hidden="true">▶</span>
			</button>
			{#if submenu === 'find'}
				<div
					id="start-submenu-find"
					class="start-submenu"
					role="menu"
					aria-label="Find"
					use:fitSubmenu
				>
					<button
						class="start-item"
						role="menuitem"
						onclick={() => {
							onfind();
							onclose();
						}}
					>
						<PixelIcon name="find" size={16} />
						<span>Files or Folders...</span>
					</button>
				</div>
			{/if}
		</div>

		<button
			class="start-item"
			role="menuitem"
			onclick={() => {
				onreadme();
				onclose();
			}}
		>
			<PixelIcon name="readme" size={24} />
			<span>Help</span>
		</button>

		<div class="menu-separator"></div>

		<button
			class="start-item"
			role="menuitem"
			onclick={() => {
				onrun();
				onclose();
			}}
		>
			<PixelIcon name="run" size={24} />
			<span>Run...</span>
		</button>

		<button
			class="start-item"
			role="menuitem"
			onclick={() => {
				onshutdown();
				onclose();
			}}
		>
			<PixelIcon name="shutdown" size={24} />
			<span>Shut Down...</span>
		</button>
	</div>
</div>
