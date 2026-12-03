<script lang="ts">
	import { onMount } from 'svelte';
	import { browser } from '$app/env';
	import { desktop } from '#lib/stores/desktop.svelte';
	import { videoPlayer } from '#lib/stores/videoPlayer.svelte';
	import { formatTime } from '#lib/utils/time';
	import { videoConfig, watchUrl } from '#lib/data/videos';
	import {
		NO_COOKIE_HOST,
		buildPlayerVars,
		createPlayerAndWait,
		loadYouTubeApi,
		youtubeErrorMessage,
		type YouTubePlayer
	} from '#lib/utils/youtube';
	import MenuBar, { type MenuDefinition } from '#lib/components/ui/MenuBar.svelte';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	let stage = $state<HTMLDivElement | null>(null);
	let scrubbing = $state(false);
	let scrubValue = $state(0);

	onMount(() => {
		void videoPlayer.refreshVideos();
		return () => videoPlayer.unmount();
	});

	const current = $derived(videoPlayer.currentVideo);
	const displayPosition = $derived(scrubbing ? scrubValue : videoPlayer.positionMs);
	const canSeek = $derived(videoPlayer.status === 'ready');
	const playDisabled = $derived(videoPlayer.status === 'loading');

	const menus = $derived<MenuDefinition[]>([
		{
			label: 'File',
			items: [
				{
					label: 'Watch on YouTube',
					disabled: !current,
					action: () => openOnYouTube()
				},
				{ label: '', separator: true },
				{ label: 'Close', action: () => desktop.closeWindow('video') }
			]
		},
		{
			label: 'Playback',
			items: [
				{
					label: videoPlayer.isPlaying ? 'Pause' : 'Play',
					disabled: playDisabled,
					action: () => (videoPlayer.isPlaying ? videoPlayer.pause() : videoPlayer.play())
				},
				{ label: 'Stop', disabled: !canSeek, action: () => videoPlayer.stop() },
				{ label: '', separator: true },
				{ label: 'Next', disabled: !current, action: () => videoPlayer.next() },
				{ label: 'Previous', disabled: !current, action: () => videoPlayer.prev() }
			]
		}
	]);

	$effect(() => {
		if (!browser) return;

		const requested = videoPlayer.requested;
		const retry = videoPlayer.retryTick;
		const host = stage;
		if (!requested || !host) return;

		let cancelled = false;
		let yt: YouTubePlayer | null = null;
		const stale = () => cancelled || retry !== videoPlayer.retryTick;

		void (async () => {
			try {
				videoPlayer.beginLoading();
				await videoPlayer.refreshVideos();
				if (stale()) return;
				await loadYouTubeApi();
				if (stale()) return;

				const mount = document.createElement('div');
				host.appendChild(mount);

				yt = await createPlayerAndWait(mount, {
					height: '100%',
					width: '100%',
					videoId: videoPlayer.currentVideo?.videoId,
					host: NO_COOKIE_HOST,
					playerVars: buildPlayerVars(browser ? window.location.origin : undefined),
					events: {
						onStateChange: (event) => videoPlayer.handleStateChange(event.data),
						onError: (event) => {
							if (stale()) return;
							videoPlayer.fail(youtubeErrorMessage(event.data));
						}
					}
				});
				if (stale()) {
					yt.destroy();
					host.replaceChildren();
					return;
				}

				videoPlayer.attach(yt);
				videoPlayer.setReady(yt);
			} catch (error) {
				if (cancelled) return;
				videoPlayer.fail(
					error instanceof Error ? error.message : 'Unable to start the YouTube player.'
				);
			}
		})();

		return () => {
			cancelled = true;
			const player = yt;
			videoPlayer.detach(player);
			player?.destroy();
			host.replaceChildren();
		};
	});

	$effect(() => {
		// Poll while the player is ready (not only while `isPlaying`): a stale
		// state event must never stop the progress bar from moving.
		// While the viewer is dragging the slider, `scrubbing` owns the bar.
		if (videoPlayer.status !== 'ready' || scrubbing) return;
		const timer = window.setInterval(() => videoPlayer.syncFromPlayer(), 250);
		return () => window.clearInterval(timer);
	});

	function openOnYouTube() {
		const url = current ? watchUrl(current.videoId) : videoConfig.playlistUrl;
		window.open(url, '_blank', 'noopener,noreferrer');
	}

	function handleSeekInput(event: Event) {
		scrubbing = true;
		scrubValue = Number((event.currentTarget as HTMLInputElement).value);
	}

	function handleSeekChange(event: Event) {
		scrubbing = false;
		videoPlayer.seek(Number((event.currentTarget as HTMLInputElement).value));
	}
</script>

