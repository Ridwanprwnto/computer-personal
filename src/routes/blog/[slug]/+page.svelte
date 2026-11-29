<script lang="ts">
	import BlogPostApp from '#lib/components/apps/BlogPostApp.svelte';
	import { jsonLdScript } from '#lib/utils/jsonld';
	import type { BlogPost } from '#lib/data/posts';
	import { site } from '#lib/config/site';

	let { data }: { data: { post: BlogPost } } = $props();

	const post = $derived(data.post);
	const title = $derived(`${post.title} - ${site.title}`);
	const ogImage = $derived(new URL(post.image ?? site.ogImage, site.url).href);
	const postUrl = $derived(new URL(`/blog/${post.slug}`, site.url).href);
	const schema = $derived(
		JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'BlogPosting',
			headline: post.title,
			description: post.summary,
			datePublished: post.publishedAt,
			dateModified: post.publishedAt,
			url: postUrl,
			mainEntityOfPage: postUrl,
			image: post.image ? new URL(post.image, site.url).href : ogImage,
			keywords: post.tags.join(', '),
			author: {
				'@type': 'Person',
				name: site.name,
				url: site.url
			},
			publisher: {
				'@type': 'Organization',
				name: site.title,
				logo: {
					'@type': 'ImageObject',
					url: new URL('/logo.png', site.url).href
				}
			}
		}).replace(/</g, '\\u003c')
	);
	const jsonLd = $derived(jsonLdScript(schema));
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={post.summary} />
	<link rel="canonical" href={postUrl} />
	<meta property="og:title" content={post.title} />
	<meta property="og:description" content={post.summary} />
	<meta property="og:type" content="article" />
	<meta property="og:url" content={postUrl} />
	<meta property="og:image" content={ogImage} />
	<meta property="article:published_time" content={post.publishedAt} />
	{#each post.tags as tag (tag)}
		<meta property="article:tag" content={tag} />
	{/each}
	<meta name="twitter:title" content={post.title} />
	<meta name="twitter:description" content={post.summary} />
	<meta name="twitter:image" content={ogImage} />
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html jsonLd}
</svelte:head>

<BlogPostApp post={data.post} />
