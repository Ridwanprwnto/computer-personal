<script lang="ts">
	import { desktop } from '#lib/stores/desktop.svelte';
	import { site, socialLinks } from '#lib/config/site';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';
</script>

<div style="display: flex; height: 100%; min-height: 0; flex-direction: column;">
	<div style="min-height: 0; flex: 1; overflow: auto; padding: 12px;">
		<div style="display: flex; gap: 12px; align-items: flex-start;">
			<PixelIcon name="readme" size={48} />
			<div>
				<h1 style="margin: 0 0 4px; font-size: 18px; font-weight: 700;">
					Welcome to {site.os}
				</h1>
				<p style="margin: 0; color: #404040;">
					A small, hand-built desktop for the portfolio and personal blog of {site.title}.
				</p>
			</div>
		</div>

		<fieldset class="w95-groupbox">
			<legend>Getting started</legend>
			<ul style="margin: 0; padding-left: 20px; list-style: square;">
				<li>Double-click a desktop icon to open it. On touch screens, a single tap works.</li>
				<li>Drag a window by its title bar. Use the buttons to minimize, maximize, or close it.</li>
				<li>Open the Start menu to reach every section, Run a command, or shut down.</li>
				<li>Right-click the desktop for Arrange Icons, Refresh, and Display Properties.</li>
				<li>Use the taskbar tray to toggle CRT scanlines and sound effects.</li>
			</ul>
		</fieldset>

		<fieldset class="w95-groupbox">
			<legend>System information</legend>
			<div
				style="display: grid; grid-template-columns: max-content 1fr; gap: 4px 12px; font-size: 11px;"
			>
				<strong>System</strong><span>{site.os}</span>
				<strong>Framework</strong><span>SvelteKit 3 + Svelte 5 (runes)</span>
				<strong>Styling</strong><span>Tailwind CSS 4 + custom Win95 CSS</span>
				<strong>Runtime</strong><span>Bun</span>
				<strong>Adapter</strong><span>Vercel</span>
			</div>
		</fieldset>

		<fieldset class="w95-groupbox">
			<legend>Shortcuts</legend>
			<div style="display: flex; flex-wrap: wrap; gap: 4px;">
				<button class="w95-button" onclick={() => void goto(resolve('/projects'))}>
					<PixelIcon name="folder" size={16} />
					Projects
				</button>
				<button class="w95-button" onclick={() => void goto(resolve('/blog'))}>
					<PixelIcon name="blog" size={16} />
					Blog
				</button>
				<button class="w95-button" onclick={() => void goto(resolve('/cv'))}>
					<PixelIcon name="document" size={16} />
					Curriculum Vitae
				</button>
				<button class="w95-button" onclick={() => desktop.openWindow('display')}>
					<PixelIcon name="display" size={16} />
					Display Properties
				</button>
				<a
					class="w95-button"
					href={socialLinks.github}
					target="_blank"
					rel="external noopener noreferrer"
					style="text-decoration: none;"
				>
					<PixelIcon name="network" size={16} />
					GitHub
				</a>
			</div>
		</fieldset>

		<div class="hr-etched"></div>
		<p style="margin: 0; font-size: 11px; color: #404040;">
			© {new Date().getFullYear()}
			{site.title}. This is an original homage to 1990s desktop interfaces, not affiliated with
			Microsoft.
		</p>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">Read Me</div>
		<div class="statusbar-cell narrow">Ridwan OS 95</div>
	</div>
</div>