<div class="explorer video-app">
	<MenuBar {menus} />

	<div class="video-stage" role="region" aria-label="Video stage">
		<div class="video-mount" bind:this={stage}></div>

		{#if videoPlayer.status === 'idle'}
			<div class="video-facade">
				{#if current?.poster}
					<img class="video-poster" src={current.poster} alt="" width="160" height="90" />
				{:else}
					<div class="video-poster placeholder" aria-hidden="true">
						<PixelIcon name="video" size={44} />
					</div>
				{/if}
				<div class="video-facade-text">
					<div class="video-facade-title">{current?.title ?? 'No video selected'}</div>
					<div class="video-facade-channel">{current?.channel ?? '—'}</div>
				</div>
				<button class="w95-button video-play" onclick={() => videoPlayer.play()}> ▶ Play </button>
				<p class="video-notice">
					This video is hosted by YouTube. Nothing loads from Google until you press Play.
				</p>
			</div>
		{:else if videoPlayer.status === 'loading'}
			<div class="video-facade video-loading" role="status">
				<PixelIcon name="video" size={44} />
				<span>{videoPlayer.statusLabel}</span>
			</div>
		{:else if videoPlayer.status === 'error'}
			<div class="video-facade video-error" role="alert">
				<PixelIcon name="warning" size={40} />
				<span>{videoPlayer.errorMessage}</span>
				<div class="video-error-actions">
					<button class="w95-button" onclick={() => videoPlayer.requestRetry()}>Retry</button>
					<button class="w95-button" onclick={() => openOnYouTube()}>Watch on YouTube</button>
				</div>
			</div>
		{/if}
	</div>

	<div class="player-controls">
		<div class="player-transport" role="toolbar" aria-label="Playback controls">
			<button
				class="w95-button"
				aria-label="Previous video"
				disabled={!current}
				onclick={() => videoPlayer.prev()}
			>
				|&lt;
			</button>
			<button
				class="w95-button"
				aria-label="Play"
				disabled={playDisabled}
				onclick={() => videoPlayer.play()}
			>
				▶
			</button>
			<button
				class="w95-button"
				aria-label="Pause"
				disabled={!canSeek || !videoPlayer.isPlaying}
				onclick={() => videoPlayer.pause()}
			>
				‖
			</button>
			<button
				class="w95-button"
				aria-label="Stop"
				disabled={!canSeek}
				onclick={() => videoPlayer.stop()}
			>
				■
			</button>
			<button
				class="w95-button"
				aria-label="Next video"
				disabled={!current}
				onclick={() => videoPlayer.next()}
			>
				|&gt;
			</button>
			<span class="video-time" role="status">
				{formatTime(displayPosition)} /
				{videoPlayer.durationMs > 0 ? formatTime(videoPlayer.durationMs) : '—'}
			</span>
		</div>
		<label class="player-slider">
			<span>Seek</span>
			<input
				type="range"
				min="0"
				max={Math.max(videoPlayer.durationMs, 1)}
				step="1000"
				value={displayPosition}
				disabled={!canSeek}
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
				value={videoPlayer.volume}
				oninput={(event) => videoPlayer.setVolume(Number(event.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="explorer-list player-playlist video-playlist">
		<div class="list-header">
			<div class="list-header-cell" style="width: 34px;">#</div>
			<div class="list-header-cell" style="flex: 1;">Title</div>
			<div class="list-header-cell player-col-artist" style="width: 124px;">Channel</div>
			<div class="list-header-cell" style="width: 54px; text-align: right;">Time</div>
		</div>

		{#if videoPlayer.videos.length === 0}
			<div class="player-empty">
				<PixelIcon name="video" size={32} />
				<div>No videos in this playlist yet. Add them on YouTube.</div>
			</div>
		{:else}
			<div role="list" aria-label="Video playlist">
				{#each videoPlayer.videos as video, index (video.videoId)}
					<button
						class="list-row"
						class:open={index === videoPlayer.currentIndex}
						onclick={() => videoPlayer.select(index)}
					>
						<span class="player-col-num">{index + 1}</span>
						<span class="grow">
							<span class="row-title">{video.title}</span>
						</span>
						<span class="player-col-artist muted">{video.channel}</span>
						<span class="player-col-time">
							{video.durationMs > 0 ? formatTime(video.durationMs) : '—'}
						</span>
					</button>
				{/each}
			</div>
		{/if}
	</div>

	<div class="statusbar">
		<div class="statusbar-cell">{videoPlayer.statusLabel}</div>
		<div class="statusbar-cell narrow">{videoPlayer.videos.length} video(s)</div>
		<div class="statusbar-cell narrow">
			<a
				class="w95-link"
				href={current ? watchUrl(current.videoId) : videoConfig.playlistUrl}
				target="_blank"
				rel="external noopener noreferrer"
			>
				YouTube
			</a>
		</div>
	</div>
</div>
