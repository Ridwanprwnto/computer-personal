<script lang="ts">
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';
</script>

<div class="explorer">
	<div class="address-bar">
		<span style="font-size: 11px;">Address:</span>
		<div
			class="panel-white"
			style="display: flex; flex: 1; align-items: center; gap: 5px; padding: 2px 4px;"
		>
			<PixelIcon name="bin" size={16} />
			<span style="font-size: 11px;">Recycle Bin</span>
		</div>
	</div>

	<div class="explorer-main">
		<aside class="explorer-sidebar" aria-label="Recycle Bin">
			<div style="font-weight: 700; margin: 2px 0 6px;">Folders</div>
			<button class="menu-entry open" style="padding: 4px 6px;" aria-current="page">
				<PixelIcon name="bin" size={16} />
				<span style="flex: 1;">Recycle Bin</span>
				<span style="color: var(--w95-shadow);">0</span>
			</button>
		</aside>

		<div class="explorer-list">
			<div
				style="display: flex; min-height: 100%; flex-direction: column; align-items: center; justify-content: center; padding: 24px; text-align: center;"
			>
				<PixelIcon name="bin" size={48} />
				<h2 style="margin: 12px 0 6px; font-size: 15px; font-weight: 700;">
					The Recycle Bin is empty.
				</h2>
				<p style="max-width: 300px; margin: 0; color: #404040;">
					The modern portfolio has been recycled. Double-click a desktop icon or use the Start menu
					to explore this one.
				</p>
			</div>
		</div>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">0 object(s)</div>
		<div class="statusbar-cell narrow">0 bytes</div>
	</div>
</div>
