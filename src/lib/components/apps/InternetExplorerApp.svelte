<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { browserStore } from '#lib/stores/browser.svelte';
	import { desktop } from '#lib/stores/desktop.svelte';
	import { settings } from '#lib/stores/settings.svelte';
	import { playSound } from '#lib/utils/sounds';
	import {
		HOME_ADDRESS,
		SEARCH_ADDRESS,
		isFavorite,
		normalizeAddress,
		resolvePage,
		type NormalizedAddress
	} from '#lib/data/web';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';
	import Dialog from '#lib/components/desktop/Dialog.svelte';
	import IEPage from './IEPage.svelte';

	type MenuName = 'file' | 'edit' | 'view' | 'go' | 'favorites' | 'help';

	interface Stop {
		address: string;
		query: string;
		label: string;
	}

	const HOME_STOP: Stop = { address: HOME_ADDRESS, query: '', label: HOME_ADDRESS };

	let rootEl: HTMLDivElement | undefined = $state();
	let addressField: HTMLInputElement | undefined = $state();

	let entries = $state<Stop[]>([HOME_STOP]);
	let cursor = $state(0);
	let addressInput = $state(HOME_STOP.label);
	let currentAddress = $state(HOME_STOP.address);
	let searchQuery = $state('');
	let loading = $state(false);
	let progress = $state(0);
	let status = $state('Done');
	let statusBarVisible = $state(true);
	let menu = $state<MenuName | null>(null);
	let panel = $state<'favorites' | 'history' | null>(null);
	let externalPrompt = $state<string | null>(null);
	let aboutOpen = $state(false);

	let loadTimer: number | null = null;
	let tickTimer: number | null = null;

	const page = $derived(resolvePage(currentAddress));
	const canBack = $derived(cursor > 0);
	const canForward = $derived(cursor < entries.length - 1);
	const favorite = $derived(isFavorite(browserStore.favorites, currentAddress));

	$effect(() => {
		desktop.setWindowMeta('internet', {
			title: `${page.title} - Internet Explorer`,
			icon: 'internet'
		});
	});

	onMount(() => {
		browserStore.load();
		const pending = browserStore.consumePendingUrl();
		const last = browserStore.history[0];

		if (pending) {
			goTo(pending);
		} else if (last) {
			goTo(last.address);
		} else {
			openStop(HOME_STOP, false, true);
		}
	});

	onDestroy(clearLoadTimers);

	function displayFor(address: string, query: string): string {
		return address === SEARCH_ADDRESS && query
			? `${address}?q=${encodeURIComponent(query)}`
			: address;
	}

	function stopFrom(normalized: NormalizedAddress): Stop | null {
		if (normalized.kind === 'external') return null;
		if (normalized.kind === 'search') {
			return {
				address: SEARCH_ADDRESS,
				query: normalized.query,
				label: displayFor(SEARCH_ADDRESS, normalized.query)
			};
		}
		return { address: normalized.address, query: '', label: normalized.address };
	}

	function openStop(stop: Stop, push: boolean, silent = false) {
		const unchanged = stop.address === currentAddress && stop.query === searchQuery;

		currentAddress = stop.address;
		searchQuery = stop.query;
		addressInput = stop.label;

		if (push && !unchanged) {
			entries = [...entries.slice(0, cursor + 1), stop];
			cursor = entries.length - 1;
			browserStore.recordVisit({ address: stop.address, title: resolvePage(stop.address).title });
		}

		beginLoad(stop.label, stop.address, silent);
	}

	function goTo(raw: string, options: { push?: boolean } = {}) {
		const normalized = normalizeAddress(raw);

		if (normalized.kind === 'external') {
			addressInput = displayFor(currentAddress, searchQuery);
			externalPrompt = normalized.url;
			playSound('click');
			return;
		}

		const stop = stopFrom(normalized);
		if (!stop) return;
		openStop(stop, options.push ?? true);
	}

	function beginLoad(label: string, address: string, silent: boolean) {
		clearLoadTimers();
		const failed = resolvePage(address).kind === 'error';

		if (settings.reduceMotion) {
			loading = false;
			progress = 0;
			status = failed ? 'The page cannot be displayed' : 'Done';
			return;
		}

		loading = true;
		progress = 12;
		status = `Opening ${label}...`;
		if (!silent) playSound('open');

		tickTimer = window.setInterval(() => {
			progress = Math.min(88, progress + 14);
		}, 70);

		loadTimer = window.setTimeout(() => {
			clearLoadTimers();
			loading = false;
			progress = 0;
			status = failed ? 'The page cannot be displayed' : 'Done';
		}, 450);
	}

	function clearLoadTimers() {
		if (loadTimer !== null) {
			window.clearTimeout(loadTimer);
			loadTimer = null;
		}
		if (tickTimer !== null) {
			window.clearInterval(tickTimer);
			tickTimer = null;
		}
	}

	function jumpTo(index: number) {
		const stop = entries[index];
		if (!stop) return;
		cursor = index;
		openStop(stop, false);
	}

	function back() {
		if (canBack) jumpTo(cursor - 1);
	}

	function forward() {
		if (canForward) jumpTo(cursor + 1);
	}

	function refresh() {
		const stop = entries[cursor];
		if (stop) openStop(stop, false);
	}

	function home() {
		goTo(HOME_ADDRESS);
	}

	function stopLoading() {
		clearLoadTimers();
		loading = false;
		progress = 0;
		status = 'Stopped';
		playSound('click');
	}

	function runSearch(query: string) {
		const trimmed = query.trim();
		goTo(trimmed ? `${SEARCH_ADDRESS}?q=${encodeURIComponent(trimmed)}` : SEARCH_ADDRESS);
	}

	function handleLink(href: string) {
		goTo(href);
	}

	function signGuestbook(name: string, message: string): boolean {
		return browserStore.signGuestbook(name, message);
	}

	function toggleCurrentFavorite() {
		browserStore.addFavorite({ address: currentAddress, title: page.title });
		playSound('click');
	}

	function openMenu(name: MenuName) {
		menu = menu === name ? null : name;
		panel = null;
		playSound('click');
	}

	function closeOverlays() {
		menu = null;
		panel = null;
	}

	function togglePanel(name: 'favorites' | 'history') {
		panel = panel === name ? null : name;
		menu = null;
		playSound('click');
	}

	function focusAddress() {
		addressField?.focus();
		addressField?.select();
	}

	function handleAddressSubmit(event: SubmitEvent) {
		event.preventDefault();
		goTo(addressInput);
	}

	function confirmExternal() {
		const url = externalPrompt;
		externalPrompt = null;
		if (!url) return;
		if (url.startsWith('mailto:')) {
			window.location.href = url;
			return;
		}
		window.open(url, '_blank', 'noopener,noreferrer');
	}

	function cancelExternal() {
		externalPrompt = null;
		addressInput = displayFor(currentAddress, searchQuery);
	}

	function handleWindowPointer(event: PointerEvent) {
		const target = event.target as HTMLElement | null;
		if (!target || !rootEl) return;

		if (!rootEl.contains(target)) {
			closeOverlays();
			return;
		}
		if (!target.closest('.ie-menubar') && !target.closest('.menu-dropdown')) menu = null;
		if (!target.closest('.ie-toolbar') && !target.closest('.ie-panel')) panel = null;
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		const active = document.activeElement;
		if (!rootEl || !active || !rootEl.contains(active)) return;

		if (event.key === 'Escape') {
			if (externalPrompt || aboutOpen) return;
			if (menu || panel) {
				closeOverlays();
				event.preventDefault();
			}
			return;
		}
		if (event.altKey && event.key === 'ArrowLeft') {
			event.preventDefault();
			back();
		}
		if (event.altKey && event.key === 'ArrowRight') {
			event.preventDefault();
			forward();
		}
	}
