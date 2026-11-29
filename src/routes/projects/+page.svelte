<script lang="ts">
	import ProjectsApp from '#lib/components/apps/ProjectsApp.svelte';
	import { projects } from '#lib/data/projects';
	import { site } from '#lib/config/site';

	const title = `Projects - ${site.title}`;
	const description = `${projects.length} software, mobile, DevOps, and infrastructure projects by ${site.name}.`;
	const ogImage = new URL(site.ogImage, site.url).href;
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={new URL('/projects', site.url).href} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={new URL('/projects', site.url).href} />
	<meta property="og:image" content={ogImage} />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={ogImage} />
</svelte:head>

<ProjectsApp />
