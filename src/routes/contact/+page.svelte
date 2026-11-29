<script lang="ts">
	import ContactApp from '#lib/components/apps/ContactApp.svelte';
	import { site } from '#lib/config/site';

	const title = `Contact - ${site.title}`;
	const description = `Get in touch with ${site.name} by email, LinkedIn, GitHub, Instagram, or WhatsApp.`;
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={new URL('/contact', site.url).href} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={new URL('/contact', site.url).href} />
	<meta property="og:image" content={new URL(site.ogImage, site.url).href} />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={new URL(site.ogImage, site.url).href} />
</svelte:head>

<ContactApp />
