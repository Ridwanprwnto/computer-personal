<script lang="ts">
	import { achievementsStore } from '#lib/stores/achievements.svelte';
	import { ACHIEVEMENTS, progress } from '#lib/utils/achievements';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	const summary = $derived(progress(achievementsStore.unlocked));
	const percent = $derived(
		summary.total === 0 ? 0 : Math.round((summary.unlocked / summary.total) * 100)
	);
</script>

<div class="trophies">
	<div class="trophies-body scroll-thin">
		<div class="trophies-summary panel-face">
			<PixelIcon name="trophy" size={32} />
			<div style="flex: 1; min-width: 0;">
				<div style="font-size: 12px; font-weight: 700; margin-bottom: 4px;">
					{summary.unlocked} of {summary.total} achievements unlocked
				</div>
				<div
					class="trophies-bar"
					role="progressbar"
					aria-valuemin={0}
					aria-valuemax={summary.total}
					aria-valuenow={summary.unlocked}
				>
					<span style="width: {percent}%"></span>
				</div>
			</div>
		</div>

		<div class="trophies-grid">
			{#each ACHIEVEMENTS as achievement (achievement.id)}
				{@const unlocked = achievementsStore.isUnlocked(achievement.id)}
				{@const hidden = Boolean(achievement.hidden) && !unlocked}
				<div
					class="trophy-card panel-face"
					class:locked={!unlocked}
					data-testid="trophy-{achievement.id}"
				>
					<PixelIcon name={unlocked ? achievement.icon : 'lock'} size={28} />
					<div style="min-width: 0; flex: 1;">
						<div class="trophy-card-title">{hidden ? '???' : achievement.title}</div>
						<div class="trophy-card-desc">
							{hidden ? 'Some trophies are meant to be found.' : achievement.description}
						</div>
					</div>
					{#if unlocked}
						<span class="trophy-card-state">Done</span>
					{/if}
				</div>
			{/each}
		</div>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">{summary.unlocked} unlocked</div>
		<div class="statusbar-cell narrow">Trophies</div>
	</div>
</div>
