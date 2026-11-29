<script lang="ts">
	import CertificationsApp from '#lib/components/apps/CertificationsApp.svelte';
	import { site } from '#lib/config/site';

	const title = `Certifications - ${site.title}`;
	const description = `Professional certifications and achievements of ${site.name}.`;
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={new URL('/certifications', site.url).href} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={new URL('/certifications', site.url).href} />
	<meta property="og:image" content={new URL(site.ogImage, site.url).href} />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={new URL(site.ogImage, site.url).href} />
</svelte:head>

<CertificationsApp />
