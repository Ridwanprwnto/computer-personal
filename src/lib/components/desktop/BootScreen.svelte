<script lang="ts">
	import { onMount } from 'svelte';
	import { site } from '#lib/config/site';

	let { onskip }: { onskip: () => void } = $props();
	let screen: HTMLDivElement;

	onMount(() => {
		screen?.focus();
	});
</script>

<div
	class="boot-screen"
	role="dialog"
	aria-modal="true"
	aria-label="Starting {site.os}"
	tabindex="-1"
	bind:this={screen}
	onclick={onskip}
	onkeydown={(event) => {
		if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') onskip();
	}}
>
	<img class="boot-logo" src="/boot-logo.svg" alt="" width="104" height="104" />
	<div>
		<div class="boot-title">{site.os}</div>
		<div class="boot-subtitle">Starting {site.os}...</div>
	</div>
	<div class="boot-progress" role="progressbar" aria-label="Starting system">
		<div class="boot-progress-fill"></div>
	</div>
	<button class="boot-skip" onclick={onskip}>Click anywhere to skip</button>
</div>
