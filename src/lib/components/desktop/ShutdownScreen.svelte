<script lang="ts">
	let { onrestart, onreturn }: { onrestart: () => void; onreturn: () => void } = $props();
</script>

<div class="shutdown-screen" role="alertdialog" aria-label="System shut down">
	<div>
		<h2>It&rsquo;s now safe to turn off<br />your computer.</h2>
		<p style="margin-top: 12px;">Ridwan OS 95 has shut down.</p>
	</div>
	<div style="display: flex; gap: 8px; flex-wrap: wrap; justify-content: center;">
		<button class="w95-button" onclick={onrestart}>Restart</button>
		<button class="w95-button" onclick={onreturn}>Return to Desktop</button>
	</div>
</div>
