<script lang="ts">
	import { desktop } from '#lib/stores/desktop.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';
	import type { IconName } from '#lib/components/ui/icons';

	interface Item {
		label: string;
		icon: IconName;
		detail: string;
		href?: string;
		app?: 'recycle' | 'display' | 'trophies';
		floppy?: boolean;
	}

	const items: Item[] = [
		{ label: '3½ Floppy (A:)', icon: 'floppy', detail: 'Removable disk', floppy: true },
		{ label: 'Local Disk (C:)', icon: 'computer', detail: 'System disk' },
		{ label: 'Projects', icon: 'folder', detail: 'C:\\Projects', href: '/projects' },
		{ label: 'Blog', icon: 'blog', detail: 'C:\\Blog', href: '/blog' },
		{
			label: 'Certifications',
			icon: 'certificate',
			detail: 'C:\\Certifications',
			href: '/certifications'
		},
		{
			label: 'Control Panel',
			icon: 'settings',
			detail: 'Display and sound settings',
			app: 'display'
		},
		{ label: 'Trophies', icon: 'trophy', detail: 'Unlocked achievements', app: 'trophies' },
		{ label: 'Recycle Bin', icon: 'bin', detail: 'Deleted files', app: 'recycle' }
	];

	interface Notice {
		title: string;
		body: string;
		icon: IconName;
	}

	let notice = $state<Notice | null>(null);

	function open(item: Item) {
		if (item.floppy) {
			notice = {
				title: 'A:\\ is not accessible.',
				body: 'The device is not ready. Insert a disk and try again.',
				icon: 'warning'
			};
			return;
		}
		if (item.label.startsWith('Local Disk')) {
			notice = {
				title: 'Local Disk (C:)',
				body: 'C:\\ contains Projects, Blog, Certifications, and Control Panel. Open a folder from the list.',
				icon: 'info'
			};
			return;
		}
		notice = null;
		if (item.href) void goto(resolve(item.href as '/'));
		else if (item.app) desktop.openWindow(item.app);
	}
</script>

<div class="explorer">
	<div class="explorer-toolbar">
		<button class="w95-button flat" onclick={() => history.back()}>
			<PixelIcon name="arrow-left" size={16} />
		</button>
		<button class="w95-button flat" onclick={() => history.forward()}>
			<PixelIcon name="arrow-right" size={16} />
		</button>
		<button class="w95-button flat" onclick={() => (notice = null)}>
			<PixelIcon name="up" size={16} />
		</button>
	</div>

	<div class="address-bar">
		<span style="font-size: 11px;">Address:</span>
		<div
			class="panel-white"
			style="display: flex; flex: 1; align-items: center; gap: 5px; padding: 2px 4px;"
		>
			<PixelIcon name="computer" size={16} />
			<span style="font-size: 11px;">My Computer</span>
		</div>
	</div>

	<div class="explorer-main">
		<aside class="explorer-sidebar" aria-label="Computer folders">
			<div style="font-weight: 700; margin: 2px 0 6px;">Folders</div>
			<button
				class="menu-entry"
				style="padding: 4px 6px;"
				onclick={() => desktop.openWindow('computer')}
			>
				<PixelIcon name="computer" size={16} />
				<span>My Computer</span>
			</button>
			<button
				class="menu-entry"
				style="padding: 4px 6px;"
				onclick={() => void goto(resolve('/projects'))}
			>
				<PixelIcon name="folder" size={16} />
				<span>Projects</span>
			</button>
			<button
				class="menu-entry"
				style="padding: 4px 6px;"
				onclick={() => void goto(resolve('/blog'))}
			>
				<PixelIcon name="blog" size={16} />
				<span>Blog</span>
			</button>
			<button
				class="menu-entry"
				style="padding: 4px 6px;"
				onclick={() => desktop.openWindow('display')}
			>
				<PixelIcon name="settings" size={16} />
				<span>Control Panel</span>
			</button>
		</aside>

		<div class="explorer-list" role="list">
			{#each items as item (item.label)}
				<button class="list-row" style="align-items: center;" onclick={() => open(item)}>
					<PixelIcon name={item.icon} size={32} />
					<div class="grow">
						<div class="row-title">{item.label}</div>
						<div class="muted" style="font-size: 10px;">{item.detail}</div>
					</div>
				</button>
			{/each}

			{#if notice}
				<div
					class="panel-face"
					role="status"
					style="margin: 8px; padding: 8px; display: flex; gap: 8px; align-items: flex-start;"
				>
					<PixelIcon name={notice.icon} size={24} />
					<div>
						<div style="font-weight: 700;">{notice.title}</div>
						<div>{notice.body}</div>
					</div>
				</div>
			{/if}
		</div>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">{items.length} object(s)</div>
		<div class="statusbar-cell narrow">My Computer</div>
	</div>
</div>
