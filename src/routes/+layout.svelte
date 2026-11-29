<script lang="ts">
	import './layout.css';
	import { asset } from '$app/paths';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import Desktop from '#lib/components/desktop/Desktop.svelte';
	import { getAllPosts } from '#lib/data/posts';
	import { site } from '#lib/config/site';

	let { children }: { children: Snippet } = $props();

	const posts = getAllPosts();
	const postLang = $derived((page.data.post as { lang?: string } | undefined)?.lang);
	const locale = $derived(postLang === 'id' ? 'id_ID' : site.locale);
</script>

<svelte:head>
	<meta name="author" content={site.name} />
	<meta name="theme-color" content="#008080" />
	<meta property="og:site_name" content={site.os} />
	<meta property="og:locale" content={locale} />
	<meta name="twitter:card" content="summary_large_image" />
	<link rel="apple-touch-icon" href={asset('logo.png')} />
</svelte:head>

<a class="skip-link" href="#main-content">Skip to main content</a>

<div id="main-content" tabindex="-1" style="display: contents;">
	<Desktop {posts}>{@render children()}</Desktop>
</div>
