<script lang="ts">
	import Dialog from './Dialog.svelte';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	let {
		onclose,
		onshutdown
	}: {
		onclose: () => void;
		onshutdown: () => void;
	} = $props();

	let option = $state('shutdown');
</script>

<Dialog title="Shut Down Windows" icon="shutdown" {onclose} width={420}>
	<div style="display: flex; gap: 14px; width: 100%;">
		<PixelIcon name="shutdown" size={32} />
		<div style="flex: 1;">
			<p style="margin: 0 0 10px;">What do you want the computer to do?</p>
			<div style="display: flex; flex-direction: column; gap: 6px;">
				<label style="display: flex; align-items: center; gap: 6px;">
					<input class="w95-checkbox" type="radio" bind:group={option} value="shutdown" />
					Shut down the computer?
				</label>
				<label style="display: flex; align-items: center; gap: 6px;">
					<input class="w95-checkbox" type="radio" bind:group={option} value="restart" />
					Restart the computer?
				</label>
				<label style="display: flex; align-items: center; gap: 6px;">
					<input class="w95-checkbox" type="radio" bind:group={option} value="dos" />
					Restart in MS-DOS mode?
				</label>
			</div>
			<div class="dialog-buttons" style="padding: 18px 0 0;">
				<button
					class="w95-button"
					onclick={() => {
						if (option === 'restart') window.location.reload();
						else if (option === 'dos') window.location.href = '/';
						else onshutdown();
					}}
				>
					Yes
				</button>
				<button class="w95-button" onclick={onclose}>No</button>
			</div>
		</div>
	</div>
</Dialog>
