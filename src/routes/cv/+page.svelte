<script lang="ts">
	import CvApp from '#lib/components/apps/CvApp.svelte';
	import { profile } from '#lib/data/profile';
	import { site } from '#lib/config/site';

	const title = `Curriculum Vitae - ${site.title}`;
	const description = `Resume of ${profile.name}, ${profile.role}.`;
	const url = new URL('/cv', site.url).href;
	const ogImage = new URL(site.ogImage, site.url).href;
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={url} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={url} />
	<meta property="og:image" content={ogImage} />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={ogImage} />
</svelte:head>

<CvApp />
