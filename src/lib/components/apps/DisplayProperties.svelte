<script lang="ts">
	import { onDestroy } from 'svelte';
	import { desktop } from '#lib/stores/desktop.svelte';
	import {
		settings,
		wallpaperColors,
		screensaverDelays,
		type Wallpaper
	} from '#lib/stores/settings.svelte';
	import { screensaver } from '#lib/stores/screensaver.svelte';
	import { achievementsStore } from '#lib/stores/achievements.svelte';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	type Tab = 'Background' | 'Appearance' | 'Settings';
	const tabs: Tab[] = ['Background', 'Appearance', 'Settings'];
	let tab = $state<Tab>('Background');

	const original = {
		crt: settings.crt,
		sound: settings.sound,
		reduceMotion: settings.reduceMotion,
		wallpaper: settings.wallpaper,
		screensaver: settings.screensaver,
		screensaverDelay: settings.screensaverDelay
	};

	const wallpapers: { value: Wallpaper; label: string }[] = [
		{ value: 'teal', label: 'Teal' },
		{ value: 'navy', label: 'Navy' },
		{ value: 'black', label: 'Black' },
		{ value: 'gray', label: 'Slate' }
	];

	let applied = $state(false);
	let applyTimer: number | undefined;

	onDestroy(() => {
		if (applyTimer) window.clearTimeout(applyTimer);
	});

	function apply() {
		settings.save();
		applied = true;
		if (applyTimer) window.clearTimeout(applyTimer);
		applyTimer = window.setTimeout(() => (applied = false), 1600);
	}

	function ok() {
		settings.save();
		desktop.closeWindow('display');
	}

	function cancel() {
		settings.crt = original.crt;
		settings.sound = original.sound;
		settings.reduceMotion = original.reduceMotion;
		settings.wallpaper = original.wallpaper;
		settings.screensaver = original.screensaver;
		settings.screensaverDelay = original.screensaverDelay;
		settings.save();
		desktop.closeWindow('display');
	}
</script>

