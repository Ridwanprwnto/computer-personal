<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';
	import type { Project } from '#lib/data/projects';

	let { project }: { project: Project } = $props();

	const hasLink = $derived(!project.internal && project.url && project.url !== '#');

	function backToProjects() {
		void goto(resolve('/projects'));
	}
</script>

<div class="explorer">
	<div class="explorer-toolbar">
		<button class="w95-button flat" aria-label="Back" onclick={() => history.back()}>
			<PixelIcon name="arrow-left" size={16} />
		</button>
		<button class="w95-button flat" aria-label="Forward" onclick={() => history.forward()}>
			<PixelIcon name="arrow-right" size={16} />
		</button>
		<button class="w95-button flat" aria-label="Projects" onclick={backToProjects}>
			<PixelIcon name="folder-open" size={16} />
		</button>
	</div>

	<div class="address-bar">
		<span style="font-size: 11px;">Address:</span>
		<div
			class="panel-white"
			style="display: flex; flex: 1; align-items: center; gap: 5px; padding: 2px 4px;"
		>
			<PixelIcon name={project.internal ? 'lock' : 'folder-open'} size={16} />
			<span style="font-size: 11px;">C:\Projects\{project.category}</span>
		</div>
	</div>

	<div class="explorer-main">
		<div class="explorer-list" style="padding: 14px;">
			<div style="display: flex; gap: 10px; align-items: flex-start;">
				<PixelIcon name={project.internal ? 'lock' : 'folder'} size={40} />
				<div style="min-width: 0;">
					<h1 style="margin: 0 0 4px; font-size: 18px; font-weight: 700;">{project.title}</h1>
					<div style="font-size: 11px; color: #404040;">
						{project.year} · {project.category}
						{#if project.internal}
							<span class="w95-tag" style="margin-left: 6px;">Internal</span>
						{/if}
					</div>
				</div>
			</div>

			<div class="hr-etched"></div>

			<p style="margin: 0 0 10px; line-height: 1.55;">{project.description}</p>

			{#if project.tech?.length}
				<div style="display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 12px;">
					{#each project.tech as tech (tech)}
						<span class="w95-tag">{tech}</span>
					{/each}
				</div>
			{/if}

			{#if project.internal}
				<div
					class="panel-face"
					style="display: flex; gap: 8px; align-items: flex-start; padding: 8px;"
				>
					<PixelIcon name="lock" size={24} />
					<div>
						<div style="font-weight: 700;">Internal project</div>
						<div style="font-size: 11px;">
							This work is not publicly linked. Ask me for a walkthrough.
						</div>
					</div>
				</div>
			{:else if hasLink}
				<div style="display: flex; gap: 6px; flex-wrap: wrap;">
					<a
						class="w95-button"
						href={project.url}
						target="_blank"
						rel="external noopener noreferrer"
						style="text-decoration: none;"
					>
						<PixelIcon name="network" size={16} />
						Open project
					</a>
				</div>
			{/if}

			<div class="hr-etched" style="margin-top: 14px;"></div>

			<button class="w95-button" onclick={backToProjects}>
				<PixelIcon name="arrow-left" size={16} />
				All projects
			</button>
		</div>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">{project.title}</div>
		<div class="statusbar-cell narrow">Project</div>
	</div>
</div>
