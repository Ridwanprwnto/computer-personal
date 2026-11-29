<script lang="ts">
	import BlogListApp from '#lib/components/apps/BlogListApp.svelte';
	import { getAllPosts } from '#lib/data/posts';
	import { site } from '#lib/config/site';

	const posts = getAllPosts();
	const title = `Blog - ${site.title}`;
	const description = `Notes on software development, infrastructure, and DevOps by ${site.name}.`;
	const ogImage = new URL(site.ogImage, site.url).href;
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={new URL('/blog', site.url).href} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={new URL('/blog', site.url).href} />
	<meta property="og:image" content={ogImage} />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={ogImage} />
</svelte:head>

<BlogListApp {posts} />
