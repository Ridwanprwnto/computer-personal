<script lang="ts">
	import { desktop } from '#lib/stores/desktop.svelte';
	import type { BlogPostMeta } from '#lib/data/posts';
	import Window from './Window.svelte';
	import MyComputerApp from '#lib/components/apps/MyComputerApp.svelte';
	import RecycleBinApp from '#lib/components/apps/RecycleBinApp.svelte';
	import ReadMeApp from '#lib/components/apps/ReadMeApp.svelte';
	import DisplayProperties from '#lib/components/apps/DisplayProperties.svelte';
	import FindApp from '#lib/components/apps/FindApp.svelte';
	import MediaPlayerApp from '#lib/components/apps/MediaPlayerApp.svelte';
	import VideoPlayerApp from '#lib/components/apps/VideoPlayerApp.svelte';
	import GameStationApp from '#lib/components/apps/GameStationApp.svelte';
	import InternetExplorerApp from '#lib/components/apps/InternetExplorerApp.svelte';
	import TerminalApp from '#lib/components/apps/TerminalApp.svelte';
	import TrophiesApp from '#lib/components/apps/TrophiesApp.svelte';
	import NotepadApp from '#lib/components/apps/NotepadApp.svelte';
	import PaintApp from '#lib/components/apps/PaintApp.svelte';
	import CalcApp from '#lib/components/apps/CalcApp.svelte';

	let { posts = [] }: { posts?: BlogPostMeta[] } = $props();
</script>

{#each desktop.openWindows as win (win.id)}
	{#if win.id !== 'main'}
		<Window id={win.id}>
			{#if win.id === 'computer'}
				<MyComputerApp />
			{:else if win.id === 'recycle'}
				<RecycleBinApp />
			{:else if win.id === 'readme'}
				<ReadMeApp />
			{:else if win.id === 'display'}
				<DisplayProperties />
			{:else if win.id === 'find'}
				<FindApp {posts} />
			{:else if win.id === 'player'}
				<MediaPlayerApp />
			{:else if win.id === 'video'}
				<VideoPlayerApp />
			{:else if win.id === 'games'}
				<GameStationApp />
			{:else if win.id === 'internet'}
				<InternetExplorerApp />
			{:else if win.id === 'terminal'}
				<TerminalApp />
			{:else if win.id === 'trophies'}
				<TrophiesApp />
			{:else if win.id === 'notepad'}
				<NotepadApp />
			{:else if win.id === 'paint'}
				<PaintApp />
			{:else if win.id === 'calc'}
				<CalcApp />
			{:else if win.id === 'error'}
				<div style="padding: 16px; display: flex; gap: 12px;">
					<p style="margin: 0;">This program has performed an illegal operation.</p>
				</div>
			{/if}
		</Window>
	{/if}
{/each}
