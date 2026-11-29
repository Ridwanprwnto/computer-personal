<script lang="ts">
	import { certificationMessage } from '#lib/data/certifications';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	let refreshed = $state(false);

	function refresh() {
		refreshed = true;
		window.setTimeout(() => (refreshed = false), 2500);
	}
</script>

<div class="explorer">
	<div class="address-bar">
		<span style="font-size: 11px;">Address:</span>
		<div
			class="panel-white"
			style="display: flex; flex: 1; align-items: center; gap: 5px; padding: 2px 4px;"
		>
			<PixelIcon name="certificate" size={16} />
			<span style="font-size: 11px;">C:\Certifications</span>
		</div>
	</div>

	<div class="explorer-main">
		<aside class="explorer-sidebar" aria-label="Certifications folders">
			<div style="font-weight: 700; margin: 2px 0 6px;">Folders</div>
			<button class="menu-entry open" style="padding: 4px 6px;" aria-current="page">
				<PixelIcon name="folder-open" size={16} />
				<span style="flex: 1;">Certifications</span>
				<span style="color: var(--w95-shadow);">0</span>
			</button>
		</aside>

		<div class="explorer-list">
			<div
				style="display: flex; min-height: 100%; flex-direction: column; align-items: center; justify-content: center; padding: 26px; text-align: center;"
			>
				<PixelIcon name="certificate" size={48} />
				<h2 style="margin: 12px 0 6px; font-size: 15px; font-weight: 700;">
					{certificationMessage.title}
				</h2>
				<p style="max-width: 320px; margin: 0 0 14px; color: #404040;">
					{certificationMessage.body}
				</p>
				<button class="w95-button" onclick={refresh}>
					<PixelIcon name="run" size={16} />
					Refresh
				</button>
				{#if refreshed}
					<p role="status" style="margin: 12px 0 0; font-size: 11px; color: var(--w95-navy);">
						No new certifications found.
					</p>
				{/if}
			</div>
		</div>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">0 object(s)</div>
		<div class="statusbar-cell narrow">Coming soon</div>
	</div>
</div>