</script>

{#snippet externalButtons()}
	<button class="w95-button" onclick={confirmExternal}>Yes</button>
	<button class="w95-button" onclick={cancelExternal}>No</button>
{/snippet}

{#snippet aboutButtons()}
	<button class="w95-button" onclick={() => (aboutOpen = false)}>OK</button>
{/snippet}

<svelte:window onpointerdown={handleWindowPointer} onkeydown={handleWindowKeydown} />

<div class="ie" bind:this={rootEl}>
	<div class="w95-menubar ie-menubar" role="menubar" aria-label="Internet Explorer menu">
		<div class="ie-menu">
			<button
				class="w95-menubar-item"
				class:open={menu === 'file'}
				aria-haspopup="menu"
				aria-expanded={menu === 'file'}
				onclick={() => openMenu('file')}
			>
				File
			</button>
			{#if menu === 'file'}
				<div class="menu-dropdown" role="menu" aria-label="File">
					<button
						class="menu-entry"
						role="menuitem"
						onclick={() => {
							focusAddress();
							closeOverlays();
						}}
					>
						<span>Open...</span>
					</button>
					<div class="menu-separator"></div>
					<button
						class="menu-entry"
						role="menuitem"
						onclick={() => {
							closeOverlays();
							desktop.closeWindow('internet');
						}}
					>
						<span>Close</span>
					</button>
				</div>
			{/if}
		</div>

		<div class="ie-menu">
			<button
				class="w95-menubar-item"
				class:open={menu === 'edit'}
				aria-haspopup="menu"
				aria-expanded={menu === 'edit'}
				onclick={() => openMenu('edit')}
			>
				Edit
			</button>
			{#if menu === 'edit'}
				<div class="menu-dropdown" role="menu" aria-label="Edit">
					<button class="menu-entry" role="menuitem" disabled>Cut</button>
					<button class="menu-entry" role="menuitem" disabled>Copy</button>
					<button class="menu-entry" role="menuitem" disabled>Paste</button>
					<div class="menu-separator"></div>
					<button class="menu-entry" role="menuitem" disabled>Select All</button>
				</div>
			{/if}
		</div>

		<div class="ie-menu">
			<button
				class="w95-menubar-item"
				class:open={menu === 'view'}
				aria-haspopup="menu"
				aria-expanded={menu === 'view'}
				onclick={() => openMenu('view')}
			>
				View
			</button>
			{#if menu === 'view'}
				<div class="menu-dropdown" role="menu" aria-label="View">
					<button
						class="menu-entry"
						role="menuitemcheckbox"
						aria-checked={statusBarVisible}
						onclick={() => {
							statusBarVisible = !statusBarVisible;
							playSound('click');
						}}
					>
						<span>{statusBarVisible ? '✓' : ' '} Status Bar</span>
					</button>
					<div class="menu-separator"></div>
					<button class="menu-entry" role="menuitem" disabled>Source</button>
				</div>
			{/if}
		</div>

		<div class="ie-menu">
			<button
				class="w95-menubar-item"
				class:open={menu === 'go'}
				aria-haspopup="menu"
				aria-expanded={menu === 'go'}
				onclick={() => openMenu('go')}
			>
				Go
			</button>
			{#if menu === 'go'}
				<div class="menu-dropdown" role="menu" aria-label="Go">
					<button
						class="menu-entry"
						role="menuitem"
						disabled={!canBack}
						onclick={() => {
							back();
							closeOverlays();
						}}
					>
						<PixelIcon name="arrow-left" size={16} />
						<span>Back</span>
						<span class="ie-menu-hint">Alt+←</span>
					</button>
					<button
						class="menu-entry"
						role="menuitem"
						disabled={!canForward}
						onclick={() => {
							forward();
							closeOverlays();
						}}
					>
						<PixelIcon name="arrow-right" size={16} />
						<span>Forward</span>
						<span class="ie-menu-hint">Alt+→</span>
					</button>
					<div class="menu-separator"></div>
					<button
						class="menu-entry"
						role="menuitem"
						onclick={() => {
							home();
							closeOverlays();
						}}
					>
						<PixelIcon name="home" size={16} />
						<span>Home Page</span>
					</button>
					<button
						class="menu-entry"
						role="menuitem"
						onclick={() => {
							goTo(SEARCH_ADDRESS);
							closeOverlays();
						}}
					>
						<PixelIcon name="find" size={16} />
						<span>Search the Web</span>
					</button>
				</div>
			{/if}
		</div>

		<div class="ie-menu">
			<button
				class="w95-menubar-item"
				class:open={menu === 'favorites'}
				aria-haspopup="menu"
				aria-expanded={menu === 'favorites'}
				onclick={() => openMenu('favorites')}
			>
				Favorites
			</button>
			{#if menu === 'favorites'}
				<div class="menu-dropdown" role="menu" aria-label="Favorites">
					<button
						class="menu-entry"
						role="menuitem"
						onclick={() => {
							toggleCurrentFavorite();
							closeOverlays();
						}}
					>
						<PixelIcon name="star" size={16} />
						<span>{favorite ? 'Remove Favorite' : 'Add to Favorites'}</span>
					</button>
					<div class="menu-separator"></div>
					{#each browserStore.favorites as item (item.address)}
						<button
							class="menu-entry"
							role="menuitem"
							onclick={() => {
								goTo(item.address);
								closeOverlays();
							}}
						>
							<PixelIcon name="internet" size={16} />
							<span>{item.title}</span>
						</button>
					{:else}
						<button class="menu-entry" role="menuitem" disabled>(Empty)</button>
					{/each}
				</div>
			{/if}
		</div>

		<div class="ie-menu">
			<button
				class="w95-menubar-item"
				class:open={menu === 'help'}
				aria-haspopup="menu"
				aria-expanded={menu === 'help'}
				onclick={() => openMenu('help')}
			>
				Help
			</button>
			{#if menu === 'help'}
				<div class="menu-dropdown" role="menu" aria-label="Help">
					<button
						class="menu-entry"
						role="menuitem"
						onclick={() => {
							aboutOpen = true;
							closeOverlays();
						}}
					>
						<PixelIcon name="info" size={16} />
						<span>About Internet Explorer</span>
					</button>
				</div>
			{/if}
		</div>
	</div>

	<div class="ie-toolbar" role="toolbar" aria-label="Browser toolbar">
		<button
			class="w95-button flat ie-nav"
			aria-label="Back"
			title="Back (Alt+Left)"
			disabled={!canBack}
			onclick={back}
		>
			<PixelIcon name="arrow-left" size={16} />
			<span class="ie-nav-label">Back</span>
		</button>
		<button
			class="w95-button flat ie-nav"
			aria-label="Forward"
			title="Forward (Alt+Right)"
			disabled={!canForward}
			onclick={forward}
		>
			<PixelIcon name="arrow-right" size={16} />
			<span class="ie-nav-label">Forward</span>
		</button>
		<button
			class="w95-button flat ie-nav"
			aria-label="Stop"
			title="Stop"
			disabled={!loading}
			onclick={stopLoading}
		>
			<PixelIcon name="stop" size={16} />
		</button>
		<button class="w95-button flat ie-nav" aria-label="Refresh" title="Refresh" onclick={refresh}>
			<PixelIcon name="refresh" size={16} />
		</button>
		<button class="w95-button flat ie-nav" aria-label="Home" title="Home" onclick={home}>
			<PixelIcon name="home" size={16} />
		</button>
		<div class="ie-toolbar-sep" aria-hidden="true"></div>
		<button
			class="w95-button flat ie-nav"
			aria-label="Search"
			title="Search"
			onclick={() => goTo(SEARCH_ADDRESS)}
		>
			<PixelIcon name="find" size={16} />
			<span class="ie-nav-label">Search</span>
		</button>
		<button
			class="w95-button flat ie-nav"
			aria-label="Favorites"
			title="Favorites"
			aria-expanded={panel === 'favorites'}
			onclick={() => togglePanel('favorites')}
		>
			<PixelIcon name="star" size={16} />
			<span class="ie-nav-label">Favorites</span>
		</button>
		<button
			class="w95-button flat ie-nav"
			aria-label="History"
			title="History"
			aria-expanded={panel === 'history'}
			onclick={() => togglePanel('history')}
		>
			<PixelIcon name="history" size={16} />
			<span class="ie-nav-label">History</span>
		</button>

		{#if panel === 'favorites'}
			<div class="ie-panel" role="menu" aria-label="Favorites">
				{#each browserStore.favorites as item (item.address)}
					<div class="ie-panel-row">
						<button
							class="menu-entry"
							role="menuitem"
							onclick={() => {
								goTo(item.address);
								panel = null;
							}}
						>
							<PixelIcon name="internet" size={16} />
							<span>{item.title}</span>
						</button>
						<button
							class="w95-button flat ie-panel-remove"
							aria-label={`Remove ${item.title} from Favorites`}
							onclick={() => browserStore.addFavorite(item)}
						>
							×
						</button>
					</div>
				{:else}
					<div class="ie-panel-empty">No favorites yet.</div>
				{/each}
			</div>
		{:else if panel === 'history'}
			<div class="ie-panel" role="menu" aria-label="History">
				{#each browserStore.history as item (item.address + item.visitedAt)}
					<button
						class="menu-entry"
						role="menuitem"
						onclick={() => {
							goTo(item.address);
							panel = null;
						}}
					>
						<PixelIcon name="history" size={16} />
						<span>{item.title}</span>
					</button>
				{:else}
					<div class="ie-panel-empty">No history yet.</div>
				{/each}
			</div>
		{/if}
	</div>

	<form class="address-bar ie-address" onsubmit={handleAddressSubmit}>
		<label for="ie-address">Address:</label>
		<input
			id="ie-address"
			class="w95-input"
			bind:this={addressField}
			bind:value={addressInput}
			autocomplete="off"
			spellcheck={false}
		/>
		<button class="w95-button" type="submit">Go</button>
	</form>

	{#if loading}
		<div
			class="ie-progress"
			role="progressbar"
			aria-label="Page load progress"
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={progress}
		>
			<div class="ie-progress-fill" style="width: {progress}%"></div>
		</div>
	{/if}

	<div class="ie-content panel-white">
		<IEPage
			{page}
			onlink={handleLink}
			{searchQuery}
			onsearch={runSearch}
			guestbook={browserStore.guestbook}
			onguestbook={signGuestbook}
		/>
	</div>

	{#if statusBarVisible}
		<div class="statusbar ie-status">
			<div class="statusbar-cell" role="status" aria-live="polite">{status}</div>
			<div class="statusbar-cell narrow">
				<PixelIcon name="internet" size={12} class={loading ? 'ie-globe spinning' : 'ie-globe'} />
				<span>Internet zone</span>
			</div>
		</div>
	{/if}
</div>

{#if externalPrompt}
	<Dialog
		title="Security Alert"
		icon="warning"
		onclose={cancelExternal}
		buttons={externalButtons}
		width={440}
	>
		<PixelIcon name="warning" size={32} />
		<p style="margin: 0 0 8px;">
			You are about to leave the simulated web. Windows cannot display this page inside Ridwan OS.
		</p>
		<p style="margin: 0; word-break: break-all;">{externalPrompt}</p>
		<p style="margin: 8px 0 0;">Open this address in a new window?</p>
	</Dialog>
{/if}

{#if aboutOpen}
	<Dialog
		title="About Internet Explorer"
		icon="info"
		onclose={() => (aboutOpen = false)}
		buttons={aboutButtons}
		width={420}
	>
		<PixelIcon name="internet" size={32} />
		<p style="margin: 0 0 8px;">Microsoft Internet Explorer 4.0 — Ridwan OS 95 edition.</p>
		<p style="margin: 0;">
			Every page here is simulated and stored on this computer. No packets were harmed while
			browsing.
		</p>
	</Dialog>
{/if}
