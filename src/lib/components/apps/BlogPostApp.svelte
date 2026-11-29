<script lang="ts">
	import type { BlogPost } from '#lib/data/posts';
	import { formatDate, readingTimeLabel } from '#lib/data/posts';
	import { desktop } from '#lib/stores/desktop.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import MenuBar, { type MenuDefinition } from '#lib/components/ui/MenuBar.svelte';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	let { post }: { post: BlogPost } = $props();

	const menus: MenuDefinition[] = [
		{
			label: 'File',
			items: [
				{ label: 'Back to Blog', action: () => void goto(resolve('/blog')) },
				{ label: 'Close', action: () => desktop.closeWindow('main') }
			]
		},
		{
			label: 'Edit',
			items: [
				{
					label: 'Copy title',
					action: () => void navigator.clipboard?.writeText(post.title)
				},
				{
					label: 'Select all',
					action: () => {
						const selection = window.getSelection();
						const article = document.querySelector('.article');
						if (selection && article) {
							const range = document.createRange();
							range.selectNodeContents(article);
							selection.removeAllRanges();
							selection.addRange(range);
						}
					}
				}
			]
		},
		{
			label: 'View',
			items: [{ label: 'Word Wrap', disabled: true }]
		},
		{
			label: 'Help',
			items: [
				{ label: 'About WordPad', action: () => desktop.openWindow('readme') },
				{ label: 'Back to Blog', action: () => void goto(resolve('/blog')) }
			]
		}
	];

	function backToBlog() {
		void goto(resolve('/blog'));
	}
</script>

<div style="display: flex; height: 100%; min-height: 0; flex-direction: column;">
	<MenuBar {menus} />

	<div class="explorer-toolbar">
		<button class="w95-button flat" onclick={backToBlog}>
			<PixelIcon name="arrow-left" size={16} />
			Back to Blog
		</button>
		<div
			style="width: 2px; height: 20px; margin: 0 3px; border-left: 1px solid var(--w95-shadow); border-right: 1px solid var(--w95-white);"
		></div>
		<PixelIcon name="document" size={16} />
		<span style="font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
			{post.slug}.doc
		</span>
	</div>

	<div style="min-height: 0; flex: 1; padding: 3px;">
		<div class="window-content" style="height: 100%; overflow: auto;">
			<div
				style="padding: 12px 16px; border-bottom: 1px solid var(--w95-shadow); background: #f0f0f0;"
			>
				<h1 style="margin: 0 0 4px; font-size: 18px; font-weight: 700; line-height: 1.3;">
					{post.title}
				</h1>
				<p style="margin: 0; font-size: 11px; color: #404040;">
					{formatDate(post.publishedAt, true)} · {readingTimeLabel(post.readingTime)}
				</p>
				<div style="display: flex; flex-wrap: wrap; gap: 3px; margin-top: 6px;">
					{#each post.tags as tag (tag)}
						<span class="w95-tag">{tag}</span>
					{/each}
				</div>
			</div>

			<article class="article" lang={post.lang ?? 'en'}>
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				{@html post.html}
			</article>
		</div>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">Ln 1, Col 1</div>
		<div class="statusbar-cell narrow">100%</div>
	</div>
</div>
