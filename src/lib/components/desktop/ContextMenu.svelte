<script lang="ts">
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	let {
		x,
		y,
		onclose,
		onrefresh,
		onproperties,
		onerror,
		onsort
	}: {
		x: number;
		y: number;
		onclose: () => void;
		onrefresh: () => void;
		onproperties: () => void;
		onerror: (message: string) => void;
		onsort: (mode: 'name' | 'type') => void;
	} = $props();

	let submenu = $state<string | null>(null);
	let lastPointerType: string | null = null;

	const left = $derived(
		Math.max(4, Math.min(x, (typeof window !== 'undefined' ? window.innerWidth : 1024) - 210))
	);
	const top = $derived(
		Math.max(4, Math.min(y, (typeof window !== 'undefined' ? window.innerHeight : 768) - 250))
	);

	function run(action: () => void) {
		action();
		onclose();
	}

	function hoverSubmenu(name: string, event: PointerEvent) {
		lastPointerType = event.pointerType;
		if (event.pointerType === 'mouse') submenu = name;
	}

	function toggleSubmenu(name: string) {
		if (submenu !== name) {
			submenu = name;
			return;
		}

		if (lastPointerType !== 'mouse') submenu = null;
	}
</script>

<div
	class="context-menu"
	style="left: {left}px; top: {top}px;"
	role="menu"
	aria-label="Desktop menu"
>
	<div style="position: relative;">
		<button
			class="menu-entry"
			role="menuitem"
			aria-haspopup="menu"
			onpointerenter={(event) => hoverSubmenu('arrange', event)}
			onclick={() => toggleSubmenu('arrange')}
		>
			<PixelIcon name="folder" size={16} />
			<span>Arrange Icons</span>
			<span style="margin-left: auto;" aria-hidden="true">▶</span>
		</button>
		{#if submenu === 'arrange'}
			<div class="context-submenu" role="menu">
				<button class="menu-entry" role="menuitem" onclick={() => run(() => onsort('name'))}>
					by Name
				</button>
				<button class="menu-entry" role="menuitem" onclick={() => run(() => onsort('type'))}>
					by Type
				</button>
				<div class="menu-separator"></div>
				<button class="menu-entry" role="menuitem" onclick={() => run(() => onsort('name'))}>
					Auto Arrange
				</button>
			</div>
		{/if}
	</div>

	<button class="menu-entry" role="menuitem" onclick={() => run(onrefresh)}>
		<PixelIcon name="check" size={16} />
		<span>Line up Icons</span>
	</button>

	<button class="menu-entry" role="menuitem" onclick={() => run(onrefresh)}>
		<PixelIcon name="run" size={16} />
		<span>Refresh</span>
	</button>

	<div class="menu-separator"></div>

	<div style="position: relative;">
		<button
			class="menu-entry"
			role="menuitem"
			aria-haspopup="menu"
			onpointerenter={(event) => hoverSubmenu('new', event)}
			onclick={() => toggleSubmenu('new')}
		>
			<PixelIcon name="document" size={16} />
			<span>New</span>
			<span style="margin-left: auto;" aria-hidden="true">▶</span>
		</button>
		{#if submenu === 'new'}
			<div class="context-submenu" role="menu">
				<button
					class="menu-entry"
					role="menuitem"
					onclick={() =>
						run(() =>
							onerror(
								'This operation has been cancelled due to restrictions in effect on this computer. Please contact your system administrator.'
							)
						)}
				>
					<PixelIcon name="folder" size={16} />
					<span>Folder</span>
				</button>
				<button
					class="menu-entry"
					role="menuitem"
					onclick={() =>
						run(() =>
							onerror(
								'This operation has been cancelled due to restrictions in effect on this computer. Please contact your system administrator.'
							)
						)}
				>
					<PixelIcon name="run" size={16} />
					<span>Shortcut</span>
				</button>
				<button
					class="menu-entry"
					role="menuitem"
					onclick={() =>
						run(() =>
							onerror(
								'This operation has been cancelled due to restrictions in effect on this computer. Please contact your system administrator.'
							)
						)}
				>
					<PixelIcon name="file-text" size={16} />
					<span>Text Document</span>
				</button>
			</div>
		{/if}
	</div>

	<div class="menu-separator"></div>

	<button class="menu-entry" role="menuitem" onclick={() => run(onproperties)}>
		<PixelIcon name="display" size={16} />
		<span>Properties</span>
	</button>
</div>
