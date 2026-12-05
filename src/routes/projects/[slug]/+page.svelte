<script lang="ts">
	import ProjectDetailApp from '#lib/components/apps/ProjectDetailApp.svelte';
	import { projectSlug, type Project } from '#lib/data/projects';
	import { site } from '#lib/config/site';

	let { data }: { data: { project: Project } } = $props();

	const project = $derived(data.project);
	const title = $derived(`${project.title} - ${site.title}`);
	const projectUrl = $derived(new URL(`/projects/${projectSlug(project)}`, site.url).href);
	const ogImage = new URL(site.ogImage, site.url).href;
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={project.description} />
	<link rel="canonical" href={projectUrl} />
	<meta property="og:title" content={project.title} />
	<meta property="og:description" content={project.description} />
	<meta property="og:type" content="article" />
	<meta property="og:url" content={projectUrl} />
	<meta property="og:image" content={ogImage} />
	<meta name="twitter:title" content={project.title} />
	<meta name="twitter:description" content={project.description} />
	<meta name="twitter:image" content={ogImage} />
</svelte:head>

<ProjectDetailApp project={data.project} />
