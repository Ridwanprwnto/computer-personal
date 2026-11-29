<script lang="ts">
	import { browser } from '$app/env';
	import { player } from '#lib/stores/player.svelte';
	import { musicConfig } from '#lib/data/music';
	import {
		buildEmbedUrl,
		createWidget,
		loadSoundCloudSdk,
		readDuration,
		readSounds,
		waitForReady,
		widgetEvents,
		type SoundCloudWidget,
		type WidgetProgressEvent
	} from '#lib/utils/soundcloud';

	const embedUrl = buildEmbedUrl(musicConfig.playlistUrl);

	let iframe = $state<HTMLIFrameElement | null>(null);

	$effect(() => {
		if (!browser) return;

		const requested = player.requested;
		const retry = player.retryTick;
		if (!requested) return;

		const frame = iframe;
		if (!frame) return;

		let cancelled = false;
		let widget: SoundCloudWidget | null = null;
		const unbinds: Array<() => void> = [];

		const bind = (event: string, listener: (data?: WidgetProgressEvent) => void) => {
			if (!widget) return;
			widget.bind(event, listener);
			unbinds.push(() => widget?.unbind(event, listener));
		};

		const stale = () => cancelled || retry !== player.retryTick;

		void (async () => {
			try {
				player.beginLoading();
				await loadSoundCloudSdk();
				if (stale()) return;

				widget = createWidget(frame);
				player.attach(widget);

				bind(widgetEvents.play, () => player.handlePlay());
				bind(widgetEvents.pause, () => player.handlePause());
				bind(widgetEvents.finish, () => player.handleFinish());
				bind(widgetEvents.playProgress, (data) => player.handleProgress(data));
				bind(widgetEvents.seek, (data) => player.handleProgress(data));
				bind(widgetEvents.error, () => player.fail('The SoundCloud player reported an error.'));

				await waitForReady(widget);
				if (stale()) return;

				const [sounds, duration] = await Promise.all([readSounds(widget), readDuration(widget)]);
				if (stale()) return;

				player.setReady(sounds, duration);
			} catch (error) {
				if (cancelled) return;
				player.fail(
					error instanceof Error ? error.message : 'Unable to start the SoundCloud player.'
				);
			}
		})();

		return () => {
			cancelled = true;
			for (const unbind of unbinds) unbind();
			player.detach(widget);
		};
	});
</script>

{#if browser && player.requested}
	<div class="soundcloud-host" aria-hidden="true">
		<iframe
			bind:this={iframe}
			title="SoundCloud playlist player"
			src={embedUrl}
			allow="autoplay"
			tabindex="-1"
		></iframe>
	</div>
{/if}
