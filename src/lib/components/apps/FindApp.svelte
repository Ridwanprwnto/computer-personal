<script lang="ts">
	import { projects, projectSlug } from '#lib/data/projects';
	import type { BlogPostMeta } from '#lib/data/posts';
	import { formatDate } from '#lib/data/posts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	let { posts = [] }: { posts?: BlogPostMeta[] } = $props();

	let query = $state('');

	interface Result {
		kind: 'project' | 'post';
		title: string;
		detail: string;
		href: string;
		external: boolean;
		internal: boolean;
	}

	const results = $derived.by(() => {
		const term = query.trim().toLowerCase();
		if (!term) return [] as Result[];

		const projectResults: Result[] = projects
			.filter((project) =>
				`${project.title} ${project.description} ${(project.tech ?? []).join(' ')}`
					.toLowerCase()
					.includes(term)
			)
			.map((project) => ({
				kind: 'project',
				title: project.title,
				detail: `${project.year} · ${project.category} · ${project.description}`,
				href: `/projects/${projectSlug(project)}`,
				external: false,
				internal: false
			}));

		const postResults: Result[] = posts
			.filter((post) =>
				`${post.title} ${post.summary} ${post.tags.join(' ')}`.toLowerCase().includes(term)
			)
			.map((post) => ({
				kind: 'post',
				title: post.title,
				detail: `${formatDate(post.publishedAt)} · ${post.tags.join(', ')}`,
				href: `/blog/${post.slug}`,
				external: false,
				internal: false
			}));

		return [...projectResults, ...postResults];
	});

	function open(result: Result) {
		if (result.internal) return;
		if (result.external) {
			window.open(result.href, '_blank', 'noopener,noreferrer');
		} else {
			void goto(resolve(result.href as '/'));
		}
	}
</script>

<div style="display: flex; height: 100%; min-height: 0; flex-direction: column;">
	<div style="padding: 10px;">
		<div style="display: flex; gap: 10px; align-items: flex-start;">
			<PixelIcon name="find" size={32} />
			<div style="flex: 1; min-width: 0;">
				<p style="margin: 0 0 8px;">
					Find projects and blog posts by title, description, or technology.
				</p>
				<div style="display: flex; gap: 4px;">
					<label for="find-input" style="align-self: center; font-size: 11px;">Named:</label>
					<!-- svelte-ignore a11y_autofocus -->
					<input
						id="find-input"
						class="w95-input"
						placeholder="Type a keyword..."
						bind:value={query}
						autofocus
					/>
					<button class="w95-button" onclick={() => (query = '')}>Clear</button>
				</div>
				<p style="margin: 8px 0 0; font-size: 11px; color: #404040;">Look in: Projects and Blog</p>
			</div>
		</div>
	</div>

	<div class="panel-white" style="min-height: 0; flex: 1; margin: 0 10px; overflow: auto;">
		{#if !query.trim()}
			<div style="padding: 18px; color: #404040; text-align: center;">
				Enter a keyword to search.
			</div>
		{:else if results.length === 0}
			<div style="padding: 18px; color: #404040; text-align: center;">
				No files found matching &ldquo;{query}&rdquo;.
			</div>
		{:else}
			{#each results as result, index (result.kind + result.href + index)}
				<button
					class="list-row"
					style="align-items: center; {result.internal ? 'cursor: default; opacity: 0.7;' : ''}"
					disabled={result.internal}
					onclick={() => open(result)}
				>
					<PixelIcon
						name={result.internal ? 'lock' : result.kind === 'project' ? 'folder' : 'file-text'}
						size={24}
					/>
					<div class="grow">
						<div class="row-title">{result.title}</div>
						<div class="muted" style="font-size: 10px;">{result.detail}</div>
					</div>
					{#if result.internal}
						<span class="w95-tag">Internal</span>
					{:else}
						<PixelIcon name="arrow-right" size={16} />
					{/if}
				</button>
			{/each}
		{/if}
	</div>

	<div style="padding: 10px; display: flex; justify-content: flex-end; gap: 4px;">
		<button class="w95-button" onclick={() => (query = '')}>New Search</button>
	</div>

	<div class="statusbar" style="margin: 0 3px 3px;">
		<div class="statusbar-cell">{results.length} file(s) found</div>
		<div class="statusbar-cell narrow">Find: All Files</div>
	</div>
</div>
