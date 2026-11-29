<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onMount } from 'svelte';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';
	import type { IconName } from '#lib/components/ui/icons';

	let {
		title,
		icon = 'info',
		children,
		buttons,
		onclose,
		width = 440
	}: {
		title: string;
		icon?: IconName;
		children: Snippet;
		buttons?: Snippet;
		onclose: () => void;
		width?: number;
	} = $props();

	let dialogEl: HTMLDivElement;

	onMount(() => {
		const previous = document.activeElement as HTMLElement | null;
		dialogEl?.focus();

		function handleKeydown(event: KeyboardEvent) {
			if (event.key === 'Escape') {
				event.preventDefault();
				onclose();
				return;
			}

			if (event.key !== 'Tab') return;

			const focusable = Array.from(
				dialogEl.querySelectorAll<HTMLElement>(
					'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]'
				)
			);
			if (focusable.length === 0) return;

			const first = focusable[0];
			const last = focusable[focusable.length - 1];

			if (event.shiftKey && document.activeElement === first) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && document.activeElement === last) {
				event.preventDefault();
				first.focus();
			}
		}

		window.addEventListener('keydown', handleKeydown);
		return () => {
			window.removeEventListener('keydown', handleKeydown);
			previous?.focus();
		};
	});
</script>

<div
	class="dialog-overlay"
	role="presentation"
	onclick={onclose}
	onkeydown={(event) => event.key === 'Escape' && onclose()}
>
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<div
		class="dialog"
		style="width: min({width}px, calc(100vw - 24px));"
		role="dialog"
		aria-modal="true"
		aria-label={title}
		tabindex="-1"
		bind:this={dialogEl}
		onclick={(event) => event.stopPropagation()}
	>
		<div class="dialog-titlebar">
			<PixelIcon name={icon} size={14} />
			<span class="window-title">{title}</span>
			<button class="titlebar-button close" aria-label="Close" onclick={onclose}>
				<span aria-hidden="true">×</span>
			</button>
		</div>
		<div class="dialog-body">
			{@render children()}
		</div>
		{#if buttons}
			<div class="dialog-buttons">
				{@render buttons()}
			</div>
		{/if}
	</div>
</div>
