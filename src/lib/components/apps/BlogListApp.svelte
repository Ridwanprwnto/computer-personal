<script lang="ts">
	import { resolve } from '$app/paths';
	import type { BlogPost } from '#lib/data/posts';
	import { formatDate, readingTimeLabel } from '#lib/data/posts';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	let { posts = [] }: { posts?: BlogPost[] } = $props();

	let activeTag = $state('All');

	const tags = $derived(
		Array.from(new Set(posts.flatMap((post) => post.tags))).sort((a, b) => a.localeCompare(b))
	);

	const filtered = $derived(
		activeTag === 'All' ? posts : posts.filter((post) => post.tags.includes(activeTag))
	);
</script>

<div class="explorer">
	<div class="address-bar">
		<span style="font-size: 11px;">Address:</span>
		<div
			class="panel-white"
			style="display: flex; flex: 1; align-items: center; gap: 5px; padding: 2px 4px;"
		>
			<PixelIcon name="blog" size={16} />
			<span style="font-size: 11px;">C:\Blog</span>
		</div>
	</div>

	<div class="explorer-main">
		<aside class="explorer-sidebar" aria-label="Blog tags">
			<div style="font-weight: 700; margin: 2px 0 6px;">Folders</div>
			<button
				class="menu-entry"
				class:open={activeTag === 'All'}
				style="padding: 4px 6px;"
				aria-pressed={activeTag === 'All'}
				onclick={() => (activeTag = 'All')}
			>
				<PixelIcon name="folder-open" size={16} />
				<span style="flex: 1;">All Posts</span>
				<span style="color: var(--w95-shadow);">{posts.length}</span>
			</button>
			{#each tags as tag (tag)}
				<button
					class="menu-entry"
					class:open={activeTag === tag}
					style="padding: 4px 6px;"
					aria-pressed={activeTag === tag}
					onclick={() => (activeTag = tag)}
				>
					<PixelIcon name="folder" size={16} />
					<span style="flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
						{tag}
					</span>
				</button>
			{/each}
		</aside>

		<div class="explorer-list">
			{#each filtered as post (post.slug)}
				<a
					class="list-row"
					href={resolve('/blog/[slug]', { slug: post.slug })}
					style="color: inherit; text-decoration: none;"
				>
					<PixelIcon name="file-text" size={32} />
					<div class="grow">
						<div class="row-title">{post.title}</div>
						<div class="muted" style="font-size: 10px; margin-top: 2px;">
							{formatDate(post.publishedAt)} · {readingTimeLabel(post.readingTime)}
						</div>
						<div class="row-desc">{post.summary}</div>
						<div class="row-tags">
							{#each post.tags as tag (tag)}
								<span class="w95-tag">{tag}</span>
							{/each}
						</div>
					</div>
					<PixelIcon name="arrow-right" size={16} />
				</a>
			{:else}
				<div style="padding: 24px; text-align: center; color: #404040;">
					<PixelIcon name="blog" size={32} />
					<p>No posts in this folder.</p>
				</div>
			{/each}
		</div>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">{filtered.length} object(s)</div>
		<div class="statusbar-cell narrow">{posts.length} post(s)</div>
	</div>
</div>