<div style="display: flex; height: 100%; min-height: 0; flex-direction: column;">
	<div class="w95-menubar" style="padding: 1px 2px 2px;">
		<span class="w95-menubar-item">File</span>
		<span class="w95-menubar-item">Edit</span>
		<span class="w95-menubar-item">View</span>
		<span class="w95-menubar-item">Help</span>
	</div>

	<div style="padding: 8px 8px 0;">
		<div class="display-tabs" role="tablist" aria-label="Display properties">
			{#each tabs as item (item)}
				<button
					role="tab"
					aria-selected={tab === item}
					class="w95-button display-tab"
					style="border-bottom-color: {tab === item ? 'var(--w95-face)' : 'var(--w95-dark)'};"
					onclick={() => (tab = item)}
				>
					{item}
				</button>
			{/each}
		</div>

		<div class="panel-face display-panel">
			{#if tab === 'Background'}
				<div style="display: flex; gap: 14px; flex-wrap: wrap;">
					<div style="min-width: 150px; flex: 1;">
						<p style="margin: 0 0 8px; font-weight: 700;">Wallpaper</p>
						<div class="panel-white" style="height: 110px; padding: 4px;">
							<div
								style="height: 100%; background: {wallpaperColors[
									settings.wallpaper
								]}; border: 1px solid #000; position: relative;"
							>
								<div
									style="position: absolute; left: 8px; top: 8px; width: 46px; height: 26px; background: #c0c0c0; border: 1px solid #000;"
								>
									<div style="height: 6px; background: #000080;"></div>
								</div>
								<div
									style="position: absolute; left: 8px; top: 42px; width: 34px; height: 4px; background: #fff;"
								></div>
								<div
									style="position: absolute; left: 8px; top: 50px; width: 40px; height: 4px; background: #fff;"
								></div>
							</div>
						</div>
						<div style="margin-top: 8px; display: flex; flex-direction: column; gap: 4px;">
							{#each wallpapers as wallpaper (wallpaper.value)}
								<label style="display: flex; align-items: center; gap: 6px;">
									<input
										class="w95-checkbox"
										type="radio"
										name="wallpaper"
										value={wallpaper.value}
										checked={settings.wallpaper === wallpaper.value}
										onchange={() => {
											settings.setWallpaper(wallpaper.value);
											achievementsStore.unlock('decorator');
										}}
									/>
									<span
										style="width: 14px; height: 14px; border: 1px solid #000; background: {wallpaperColors[
											wallpaper.value
										]};"
									></span>
									{wallpaper.label}
								</label>
							{/each}
						</div>
					</div>
					<div style="flex: 1; min-width: 150px;">
						<p style="margin: 0 0 8px; font-weight: 700;">Preview</p>
						<div class="panel-white" style="padding: 4px;">
							<div
								style="height: 140px; background: {wallpaperColors[
									settings.wallpaper
								]}; position: relative; overflow: hidden;"
							>
								<div
									style="position: absolute; left: 10px; top: 8px; width: 34px; text-align: center; color: #fff; font-size: 9px; text-shadow: 1px 1px #000;"
								>
									<PixelIcon name="computer" size={24} />
									<div>My Computer</div>
								</div>
								<div
									style="position: absolute; right: 10px; top: 22px; width: 110px; background: #c0c0c0; border: 1px solid #000; box-shadow: inset 1px 1px #fff, inset -1px -1px #808080;"
								>
									<div
										style="height: 12px; background: #000080; color: #fff; font-size: 8px; padding: 1px 3px;"
									>
										About
									</div>
									<div style="padding: 8px; font-size: 8px;">Hello, world.</div>
								</div>
								<div
									style="position: absolute; right: 0; bottom: 0; left: 0; height: 14px; background: #c0c0c0; border-top: 1px solid #fff;"
								>
									<span
										style="display: inline-block; margin: 2px; padding: 0 4px; background: #c0c0c0; border: 1px solid #000; font-size: 8px;"
									>
										Start
									</span>
								</div>
							</div>
						</div>
					</div>
				</div>
			{:else if tab === 'Appearance'}
				<div style="display: flex; gap: 14px; flex-wrap: wrap;">
					<div style="flex: 1; min-width: 180px;">
						<p style="margin: 0 0 8px; font-weight: 700;">Scheme</p>
						<select class="w95-select" aria-label="Color scheme">
							<option>Windows Standard</option>
						</select>
						<p style="margin: 10px 0 0; font-size: 11px; color: #404040;">
							The classic 3D bevel, navy title bars, and MS Sans Serif typography are part of this
							theme. They are intentionally not customizable.
						</p>
					</div>
					<div class="panel-white" style="flex: 1; min-width: 160px; padding: 10px;">
						<div
							style="border: 1px solid #000; background: #c0c0c0; padding: 2px; max-width: 180px;"
						>
							<div
								style="background: #000080; color: #fff; font-size: 10px; font-weight: 700; padding: 2px 4px;"
							>
								Inactive / Active
							</div>
							<div style="padding: 8px; font-size: 10px;">Sample window text</div>
						</div>
					</div>
				</div>
			{:else}
				<div style="display: flex; flex-direction: column; gap: 8px;">
					<label style="display: flex; align-items: flex-start; gap: 7px;">
						<input class="w95-checkbox" type="checkbox" bind:checked={settings.crt} />
						<span>
							<strong>CRT scanlines</strong><br />
							<span style="font-size: 11px; color: #404040;">
								Adds a subtle scanline and vignette overlay to the whole desktop.
							</span>
						</span>
					</label>
					<label style="display: flex; align-items: flex-start; gap: 7px;">
						<input class="w95-checkbox" type="checkbox" bind:checked={settings.sound} />
						<span>
							<strong>Sound effects</strong><br />
							<span style="font-size: 11px; color: #404040;">
								Short Web Audio chimes for windows, errors, startup, and shutdown.
							</span>
						</span>
					</label>
					<label style="display: flex; align-items: flex-start; gap: 7px;">
						<input class="w95-checkbox" type="checkbox" bind:checked={settings.reduceMotion} />
						<span>
							<strong>Reduce motion</strong><br />
							<span style="font-size: 11px; color: #404040;">
								Shortens the boot sequence and disables CRT flicker and transitions.
							</span>
						</span>
					</label>
					<div class="hr-etched"></div>
					<label style="display: flex; align-items: flex-start; gap: 7px;">
						<input class="w95-checkbox" type="checkbox" bind:checked={settings.screensaver} />
						<span>
							<strong>Screen saver</strong><br />
							<span style="font-size: 11px; color: #404040;">
								Shows a starfield after the desktop has been idle.
							</span>
						</span>
					</label>
					<div style="display: flex; align-items: center; gap: 8px; padding-left: 24px;">
						<label for="screensaver-delay" style="font-size: 11px;">Start after:</label>
						<select
							id="screensaver-delay"
							class="w95-select"
							bind:value={settings.screensaverDelay}
							disabled={!settings.screensaver}
						>
							{#each screensaverDelays as delay (delay)}
								<option value={delay}>{delay / 60} minute{delay === 60 ? '' : 's'}</option>
							{/each}
						</select>
						<button
							class="w95-button"
							disabled={!settings.screensaver}
							onclick={() => screensaver.preview()}
						>
							Preview
						</button>
					</div>
					<div class="hr-etched"></div>
					<p style="margin: 0; font-size: 11px; color: #404040;">
						Animations also respect your operating system&rsquo;s reduced motion setting.
					</p>
				</div>
			{/if}
		</div>
	</div>

	<div style="display: flex; justify-content: flex-end; gap: 5px; padding: 8px;">
		<button class="w95-button" onclick={ok}>OK</button>
		<button class="w95-button" onclick={cancel}>Cancel</button>
		<button class="w95-button" onclick={apply}>Apply</button>
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">{applied ? 'Settings applied.' : 'Display Properties'}</div>
		<div class="statusbar-cell narrow">Ridwan OS 95</div>
	</div>
</div>
