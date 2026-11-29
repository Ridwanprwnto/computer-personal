<script lang="ts">
	import { onMount } from 'svelte';
	import { desktop } from '#lib/stores/desktop.svelte';
	import { player } from '#lib/stores/player.svelte';
	import { musicConfig, formatTime } from '#lib/data/music';
	import MenuBar, { type MenuDefinition } from '#lib/components/ui/MenuBar.svelte';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	let scrubbing = $state(false);
	let scrubValue = $state(0);

	onMount(() => {
		player.ensureLoaded();
	});

	const displayPosition = $derived(scrubbing ? scrubValue : player.positionMs);
	const controlsDisabled = $derived(player.status !== 'ready');

	const menus = $derived<MenuDefinition[]>([
		{
			label: 'File',
			items: [
				{
					label: 'Open on SoundCloud',
					disabled: !player.currentTrack,
					action: openOnSoundCloud
				},
				{ label: '', separator: true },
				{ label: 'Close', action: () => desktop.closeWindow('player') }
			]
		},
		{
			label: 'Playback',
			items: [
				{
					label: player.isPlaying ? 'Pause' : 'Play',
					disabled: controlsDisabled,
					action: () => player.toggle()
				},
				{ label: 'Stop', disabled: controlsDisabled, action: () => player.stop() },
				{ label: '', separator: true },
				{ label: 'Next', disabled: controlsDisabled, action: () => player.next() },
				{ label: 'Previous', disabled: controlsDisabled, action: () => player.prev() }
			]
		}
	]);

	function openOnSoundCloud() {
		const url = player.currentTrack?.permalinkUrl ?? musicConfig.playlistUrl;
		window.open(url, '_blank', 'noopener,noreferrer');
	}

	function handleSeekInput(event: Event) {
		scrubbing = true;
		scrubValue = Number((event.currentTarget as HTMLInputElement).value);
	}

	function handleSeekChange(event: Event) {
		scrubbing = false;
		player.seek(Number((event.currentTarget as HTMLInputElement).value));
	}
</script>

<div class="explorer player-app">
	<MenuBar {menus} />

	<div class="player-display" role="status" aria-live="polite">
		{#if player.currentTrack?.artworkUrl}
			<img
				class="player-artwork"
				src={player.currentTrack.artworkUrl}
				alt=""
				width="56"
				height="56"
			/>
		{:else}
			<div class="player-artwork placeholder">
				<PixelIcon name="music" size={28} />
			</div>
		{/if}
		<div class="player-display-text">
			<div class="player-title" title={player.currentTrack?.title ?? ''}>
				{player.currentTrack?.title ?? 'No track selected'}
			</div>
			<div class="player-artist">{player.currentTrack?.artist ?? '—'}</div>
			<div class="player-time">
				{formatTime(displayPosition)} / {formatTime(player.durationMs)}
			</div>
		</div>
	</div>

	<div class="player-controls">
		<div class="player-transport" role="toolbar" aria-label="Playback controls">
			<button
				class="w95-button"
				aria-label="Previous track"
				disabled={controlsDisabled}
				onclick={() => player.prev()}
			>
				|&lt;
			</button>
			<button
				class="w95-button"
				aria-label="Play"
				disabled={controlsDisabled}
				onclick={() => player.play()}
			>
				▶
			</button>
			<button
				class="w95-button"
				aria-label="Pause"
				disabled={controlsDisabled || !player.isPlaying}
				onclick={() => player.pause()}
			>
				‖
			</button>
			<button
				class="w95-button"
				aria-label="Stop"
				disabled={controlsDisabled}
				onclick={() => player.stop()}
			>
				■
			</button>
			<button
				class="w95-button"
				aria-label="Next track"
				disabled={controlsDisabled}
				onclick={() => player.next()}
			>
				|&gt;
			</button>
		</div>
		<label class="player-slider">
			<span>Seek</span>
			<input
				type="range"
				min="0"
				max={Math.max(player.durationMs, 1)}
				step="1000"
				value={displayPosition}
				disabled={controlsDisabled}
				oninput={handleSeekInput}
				onchange={handleSeekChange}
			/>
		</label>
		<label class="player-slider">
			<span>Volume</span>
			<input
				type="range"
				min="0"
				max="100"
				step="1"
				value={player.volume}
				oninput={(event) => player.setVolume(Number(event.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="explorer-list player-playlist">
		<div class="list-header">
			<div class="list-header-cell" style="width: 34px;">#</div>
			<div class="list-header-cell" style="flex: 1;">Title</div>
			<div class="list-header-cell player-col-artist" style="width: 124px;">Artist</div>
			<div class="list-header-cell" style="width: 54px; text-align: right;">Time</div>
		</div>

		{#if player.tracks.length === 0}
			<div class="player-empty">
				{#if player.status === 'error'}
					<PixelIcon name="warning" size={32} />
					<div>{player.errorMessage}</div>
					<button class="w95-button" onclick={() => player.requestRetry()}>Retry</button>
				{:else}
					<PixelIcon name="music" size={32} />
					<div>{player.statusLabel}</div>
				{/if}
			</div>
		{:else}
			<div role="list" aria-label="Playlist">
				{#each player.tracks as track, index (index)}
					<button
						class="list-row"
						class:open={index === player.currentIndex}
						onclick={() => player.select(index)}
					>
						<span class="player-col-num">{index + 1}</span>
						<span class="grow">
							<span class="row-title">{track.title}</span>
						</span>
						<span class="player-col-artist muted">{track.artist}</span>
						<span class="player-col-time">{formatTime(track.durationMs)}</span>
					</button>
				{/each}
			</div>
		{/if}
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">{player.statusLabel}</div>
		<div class="statusbar-cell narrow">{player.tracks.length} track(s)</div>
		<div class="statusbar-cell narrow">
			<a
				class="w95-link"
				href={player.currentTrack?.permalinkUrl ?? musicConfig.playlistUrl}
				target="_blank"
				rel="external noopener noreferrer"
			>
				SoundCloud
			</a>
		</div>
	</div>
</div>
