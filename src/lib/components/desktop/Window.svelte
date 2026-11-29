<script lang="ts">
	import type { Snippet } from 'svelte';
	import { desktop } from '#lib/stores/desktop.svelte';
	import type { AppId } from '#lib/config/navigation';
	import { playSound } from '#lib/utils/sounds';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	let { id, contentId, children }: { id: AppId; contentId?: string; children: Snippet } = $props();

	const win = $derived(desktop.windows[id]);

	let systemMenu = $state(false);
	let dragging = $state(false);
	let dragOffset = $state({ x: 0, y: 0 });
	let resizing = $state(false);
	let resizeOrigin = $state({ x: 0, y: 0, width: 0, height: 0 });

	function focus() {
		desktop.focusWindow(id);
	}

	function startDrag(event: PointerEvent) {
		if (event.button !== 0 || win.maximized) return;
		if (window.matchMedia('(max-width: 700px)').matches) return;
		if ((event.target as HTMLElement).closest('button')) return;

		focus();
		systemMenu = false;
		dragging = true;
		dragOffset = { x: event.clientX - win.x, y: event.clientY - win.y };
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function drag(event: PointerEvent) {
		if (!dragging) return;
		desktop.moveWindow(id, event.clientX - dragOffset.x, event.clientY - dragOffset.y);
	}

	function endDrag(event: PointerEvent) {
		if (!dragging) return;
		dragging = false;
		try {
			(event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
		} catch {
			// pointer capture may already be released
		}
	}

	function titleDoubleClick(event: MouseEvent) {
		if ((event.target as HTMLElement).closest('button')) return;
		desktop.toggleMaximize(id);
	}

	function startResize(event: PointerEvent) {
		if (win.maximized || event.button !== 0) return;
		if (window.matchMedia('(max-width: 700px)').matches) return;
		event.stopPropagation();
		focus();
		resizing = true;
		resizeOrigin = {
			x: event.clientX,
			y: event.clientY,
			width: win.width,
			height: win.height
		};
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function resize(event: PointerEvent) {
		if (!resizing) return;
		desktop.resizeWindow(
			id,
			resizeOrigin.width + event.clientX - resizeOrigin.x,
			resizeOrigin.height + event.clientY - resizeOrigin.y
		);
	}

	function endResize(event: PointerEvent) {
		if (!resizing) return;
		resizing = false;
		try {
			(event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
		} catch {
			// pointer capture may already be released
		}
	}

	function minimize() {
		playSound('minimize');
		desktop.toggleMinimize(id);
	}

	function maximize() {
		playSound('click');
		desktop.toggleMaximize(id);
	}

	function close() {
		playSound('close');
		desktop.closeWindow(id);
	}

	function restore() {
		if (win.minimized) desktop.toggleMinimize(id);
		else if (win.maximized) desktop.toggleMaximize(id);
		systemMenu = false;
	}
</script>

<div
	class="w95-window"
	class:active={desktop.activeId === id}
	class:maximized={win.maximized}
	class:minimized={win.minimized}
	style="left: {win.x}px; top: {win.y}px; width: {win.width}px; height: {win.height}px; z-index: {win.z};"
	role="dialog"
	aria-modal="false"
	aria-label={win.title}
	tabindex="-1"
	onpointerdown={focus}
>
	<div
		class="window-titlebar"
		role="presentation"
		onpointerdown={startDrag}
		onpointermove={drag}
		onpointerup={endDrag}
		onpointercancel={endDrag}
		ondblclick={titleDoubleClick}
	>
		<button
			class="titlebar-button"
			aria-label="Window menu"
			aria-haspopup="menu"
			aria-expanded={systemMenu}
			onclick={(event) => {
				event.stopPropagation();
				systemMenu = !systemMenu;
			}}
		>
			<PixelIcon name={win.icon} size={12} />
		</button>
		<span class="window-title">{win.title}</span>
		<div class="titlebar-buttons">
			<button class="titlebar-button" aria-label="Minimize" onclick={minimize}>
				<span aria-hidden="true">_</span>
			</button>
			<button class="titlebar-button" aria-label="Maximize" onclick={maximize}>
				<span aria-hidden="true">□</span>
			</button>
			<button class="titlebar-button close" aria-label="Close" onclick={close}>
				<span aria-hidden="true">×</span>
			</button>
		</div>
		{#if systemMenu}
			<div
				class="menu-dropdown"
				style="top: 18px; left: 0; min-width: 140px;"
				role="menu"
				tabindex="-1"
				onpointerdown={(event) => event.stopPropagation()}
			>
				<button class="menu-entry" role="menuitem" onclick={restore}> Restore </button>
				<button class="menu-entry" role="menuitem" onclick={minimize}> Minimize </button>
				<button class="menu-entry" role="menuitem" onclick={maximize}>
					{win.maximized ? 'Restore size' : 'Maximize'}
				</button>
				<div class="menu-separator"></div>
				<button class="menu-entry" role="menuitem" onclick={close}>Close</button>
			</div>
		{/if}
	</div>

	<div class="window-body" id={contentId}>
		{@render children()}
	</div>

	{#if win.resizable && !win.maximized}
		<div
			class="window-resize-handle"
			role="presentation"
			onpointerdown={startResize}
			onpointermove={resize}
			onpointerup={endResize}
			onpointercancel={endResize}
		></div>
	{/if}
</div>
