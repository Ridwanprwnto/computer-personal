<script lang="ts">
	import { onMount } from 'svelte';
	import { desktop } from '#lib/stores/desktop.svelte';
	import { settings } from '#lib/stores/settings.svelte';
	import { player } from '#lib/stores/player.svelte';
	import { playSound } from '#lib/utils/sounds';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	let { startOpen = false, onstart }: { startOpen?: boolean; onstart: () => void } = $props();

	let now = $state<Date | null>(null);

	onMount(() => {
		now = new Date();
		const timer = window.setInterval(() => {
			now = new Date();
		}, 15000);
		return () => window.clearInterval(timer);
	});

	const time = $derived(
		now
			? now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
			: '--:--'
	);
	const fullDate = $derived(
		now
			? now.toLocaleDateString('en-US', {
					weekday: 'long',
					month: 'long',
					day: 'numeric',
					year: 'numeric'
				})
			: ''
	);

	function handleTask(id: (typeof desktop.openWindows)[number]['id']) {
		const win = desktop.windows[id];
		if (!win) return;

		if (desktop.activeId === id && !win.minimized) {
			playSound('minimize');
			desktop.toggleMinimize(id);
		} else {
			playSound('click');
			desktop.openWindow(id);
		}
	}

	function toggleSound() {
		settings.toggleSound();
		if (settings.sound) playSound('click');
	}

	function toggleCrt() {
		settings.toggleCrt();
		playSound('click');
	}

	function openDisplay() {
		playSound('open');
		desktop.openWindow('display');
	}

	function toggleMusic() {
		playSound('click');
		player.toggleFromTray();
	}

	const musicLabel = $derived(
		player.status === 'error'
			? 'Music player error'
			: player.isPlaying
				? `Music: ${player.currentTrack?.title ?? 'Playing'}`
				: player.status === 'ready'
					? 'Music: Paused'
					: 'Music player'
	);
</script>

<footer class="taskbar" aria-label="Taskbar">
	<button
		class="start-button"
		class:open={startOpen}
		aria-expanded={startOpen}
		aria-haspopup="menu"
		onclick={onstart}
	>
		<PixelIcon name="start" size={18} />
		<span>Start</span>
	</button>

	<div class="taskbar-divider" aria-hidden="true"></div>

	<div class="task-buttons" role="toolbar" aria-label="Open windows">
		{#each desktop.openWindows as win (win.id)}
			<button
				class="task-button"
				class:active={desktop.activeId === win.id && !win.minimized}
				aria-label={`${win.title}${win.minimized ? ' (minimized)' : ''}`}
				onclick={() => handleTask(win.id)}
			>
				<PixelIcon name={win.icon} size={16} />
				<span class="label">{win.title}</span>
			</button>
		{/each}
	</div>

	<div class="tray" aria-label="System tray">
		<button
			class="tray-button"
			aria-label={musicLabel}
			title={musicLabel}
			aria-pressed={player.isPlaying}
			onclick={toggleMusic}
		>
			<PixelIcon name="music" size={16} />
		</button>
		<button
			class="tray-button"
			aria-label={settings.sound ? 'Mute sound effects' : 'Enable sound effects'}
			title={settings.sound ? 'Sound: on' : 'Sound: off'}
			onclick={toggleSound}
		>
			<PixelIcon name={settings.sound ? 'speaker' : 'speaker-muted'} size={16} />
		</button>
		<button
			class="tray-button"
			aria-label={settings.crt ? 'Disable CRT scanlines' : 'Enable CRT scanlines'}
			title={settings.crt ? 'CRT effect: on' : 'CRT effect: off'}
			onclick={toggleCrt}
		>
			<PixelIcon name="display" size={16} />
		</button>
		<button
			class="tray-button"
			aria-label="Open Display Properties"
			title="Display Properties"
			onclick={openDisplay}
		>
			<PixelIcon name="settings" size={16} />
		</button>
		<time class="clock" datetime={now?.toISOString() ?? ''} title={fullDate}>{time}</time>
	</div>
</footer>
