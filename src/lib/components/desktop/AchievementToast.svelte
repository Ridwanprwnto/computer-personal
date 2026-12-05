<script lang="ts">
	import { achievementsStore } from '#lib/stores/achievements.svelte';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	const current = $derived(achievementsStore.toasts[0] ?? null);

	$effect(() => {
		if (!current) return;
		const id = current.id;
		const timer = window.setTimeout(() => {
			if (achievementsStore.toasts[0]?.id === id) achievementsStore.dismissToast();
		}, 4200);
		return () => window.clearTimeout(timer);
	});
</script>

{#if current}
	<div class="achievement-toast" role="status" data-testid="achievement-toast">
		<PixelIcon name={current.icon} size={32} />
		<div>
			<div class="achievement-toast-kicker">Achievement unlocked</div>
			<div class="achievement-toast-title">{current.title}</div>
			<div class="achievement-toast-desc">{current.description}</div>
		</div>
	</div>
{/if}
