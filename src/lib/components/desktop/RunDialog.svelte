<script lang="ts">
	import Dialog from './Dialog.svelte';
	import PixelIcon from '#lib/components/ui/PixelIcon.svelte';

	let {
		onclose,
		onrun
	}: {
		onclose: () => void;
		onrun: (command: string) => void;
	} = $props();

	let command = $state('');

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!command.trim()) return;
		onrun(command.trim());
	}
</script>

<Dialog title="Run" icon="run" {onclose} width={420}>
	<div style="display: flex; gap: 14px; width: 100%;">
		<PixelIcon name="run" size={32} />
		<div style="flex: 1; min-width: 0;">
			<p style="margin: 0 0 10px;">
				Type the name of a program, folder, document, or Internet resource, and Windows will open it
				for you.
			</p>
			<form onsubmit={submit}>
				<label for="run-command" style="display: block; margin-bottom: 4px;">Open:</label>
				<!-- svelte-ignore a11y_autofocus -->
				<input
					id="run-command"
					class="w95-input"
					bind:value={command}
					autocomplete="off"
					autofocus
				/>
				<div class="dialog-buttons" style="padding: 14px 0 0;">
					<button class="w95-button" type="submit">OK</button>
					<button class="w95-button" type="button" onclick={onclose}>Cancel</button>
					<button class="w95-button" type="button" onclick={() => (command = 'projects')}>
						Browse...
					</button>
				</div>
			</form>
		</div>
	</div>
</Dialog>
