<script lang="ts">
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';
	import type { IconName } from '#lib/components/ui/icons';

	let {
		label,
		icon,
		selected = false,
		onselect,
		onopen
	}: {
		label: string;
		icon: IconName;
		selected?: boolean;
		onselect?: () => void;
		onopen: () => void;
	} = $props();

	function handleClick(event: MouseEvent) {
		onselect?.();
		const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
		if (event.detail >= 2 || coarse) onopen();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			onopen();
		}
	}
</script>

<button
	class="desktop-icon"
	class:selected
	aria-label={`Open ${label}`}
	onclick={handleClick}
	onkeydown={handleKeydown}
>
	<PixelIcon name={icon} size={32} />
	<span class="icon-label">{label}</span>
</button>
