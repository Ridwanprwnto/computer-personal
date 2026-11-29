<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';
	import { site } from '#lib/config/site';

	const heading = $derived(page.status === 404 ? 'File not found' : 'General protection fault');
	const message = $derived(
		page.status === 404
			? (page.error?.message ??
					'The requested page could not be found. It may have been moved, renamed, or deleted.')
			: 'The desktop encountered an unexpected error. Retry the request or return to the desktop.'
	);
</script>

<svelte:head>
	<title>{page.status} - {site.os}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div
	style="display: flex; height: 100%; min-height: 280px; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 24px; text-align: center;"
>
	<PixelIcon name="error" size={48} />
	<h1 style="margin: 0; font-size: 18px; font-weight: 700;">{heading}</h1>
	<p style="margin: 0; max-width: 400px; color: #303030;">{message}</p>
	<p style="margin: 0; font-family: var(--w95-mono); font-size: 11px; color: #606060;">
		Error {page.status}
	</p>
	<div style="display: flex; flex-wrap: wrap; gap: 6px; justify-content: center;">
		<button class="w95-button" onclick={() => window.location.reload()}>
			<PixelIcon name="arrow-right" size={16} />
			Retry
		</button>
		<a class="w95-button" href={resolve('/')} style="text-decoration: none;">
			<PixelIcon name="home" size={16} />
			Back to Desktop
		</a>
	</div>
</div>
