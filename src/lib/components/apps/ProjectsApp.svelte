<script lang="ts">
	import {
		projects,
		projectCategories,
		projectSlug,
		type Project,
		type ProjectFilter
	} from '#lib/data/projects';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	let filter = $state<ProjectFilter>('All');
	let query = $state('');

	function openProject(project: Project) {
		void goto(resolve(`/projects/${projectSlug(project)}` as '/'));
	}

	const filtered = $derived(
		projects.filter((project) => {
			const matchesFilter = filter === 'All' || project.category === filter;
			const haystack =
				`${project.title} ${project.description} ${(project.tech ?? []).join(' ')}`.toLowerCase();
			return matchesFilter && haystack.includes(query.trim().toLowerCase());
		})
	);

	const counts = $derived(
		Object.fromEntries(
			projectCategories.map((category) => [
				category,
				category === 'All'
					? projects.length
					: projects.filter((project) => project.category === category).length
			])
		) as Record<ProjectFilter, number>
	);

	function back() {
		history.back();
	}

	function forward() {
		history.forward();
	}
</script>

<div class="explorer">
	<div class="explorer-toolbar">
		<button class="w95-button flat" aria-label="Back" onclick={back}>
			<PixelIcon name="arrow-left" size={16} />
		</button>
		<button class="w95-button flat" aria-label="Forward" onclick={forward}>
			<PixelIcon name="arrow-right" size={16} />
		</button>
		<button class="w95-button flat" aria-label="Up one level" onclick={() => history.back()}>
			<PixelIcon name="up" size={16} />
		</button>
		<div
			style="width: 2px; height: 20px; margin: 0 3px; border-left: 1px solid var(--w95-shadow); border-right: 1px solid var(--w95-white);"
		></div>
		<label for="project-search" style="font-size: 11px;">Find:</label>
		<input
			id="project-search"
			class="w95-input"
			style="width: 170px;"
			placeholder="Project or technology..."
			bind:value={query}
		/>
	</div>

	<div class="address-bar">
		<span style="font-size: 11px;">Address:</span>
		<div
			class="panel-white"
			style="display: flex; flex: 1; align-items: center; gap: 5px; padding: 2px 4px;"
		>
			<PixelIcon name="folder-open" size={16} />
			<span style="font-size: 11px;">C:\Projects</span>
		</div>
	</div>

	<div class="explorer-main">
		<aside class="explorer-sidebar" aria-label="Project categories">
			<div style="font-weight: 700; margin: 2px 0 6px;">Folders</div>
			{#each projectCategories as category (category)}
				<button
					class="menu-entry"
					style="padding: 4px 6px;"
					class:open={filter === category}
					aria-pressed={filter === category}
					onclick={() => (filter = category)}
				>
					<PixelIcon name={category === 'All' ? 'folder-open' : 'folder'} size={16} />
					<span style="flex: 1;">{category}</span>
					<span style="color: var(--w95-shadow);">{counts[category]}</span>
				</button>
			{/each}
			<div class="hr-etched"></div>
			<p style="margin: 4px 6px; font-size: 10px; color: #404040;">
				Internal projects are marked with a lock and are not publicly linked.
			</p>
		</aside>

		<div class="explorer-list" role="list">
			<div class="list-header" aria-hidden="true">
				<div class="list-header-cell" style="width: 42%;">Name</div>
				<div class="list-header-cell" style="width: 12%;">Year</div>
				<div class="list-header-cell" style="flex: 1;">Description</div>
			</div>

			{#each filtered as project (project.title)}
				<div class="list-row" role="listitem">
					<div style="width: 42%; min-width: 150px; display: flex; gap: 6px;">
						<PixelIcon name={project.internal ? 'lock' : 'folder'} size={16} />
						<div style="min-width: 0;">
							<button class="row-title row-link" onclick={() => openProject(project)}>
								{project.title}
							</button>
						</div>
					</div>
					<div style="width: 12%; min-width: 54px; font-variant-numeric: tabular-nums;">
						{project.year}
					</div>
					<div style="flex: 1; min-width: 180px;">
						<div class="row-desc">{project.description}</div>
						<div class="row-tags">
							{#each project.tech ?? [] as tech (tech)}
								<span class="w95-tag">{tech}</span>
							{/each}
							{#if project.internal}
								<span class="w95-tag">Internal</span>
							{/if}
						</div>
					</div>
				</div>
			{:else}
				<div style="padding: 24px; text-align: center; color: #404040;">
					<PixelIcon name="find" size={32} />
					<p>No projects match your search.</p>
				</div>
			{/each}
		</div>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">{filtered.length} object(s)</div>
		<div class="statusbar-cell narrow">{projects.length} total</div>
	</div>
</div>
