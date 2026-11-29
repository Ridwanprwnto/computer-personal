<script lang="ts">
	import AboutApp from '#lib/components/apps/AboutApp.svelte';
	import { jsonLdScript } from '#lib/utils/jsonld';
	import { profile } from '#lib/data/profile';
	import { site, socialLinks } from '#lib/config/site';

	const title = `About - ${site.title}`;
	const description = site.description;
	const ogImage = new URL(site.ogImage, site.url).href;
	const personSchema = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'Person',
		name: site.name,
		url: site.url,
		image: ogImage,
		jobTitle: profile.role,
		description: site.description,
		sameAs: [socialLinks.github, socialLinks.linkedin, socialLinks.instagram, socialLinks.whatsapp]
	}).replace(/</g, '\\u003c');
	const jsonLd = jsonLdScript(personSchema);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={site.url} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:type" content="profile" />
	<meta property="og:url" content={site.url} />
	<meta property="og:image" content={ogImage} />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={ogImage} />
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html jsonLd}
</svelte:head>

<AboutApp />
